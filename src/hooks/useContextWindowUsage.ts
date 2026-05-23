/**
 * 上下文窗口使用情况计算 Hook
 *
 * 口径说明：
 * 1. “上下文窗口使用情况”展示的是当前窗口占用快照，不是全会话累计；
 * 2. 当前占用 = input_tokens + cache_creation_tokens + cache_read_tokens；
 * 3. output_tokens 只用于明细展示，不计入当前窗口占用；
 * 4. Codex 优先使用 token_count 事件中的 total_token_usage 快照；
 * 5. Claude / Gemini 优先使用运行时 current_usage / result usage 快照。
 */

import { useMemo } from 'react';
import { getContextWindowSize } from '@/lib/tokenCounter';
import { normalizeUsageData } from '@/lib/utils';
import { ContextWindowUsage, ContextUsageLevel, getUsageLevel } from '@/types/contextWindow';
import type { ClaudeStreamMessage } from '@/types/claude';

export interface UseContextWindowUsageResult extends ContextWindowUsage {
  /** 使用级别 */
  level: ContextUsageLevel;
  /** 是否有有效数据 */
  hasData: boolean;
  /** 格式化后的百分比 */
  formattedPercentage: string;
  /** 格式化后的 token 展示 */
  formattedTokens: string;
}

interface NormalizedIndicatorUsage {
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
}

function normalizeUsageForIndicator(rawUsage: unknown): NormalizedIndicatorUsage {
  const normalized = normalizeUsageData(rawUsage);
  return {
    inputTokens: normalized.input_tokens || 0,
    outputTokens: normalized.output_tokens || 0,
    cacheCreationTokens: normalized.cache_creation_tokens || 0,
    cacheReadTokens: normalized.cache_read_tokens || 0,
  };
}

function getUsageCandidate(message: any, engine?: string): unknown | null {
  if (engine === 'codex') {
    const codexItemType = message?.codexMetadata?.codexItemType;

    // 累计线程 usage 不能直接用于上下文窗口。
    if (codexItemType === 'thread_token_usage_updated') {
      return null;
    }

    // token_count 的 codexMetadata.usage 来自 total_token_usage，
    // 是“当前线程快照”，最适合拿来显示上下文窗口占用。
    if (
      codexItemType === 'token_count' &&
      message?.codexMetadata?.usage &&
      typeof message.codexMetadata.usage === 'object'
    ) {
      return message.codexMetadata.usage;
    }
  }

  // Claude 的 result 里有两类 usage：
  // - 当前调用快照
  // - 会话累计统计（伴随 total_cost_usd / duration_ms / num_turns）
  // 这里排除累计统计，避免误当成当前窗口占用。
  if (engine === 'claude' && message?.type === 'result') {
    const hasCumulativeStats =
      typeof message.total_cost_usd === 'number' ||
      typeof message.cost_usd === 'number' ||
      typeof message.duration_ms === 'number' ||
      typeof message.num_turns === 'number';

    if (hasCumulativeStats) {
      return null;
    }
  }

  const currentUsage = message?.context_window?.current_usage;
  if (currentUsage && typeof currentUsage === 'object') {
    return currentUsage;
  }

  const usage = message?.message?.usage || message?.usage;
  if (usage && typeof usage === 'object') {
    return usage;
  }

  if (engine === 'codex' && message?.codexMetadata?.usage && typeof message.codexMetadata.usage === 'object') {
    return message.codexMetadata.usage;
  }

  return null;
}

function extractCurrentUsage(
  messages: ClaudeStreamMessage[],
  engine?: string,
  contextWindowSize?: number
): NormalizedIndicatorUsage | null {
  const isPlausibleSnapshot = (currentTokens: number): boolean => {
    if (currentTokens <= 0) return false;
    if (typeof contextWindowSize !== 'number' || contextWindowSize <= 0) return true;

    // Codex 这里稍严一点，避免把明显异常的累计值误判为窗口快照。
    const overflowMultiplier = engine === 'codex' ? 1.1 : 2;
    return currentTokens <= contextWindowSize * overflowMultiplier;
  };

  const scan = (predicate: (msg: ClaudeStreamMessage) => boolean): NormalizedIndicatorUsage | null => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i] as any;
      if (!predicate(message)) continue;

      const usage = getUsageCandidate(message, engine);
      if (!usage) continue;

      const normalized = normalizeUsageForIndicator(usage);
      const currentTokens =
        normalized.inputTokens +
        normalized.cacheCreationTokens +
        normalized.cacheReadTokens;

      if (!isPlausibleSnapshot(currentTokens)) continue;
      return normalized;
    }

    return null;
  };

  // Codex：优先 token_count 的 total_token_usage 快照。
  if (engine === 'codex') {
    const fromCodexTokenCount = scan((m) => (m as any)?.codexMetadata?.codexItemType === 'token_count');
    if (fromCodexTokenCount) return fromCodexTokenCount;
  }

  // Claude / Gemini：优先显式 current_usage。
  const fromExplicitCurrentUsage = scan((m) => Boolean((m as any)?.context_window?.current_usage));
  if (fromExplicitCurrentUsage) return fromExplicitCurrentUsage;

  if (engine === 'claude') {
    const fromClaudeMainFlow = scan((m) => {
      const type = (m as any)?.type;
      return type === 'assistant' || type === 'result';
    });
    if (fromClaudeMainFlow) return fromClaudeMainFlow;
  }

  if (engine === 'gemini') {
    const fromGeminiResult = scan((m) => (m as any)?.type === 'result');
    if (fromGeminiResult) return fromGeminiResult;
  }

  return scan(() => true);
}

/**
 * 计算上下文窗口使用情况
 */
export function useContextWindowUsage(
  messages: ClaudeStreamMessage[],
  model?: string,
  engine?: string
): UseContextWindowUsageResult {
  return useMemo(() => {
    let contextWindowSize = getContextWindowSize(model, engine);

    // 优先使用运行时真实窗口大小，而不是静态映射表。
    if (engine === 'codex') {
      for (let i = messages.length - 1; i >= 0; i--) {
        const maybeCtx = (messages[i] as any)?.codexMetadata?.modelContextWindow;
        if (typeof maybeCtx === 'number' && Number.isFinite(maybeCtx) && maybeCtx > 0) {
          contextWindowSize = maybeCtx;
          break;
        }
      }
    }

    if (engine === 'claude' || engine === 'gemini') {
      for (let i = messages.length - 1; i >= 0; i--) {
        const maybeCtx =
          (messages[i] as any)?.context_window?.context_window_size ??
          (messages[i] as any)?.context_window_size;

        if (typeof maybeCtx === 'number' && Number.isFinite(maybeCtx) && maybeCtx > 0) {
          contextWindowSize = maybeCtx;
          break;
        }
      }
    }

    const defaultResult: UseContextWindowUsageResult = {
      currentTokens: 0,
      contextWindowSize,
      percentage: 0,
      breakdown: {
        inputTokens: 0,
        outputTokens: 0,
        cacheCreationTokens: 0,
        cacheReadTokens: 0,
      },
      level: 'low',
      hasData: false,
      formattedPercentage: '0%',
      formattedTokens: `0 / ${formatK(contextWindowSize)}`,
    };

    if (!messages || messages.length === 0) {
      return defaultResult;
    }

    const currentUsage = extractCurrentUsage(messages, engine, contextWindowSize);
    if (!currentUsage) {
      return defaultResult;
    }

    const currentTokens =
      currentUsage.inputTokens +
      currentUsage.cacheCreationTokens +
      currentUsage.cacheReadTokens;

    const percentage =
      contextWindowSize > 0
        ? Math.min((currentTokens / contextWindowSize) * 100, 100)
        : 0;

    const level = getUsageLevel(percentage);

    return {
      currentTokens,
      contextWindowSize,
      percentage,
      breakdown: {
        inputTokens: currentUsage.inputTokens,
        outputTokens: currentUsage.outputTokens,
        cacheCreationTokens: currentUsage.cacheCreationTokens,
        cacheReadTokens: currentUsage.cacheReadTokens,
      },
      level,
      hasData: true,
      formattedPercentage: `${percentage.toFixed(1)}%`,
      formattedTokens: `${formatK(currentTokens)} / ${formatK(contextWindowSize)}`,
    };
  }, [messages, messages.length, model, engine]);
}

function formatK(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1)}K`;
  }
  return n.toString();
}

export default useContextWindowUsage;
