/**
 * 会话成本计算 Hook
 *
 * 说明：
 * 1. 统计的是会话总量，不是当前上下文快照；
 * 2. Codex 在实时流里可能同时出现 turn.completed 与 token_count，
 *    去重逻辑在 aggregateSessionCost 中处理；
 * 3. 这里额外优化 Codex 场景，只在 usage 指纹变化时重算，避免高频 O(n) 聚合。
 */

import { useMemo, useRef } from 'react';
import { aggregateSessionCost } from '@/lib/sessionCost';
import { formatCost as formatCostUtil, formatDuration } from '@/lib/pricing';
import type { ClaudeStreamMessage } from '@/types/claude';

export interface SessionCostStats {
  /** 总成本（美元） */
  totalCost: number;
  /** 总 tokens */
  totalTokens: number;
  /** 输入 tokens */
  inputTokens: number;
  /** 输出 tokens */
  outputTokens: number;
  /** Cache 读取 tokens */
  cacheReadTokens: number;
  /** Cache 写入 tokens */
  cacheWriteTokens: number;
  /** 会话时长（秒） */
  durationSeconds: number;
  /** API 执行时长（秒，估算） */
  apiDurationSeconds: number;
}

interface SessionCostResult {
  stats: SessionCostStats;
  formatCost: (amount: number) => string;
  formatDuration: (seconds: number) => string;
}

const EMPTY_STATS: SessionCostStats = {
  totalCost: 0,
  totalTokens: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  durationSeconds: 0,
  apiDurationSeconds: 0,
};

export function useSessionCostCalculation(
  messages: ClaudeStreamMessage[],
  engine?: string
): SessionCostResult {
  const codexCacheRef = useRef<{
    stats: SessionCostStats;
    lastUsageFingerprint: string | null;
    lastMessageCount: number;
  }>({
    stats: EMPTY_STATS,
    lastUsageFingerprint: null,
    lastMessageCount: 0,
  });

  const stats = useMemo(() => {
    if (engine === 'codex') {
      const cache = codexCacheRef.current;

      if (messages.length === 0) {
        cache.stats = EMPTY_STATS;
        cache.lastUsageFingerprint = null;
        cache.lastMessageCount = 0;
        return cache.stats;
      }

      if (messages.length < cache.lastMessageCount) {
        cache.stats = EMPTY_STATS;
        cache.lastUsageFingerprint = null;
        cache.lastMessageCount = 0;
      }

      let lastUsageMessage: any = null;
      let lastUsage: any = null;

      for (let i = messages.length - 1; i >= 0; i--) {
        const candidate = messages[i] as any;
        const usage = extractUsageCandidate(candidate);
        if (usage) {
          lastUsageMessage = candidate;
          lastUsage = usage;
          break;
        }
      }

      if (!lastUsage) {
        cache.lastMessageCount = messages.length;
        return cache.stats;
      }

      const fingerprint = buildUsageFingerprint(lastUsageMessage, lastUsage, messages.length);
      if (fingerprint === cache.lastUsageFingerprint) {
        cache.lastMessageCount = messages.length;
        return cache.stats;
      }

      const { totals, events, firstEventTimestampMs, lastEventTimestampMs } = aggregateSessionCost(messages);
      const durationSeconds = calculateSessionDuration(messages, firstEventTimestampMs, lastEventTimestampMs);
      const apiDurationSeconds = events.length * 5;

      cache.stats = {
        totalCost: totals.totalCost,
        totalTokens: totals.totalTokens,
        inputTokens: totals.inputTokens,
        outputTokens: totals.outputTokens,
        cacheReadTokens: totals.cacheReadTokens,
        cacheWriteTokens: totals.cacheWriteTokens,
        durationSeconds,
        apiDurationSeconds,
      };
      cache.lastUsageFingerprint = fingerprint;
      cache.lastMessageCount = messages.length;

      return cache.stats;
    }

    if (messages.length === 0) {
      return EMPTY_STATS;
    }

    const {
      totals,
      events,
      firstEventTimestampMs,
      lastEventTimestampMs,
    } = aggregateSessionCost(messages);

    return {
      totalCost: totals.totalCost,
      totalTokens: totals.totalTokens,
      inputTokens: totals.inputTokens,
      outputTokens: totals.outputTokens,
      cacheReadTokens: totals.cacheReadTokens,
      cacheWriteTokens: totals.cacheWriteTokens,
      durationSeconds: calculateSessionDuration(messages, firstEventTimestampMs, lastEventTimestampMs),
      apiDurationSeconds: events.length * 5,
    };
  }, [messages, engine]);

  return {
    stats,
    formatCost: formatCostUtil,
    formatDuration,
  };
}

function calculateSessionDuration(
  messages: ClaudeStreamMessage[],
  fallbackFirstEventMs?: number,
  fallbackLastEventMs?: number
): number {
  const first = findTimestampMsFromStart(messages);
  const last = findTimestampMsFromEnd(messages);

  if (typeof first === 'number' && typeof last === 'number' && last >= first) {
    return (last - first) / 1000;
  }

  if (
    typeof fallbackFirstEventMs === 'number' &&
    typeof fallbackLastEventMs === 'number' &&
    fallbackLastEventMs >= fallbackFirstEventMs
  ) {
    return (fallbackLastEventMs - fallbackFirstEventMs) / 1000;
  }

  return 0;
}

function findTimestampMsFromStart(messages: ClaudeStreamMessage[], maxScan = 25): number | undefined {
  for (let i = 0; i < Math.min(messages.length, maxScan); i++) {
    const ts = extractTimestampMs(messages[i]);
    if (typeof ts === 'number') return ts;
  }
  return undefined;
}

function findTimestampMsFromEnd(messages: ClaudeStreamMessage[], maxScan = 25): number | undefined {
  for (let i = messages.length - 1; i >= 0 && i >= messages.length - maxScan; i--) {
    const ts = extractTimestampMs(messages[i]);
    if (typeof ts === 'number') return ts;
  }
  return undefined;
}

function extractTimestampMs(message: ClaudeStreamMessage): number | undefined {
  const candidates = [
    (message as any).timestamp,
    (message as any).receivedAt,
    (message as any).sentAt,
    (message as any)?.message?.timestamp,
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || candidate.trim() === '') {
      continue;
    }

    const parsed = Date.parse(candidate);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function extractUsageCandidate(message: any): any | null {
  const usage = message?.usage || message?.message?.usage || message?.codexMetadata?.usage;
  return usage && typeof usage === 'object' ? usage : null;
}

function buildUsageFingerprint(message: any, usage: any, messageCount: number): string {
  const timestamp = typeof message?.timestamp === 'string'
    ? message.timestamp
    : typeof message?.receivedAt === 'string'
      ? message.receivedAt
      : '';

  const input = Number(usage?.input_tokens) || 0;
  const output = Number(usage?.output_tokens) || 0;
  const cachedInput = Number(usage?.cached_input_tokens) || 0;
  const cacheRead = Number(usage?.cache_read_tokens) || 0;
  const cacheWrite = Number(usage?.cache_creation_tokens) || Number(usage?.cache_write_tokens) || 0;
  const model = typeof message?.model === 'string' ? message.model : '';
  const resolvedEngine = typeof message?.engine === 'string' ? message.engine : '';

  return [
    messageCount,
    timestamp,
    resolvedEngine,
    model,
    input,
    cachedInput || cacheRead,
    cacheWrite,
    output,
  ].join('|');
}
