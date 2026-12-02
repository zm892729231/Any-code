/**
 * 统一的 AI 模型定价模块
 * ⚠️ MUST MATCH: src-tauri/src/commands/usage.rs::ModelPricing
 *
 * Claude 定价：https://platform.claude.com/docs/en/about-claude/pricing
 * Codex 定价：https://platform.openai.com/docs/pricing
 * Gemini 定价：https://ai.google.dev/gemini-api/docs/pricing
 * 价格单位：美元/百万 tokens
 * Last Updated: December 2026
 */

export interface ModelPricing {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

/**
 * 模型定价常量（每百万 tokens）
 * 来源：各厂商官方定价
 */
export const MODEL_PRICING: Record<string, ModelPricing> = {
  // ============================================================================
  // Claude Models (Anthropic)
  // ============================================================================

  // Claude 5.5 / 5.2 Series (Latest)
  'claude-fable-5.2': {
    input: 8.0,
    output: 40.0,
    cacheWrite: 10.0,
    cacheRead: 0.20
  },
  'claude-mythos-5.2': {
    input: 8.0,
    output: 40.0,
    cacheWrite: 10.0,
    cacheRead: 0.20
  },
  'claude-opus-5.5': {
    input: 4.0,
    output: 20.0,
    cacheWrite: 5.0,
    cacheRead: 0.20
  },
  'claude-sonnet-5.5': {
    input: 2.0,
    output: 10.0,
    cacheWrite: 2.50,
    cacheRead: 0.10
  },
  'claude-haiku-5.5': {
    input: 0.10,
    output: 0.50,
    cacheWrite: 0.125,
    cacheRead: 0.01
  },
  // Claude 5.1 / 5 / 4.8 / 4.7 / 4.6 Series
  'claude-fable-5.1': {
    input: 10.0,
    output: 50.0,
    cacheWrite: 12.50,
    cacheRead: 0.25
  },
  'claude-fable-5': {
    input: 10.0,
    output: 50.0,
    cacheWrite: 12.50,
    cacheRead: 1.0
  },
  'claude-mythos-5': {
    input: 10.0,
    output: 50.0,
    cacheWrite: 12.50,
    cacheRead: 1.0
  },
  'claude-opus-5': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  'claude-opus-4.8': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  'claude-sonnet-5': {
    input: 2.0,
    output: 10.0,
    cacheWrite: 2.50,
    cacheRead: 0.20
  },
  'claude-opus-4.7': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  'claude-opus-4.7-1m': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  // Claude 4.6 Series
  'claude-opus-4.6': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  'claude-opus-4.6-1m': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  // Claude Opus 4.6 Fast Mode (2.5x faster, higher cost)
  'claude-opus-4.6-fast': {
    input: 30.0,       // $30 / 1M input tokens (<200K context)
    output: 150.0,     // $150 / 1M output tokens
    cacheWrite: 37.5,
    cacheRead: 3.0
  },
  'claude-sonnet-4.6': {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.30
  },
  'claude-sonnet-4.6-1m': {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.30
  },

  // Claude 4.5 Series
  'claude-opus-4.5': {
    input: 5.0,
    output: 25.0,
    cacheWrite: 6.25,
    cacheRead: 0.50
  },
  'claude-sonnet-4.5': {
    input: 3.0,
    output: 15.0,
    cacheWrite: 3.75,
    cacheRead: 0.30
  },
  'claude-haiku-4.5': {
    input: 1.0,
    output: 5.0,
    cacheWrite: 1.25,
    cacheRead: 0.10
  },

  // Claude 4.1 Series
  'claude-opus-4.1': {
    input: 15.0,
    output: 75.0,
    cacheWrite: 18.75,
    cacheRead: 1.50
  },

  // ============================================================================
  // Codex Models (OpenAI)
  // Source: https://platform.openai.com/docs/pricing (2026-12 官方定价)
  // Note: Codex 使用 ChatGPT 订阅时按会话限制计费，API Key 用户按 token 计费
  // ============================================================================

  // GPT-6 系列
  'gpt-6.2-astra': {
    input: 8.00,
    output: 40.00,
    cacheWrite: 0,
    cacheRead: 0.40
  },
  'gpt-6.2-sol': {
    input: 2.00,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.10
  },
  'gpt-6.1-sol': {
    input: 2.00,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.10
  },
  'gpt-6.1-terra': {
    input: 0.50,
    output: 2.50,
    cacheWrite: 0,
    cacheRead: 0.025
  },
  'gpt-6-astra': {
    input: 10.00,
    output: 50.00,
    cacheWrite: 0,
    cacheRead: 1.00
  },
  'gpt-6-sol': {
    input: 2.00,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.10
  },
  'gpt-6-terra': {
    input: 1.00,
    output: 5.00,
    cacheWrite: 0,
    cacheRead: 0.05
  },
  'gpt-6-luna': {
    input: 0.05,
    output: 0.25,
    cacheWrite: 0,
    cacheRead: 0.005
  },

  // GPT-5.6 系列
  'gpt-5.6-sol': {
    input: 5.00,
    output: 30.00,
    cacheWrite: 0,
    cacheRead: 0.50
  },
  'gpt-5.6-terra': {
    input: 2.50,
    output: 15.00,
    cacheWrite: 0,
    cacheRead: 0.25
  },
  'gpt-5.6-luna': {
    input: 1.00,
    output: 6.00,
    cacheWrite: 0,
    cacheRead: 0.10
  },

  // GPT-5.5
  'gpt-5.5': {
    input: 5.00,
    output: 30.00,
    cacheWrite: 0,
    cacheRead: 0.50
  },
  // GPT-5.5 Pro - higher-compute variant, no cached-input discount
  'gpt-5.5-pro': {
    input: 30.00,
    output: 180.00,
    cacheWrite: 0,
    cacheRead: 0
  },
  // GPT-5.4 - previous flagship model
  // Context: 1.05M tokens, Max Output: 128K tokens, 原生计算机使用
  'gpt-5.4': {
    input: 2.50,      // $2.50 / 1M input tokens (<=272K)
    output: 15.00,    // $15.00 / 1M output tokens
    cacheWrite: 0,    // OpenAI cache write 免费
    cacheRead: 0.25   // $0.25 cached input (via OpenRouter: $0.625)
  },
  // GPT-5.4 Fast Mode - 1.5x 加速，积分消耗 2x（仅限 ChatGPT 订阅用户）
  'gpt-5.4-fast': {
    input: 5.00,      // 标准价 x2
    output: 30.00,    // 标准价 x2
    cacheWrite: 0,
    cacheRead: 0.50
  },
  // GPT-5.4 Pro - 高计算版本
  'gpt-5.4-pro': {
    input: 30.00,     // $30.00 / 1M input tokens
    output: 180.00,   // $180.00 / 1M output tokens
    cacheWrite: 0,
    cacheRead: 3.00
  },

  // GPT-5.3-Codex 系列 - 专用代码模型（2026年2月5日发布）
  // Context: 400K tokens, Max Output: 128K tokens, 25% faster than GPT-5.2-Codex
  'gpt-5.3-codex': {
    input: 2.00,      // $2.00 / 1M input tokens
    output: 16.00,    // $16.00 / 1M output tokens
    cacheWrite: 0,    // OpenAI cache write 免费
    cacheRead: 0.20   // $0.20 cached input
  },
  // GPT-5.3-Codex-Spark - 轻量快速版（Cerebras WSE-3 芯片加速）
  'gpt-5.3-codex-spark': {
    input: 1.50,      // $1.50 / 1M input tokens
    output: 12.00,    // $12.00 / 1M output tokens
    cacheWrite: 0,
    cacheRead: 0.15
  },

  // GPT-5.2 系列
  'gpt-5.2-codex': {
    input: 1.75,
    output: 14.00,
    cacheWrite: 0,
    cacheRead: 0.175
  },
  // GPT-5.2 variants
  'gpt-5.2': {
    input: 1.75,
    output: 14.00,
    cacheWrite: 0,
    cacheRead: 0.175
  },

  // GPT-5.1-Codex 系列
  'gpt-5.1-codex': {
    input: 1.25,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.125
  },
  'gpt-5.1-codex-mini': {
    input: 0.25,
    output: 2.00,
    cacheWrite: 0,
    cacheRead: 0.025
  },
  'gpt-5.1-codex-max': {
    input: 1.25,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.125
  },
  // codex-mini-latest - 默认 Codex CLI 模型
  'codex-mini-latest': {
    input: 1.50,
    output: 6.00,
    cacheWrite: 0,
    cacheRead: 0.375
  },
  'gpt-5-codex': {
    input: 1.25,
    output: 10.00,
    cacheWrite: 0,
    cacheRead: 0.125
  },

  // o4-mini (Codex 底层模型之一)
  // Source: https://platform.openai.com/docs/pricing
  'o4-mini': {
    input: 1.10,      // $1.10 / 1M input tokens (Standard tier)
    output: 4.40,     // $4.40 / 1M output tokens
    cacheWrite: 0,    // OpenAI cache write 免费
    cacheRead: 0.275  // 官方: $0.275 cached input
  },

  // ============================================================================
  // Gemini Models (Google)
  // Source: https://ai.google.dev/gemini-api/docs/pricing (Last updated 2026-12 UTC)
  // ============================================================================

  // Gemini 4 Carbon / Argon (standard flat pricing from Dec 1, 2026)
  'gemini-4-carbon': {
    input: 4.00,
    output: 20.00,
    cacheWrite: 0.0,
    cacheRead: 0.20
  },
  'gemini-4-argon': {
    input: 4.00,
    output: 20.00,
    cacheWrite: 0.0,
    cacheRead: 0.20
  },

  // Gemini 4 Neon
  'gemini-4-neon': {
    input: 3.00,
    output: 15.00,
    cacheWrite: 0.0,
    cacheRead: 0.15
  },

  // Gemini 4 Hydrogen
  'gemini-4-hydrogen': {
    input: 1.50,
    output: 7.50,
    cacheWrite: 0.0,
    cacheRead: 0.075
  },

  // Gemini 3.8 Flash / 3.7 Flash (introductory pricing active through Dec 31, 2026)
  'gemini-3.8-flash': {
    input: 0.75,
    output: 3.75,
    cacheWrite: 0.0,
    cacheRead: 0.075
  },
  'gemini-3.7-flash': {
    input: 0.75,
    output: 3.75,
    cacheWrite: 0.0,
    cacheRead: 0.075
  },

  // Gemini 3.6 Flash
  'gemini-3.6-flash': {
    input: 1.50,
    output: 7.50,
    cacheWrite: 0.0,
    cacheRead: 0.15
  },

  // Gemini 3.5 Flash
  'gemini-3.5-flash': {
    input: 1.50,
    output: 9.00,
    cacheWrite: 0.0,
    cacheRead: 0.15
  },

  // Gemini 3.5 Flash-Lite
  'gemini-3.5-flash-lite': {
    input: 0.30,
    output: 2.50,
    cacheWrite: 0.0,
    cacheRead: 0.03
  },

  // Gemini 3.1 Pro Preview
  'gemini-3.1-pro-preview': {
    input: 2.50,
    output: 15.00,
    cacheWrite: 0.0,
    cacheRead: 0.25
  },

  // Gemini 3 Pro Preview
  'gemini-3-pro-preview': {
    input: 2.00,
    output: 12.00,
    cacheWrite: 0.0,
    cacheRead: 0.20
  },

  // Gemini 3 Flash
  'gemini-3-flash': {
    input: 0.30,
    output: 2.50,
    cacheWrite: 0.0,
    cacheRead: 0.03
  },

  // Gemini 2.5 Pro (tiered pricing; here is the <=200k tier)
  'gemini-2.5-pro': {
    input: 1.25,
    output: 10.00,
    cacheWrite: 0.0,
    cacheRead: 0.125
  },

  // Gemini 2.5 Flash
  'gemini-2.5-flash': {
    input: 0.30,
    output: 2.50,
    cacheWrite: 0.0,
    cacheRead: 0.03
  },

  // Gemini 2.5 Flash-Lite
  'gemini-2.5-flash-lite': {
    input: 0.10,
    output: 0.40,
    cacheWrite: 0.0,
    cacheRead: 0.01
  },

  // Gemini 2.0 Flash (treat -exp variants as the same family)
  'gemini-2.0-flash': {
    input: 0.10,
    output: 0.40,
    cacheWrite: 0.0,
    cacheRead: 0.025
  },

  // ============================================================================
  // Default fallback (use latest Sonnet 5.5 pricing)
  // ============================================================================
  'default': {
    input: 2.0,
    output: 10.0,
    cacheWrite: 2.50,
    cacheRead: 0.10
  }
};

/**
 * 根据模型名称获取定价
 * ⚠️ MUST MATCH: Backend logic in usage.rs::parse_model_family
 *
 * @param model - 模型名称或标识符
 * @param engine - 引擎类型（claude/codex/gemini）
 * @returns 模型定价对象
 */
export function getPricingForModel(model?: string, engine?: string): ModelPricing {
  if (!model) {
    // 根据引擎选择默认定价
    if (engine === 'codex') {
      return MODEL_PRICING['gpt-6.2-sol'];
    }
    if (engine === 'gemini') {
      return MODEL_PRICING['gemini-4-hydrogen'];
    }
    return MODEL_PRICING['default'];
  }

  // Normalize: lowercase + remove common prefixes/suffixes
  let normalized = model.toLowerCase();
  normalized = normalized.replace('anthropic.', '');
  normalized = normalized.replace('openai.', '');
  normalized = normalized.replace('-v1:0', '');

  // Handle @ symbol for Vertex AI format
  const atIndex = normalized.indexOf('@');
  if (atIndex !== -1) {
    normalized = normalized.substring(0, atIndex);
  }

  // ============================================================================
  // Gemini Models (Google)
  // ============================================================================

  if (normalized.includes('gemini')) {
    if (normalized.includes('gemini-4-carbon') || normalized.includes('gemini_4_carbon')) {
      return MODEL_PRICING['gemini-4-carbon'];
    }
    if (normalized.includes('gemini-4-argon') || normalized.includes('gemini_4_argon')) {
      return MODEL_PRICING['gemini-4-argon'];
    }
    if (normalized.includes('gemini-4-neon') || normalized.includes('gemini_4_neon')) {
      return MODEL_PRICING['gemini-4-neon'];
    }
    if (normalized.includes('gemini-4-hydrogen') || normalized.includes('gemini_4_hydrogen')) {
      return MODEL_PRICING['gemini-4-hydrogen'];
    }
    if (
      normalized.includes('gemini-3.8-flash') ||
      normalized.includes('gemini_3_8_flash') ||
      normalized.includes('gemini-3.7-flash') ||
      normalized.includes('gemini_3_7_flash')
    ) {
      return MODEL_PRICING['gemini-3.8-flash'];
    }
    if (normalized.includes('gemini-3.6-flash') || normalized.includes('gemini_3_6_flash')) {
      return MODEL_PRICING['gemini-3.6-flash'];
    }
    if (normalized.includes('gemini-3.5-flash-lite') || normalized.includes('gemini_3_5_flash_lite')) {
      return MODEL_PRICING['gemini-3.5-flash-lite'];
    }
    if (normalized.includes('gemini-3.5-flash') || normalized.includes('gemini_3_5_flash')) {
      return MODEL_PRICING['gemini-3.5-flash'];
    }
    if (normalized.includes('gemini-3.1-pro') || normalized.includes('gemini_3_1_pro') || normalized.includes('3.1-pro')) {
      return MODEL_PRICING['gemini-3.1-pro-preview'];
    }
    if (normalized.includes('gemini-3-pro') || normalized.includes('gemini_3_pro')) {
      return MODEL_PRICING['gemini-3-pro-preview'];
    }
    if (normalized.includes('gemini-3-flash') || normalized.includes('gemini_3_flash')) {
      return MODEL_PRICING['gemini-3-flash'];
    }
    if (normalized.includes('2.5-pro') || normalized.includes('2_5_pro')) {
      return MODEL_PRICING['gemini-2.5-pro'];
    }
    if (normalized.includes('2.5-flash-lite') || normalized.includes('2_5_flash_lite')) {
      return MODEL_PRICING['gemini-2.5-flash-lite'];
    }
    if (normalized.includes('2.5-flash') || normalized.includes('2_5_flash')) {
      return MODEL_PRICING['gemini-2.5-flash'];
    }
    if (normalized.includes('2.0-flash') || normalized.includes('2_0_flash')) {
      return MODEL_PRICING['gemini-2.0-flash'];
    }

    // 未知 Gemini 模型使用当前默认值估算。
    return MODEL_PRICING['gemini-4-hydrogen'];
  }

  // ============================================================================
  // Codex Models (OpenAI)
  // ============================================================================

  // GPT-6 系列
  if (normalized.includes('6.2-astra') || normalized.includes('6_2_astra')) {
    return MODEL_PRICING['gpt-6.2-astra'];
  }
  if (normalized.includes('6.2-sol') || normalized.includes('6_2_sol')) {
    return MODEL_PRICING['gpt-6.2-sol'];
  }
  if (normalized.includes('6.1-sol') || normalized.includes('6_1_sol')) {
    return MODEL_PRICING['gpt-6.1-sol'];
  }
  if (normalized.includes('6.1-terra') || normalized.includes('6_1_terra')) {
    return MODEL_PRICING['gpt-6.1-terra'];
  }
  if (
    normalized.includes('gpt-6-astra') ||
    normalized.includes('gpt_6_astra') ||
    normalized.includes('6.1-astra') ||
    normalized.includes('6_1_astra')
  ) {
    return MODEL_PRICING['gpt-6-astra'];
  }
  if (normalized.includes('gpt-6-sol') || normalized.includes('gpt_6_sol')) {
    return MODEL_PRICING['gpt-6-sol'];
  }
  if (normalized.includes('gpt-6-terra') || normalized.includes('gpt_6_terra')) {
    return MODEL_PRICING['gpt-6-terra'];
  }
  if (
    normalized.includes('6.2-luna') ||
    normalized.includes('6_2_luna') ||
    normalized.includes('6.1-luna') ||
    normalized.includes('6_1_luna') ||
    normalized.includes('gpt-6-luna') ||
    normalized.includes('gpt_6_luna')
  ) {
    return MODEL_PRICING['gpt-6-luna'];
  }
  if (normalized.includes('gpt-6') || normalized.includes('gpt6') || normalized.includes('gpt_6')) {
    return MODEL_PRICING['gpt-6.2-sol'];
  }

  // GPT-5.6 系列
  if (normalized.includes('gpt-5.6-sol') || normalized.includes('gpt5.6-sol') || normalized.includes('gpt_5_6_sol')) {
    return MODEL_PRICING['gpt-5.6-sol'];
  }
  if (normalized.includes('gpt-5.6-terra') || normalized.includes('gpt5.6-terra') || normalized.includes('gpt_5_6_terra')) {
    return MODEL_PRICING['gpt-5.6-terra'];
  }
  if (normalized.includes('gpt-5.6-luna') || normalized.includes('gpt5.6-luna') || normalized.includes('gpt_5_6_luna')) {
    return MODEL_PRICING['gpt-5.6-luna'];
  }

  if (normalized.includes('5.5-pro') || normalized.includes('5_5_pro')) {
    return MODEL_PRICING['gpt-5.5-pro'];
  }
  if (normalized.includes('gpt-5.5') || normalized.includes('gpt5.5') || normalized.includes('gpt_5_5')) {
    return MODEL_PRICING['gpt-5.5'];
  }

  // GPT-5.4 系列（上一代旗舰）
  if (normalized.includes('5.4-pro') || normalized.includes('5_4_pro')) {
    return MODEL_PRICING['gpt-5.4-pro'];
  }
  if (normalized.includes('5.4') && normalized.includes('fast')) {
    return MODEL_PRICING['gpt-5.4-fast'];
  }
  if (normalized.includes('gpt-5.4') || normalized.includes('gpt5.4') || normalized.includes('gpt_5_4')) {
    return MODEL_PRICING['gpt-5.4'];
  }

  // GPT-5.3-Codex 系列
  if (normalized.includes('5.3-codex-spark') || normalized.includes('5_3_codex_spark')) {
    return MODEL_PRICING['gpt-5.3-codex-spark'];
  }
  if (normalized.includes('5.3-codex') || normalized.includes('5_3_codex')) {
    return MODEL_PRICING['gpt-5.3-codex'];
  }
  if (normalized.includes('gpt-5.3') || normalized.includes('gpt5.3') || normalized.includes('gpt_5_3')) {
    return MODEL_PRICING['gpt-5.3-codex'];
  }

  // GPT-5.2 系列
  if (normalized.includes('5.2-codex') || normalized.includes('5_2_codex')) {
    return MODEL_PRICING['gpt-5.2-codex'];
  }
  if (normalized.includes('gpt-5.2') || normalized.includes('gpt_5_2') || normalized.includes('5.2')) {
    return MODEL_PRICING['gpt-5.2'];
  }

  // GPT-5.1-Codex 系列
  if (normalized.includes('5.1-codex-max') || normalized.includes('5_1_codex_max')) {
    return MODEL_PRICING['gpt-5.1-codex-max'];
  }
  if (normalized.includes('5.1-codex-mini') || normalized.includes('5_1_codex_mini')) {
    return MODEL_PRICING['gpt-5.1-codex-mini'];
  }
  if (normalized.includes('5.1-codex') || normalized.includes('5_1_codex')) {
    return MODEL_PRICING['gpt-5.1-codex'];
  }

  // o4-mini (Codex 底层模型)
  if (normalized.includes('o4-mini') || normalized.includes('o4_mini')) {
    return MODEL_PRICING['o4-mini'];
  }

  // codex-mini-latest - 默认 CLI 模型
  if (normalized.includes('codex-mini-latest') || normalized.includes('codex_mini_latest')) {
    return MODEL_PRICING['codex-mini-latest'];
  }

  // gpt-5-codex (别名)
  if (normalized.includes('gpt-5-codex') || normalized.includes('gpt_5_codex')) {
    return MODEL_PRICING['gpt-5-codex'];
  }

  // 通用 Codex 匹配 - 默认使用 gpt-6.2-sol
  if (normalized.includes('codex')) {
    return MODEL_PRICING['gpt-6.2-sol'];
  }

  // ============================================================================
  // Claude Models (Anthropic)
  // ============================================================================

  // Claude 5.5 / 5.2 / 5.1 / 5 / 4.8 系列
  if (normalized.includes('fable') && (normalized.includes('5.2') || normalized.includes('5-2') || normalized.includes('5_2'))) {
    return MODEL_PRICING['claude-fable-5.2'];
  }
  if (normalized.includes('mythos') && (normalized.includes('5.2') || normalized.includes('5-2') || normalized.includes('5_2'))) {
    return MODEL_PRICING['claude-mythos-5.2'];
  }
  if (normalized.includes('fable') && (normalized.includes('5.1') || normalized.includes('5-1') || normalized.includes('5_1'))) {
    return MODEL_PRICING['claude-fable-5.1'];
  }
  if (normalized.includes('fable-5') || normalized.includes('fable_5') || normalized.includes('fable5')) {
    return MODEL_PRICING['claude-fable-5'];
  }
  if (normalized.includes('mythos-5') || normalized.includes('mythos_5') || normalized.includes('mythos5')) {
    return MODEL_PRICING['claude-mythos-5'];
  }
  if (normalized.includes('fable')) {
    return MODEL_PRICING['claude-fable-5.2'];
  }
  if (normalized.includes('mythos')) {
    return MODEL_PRICING['claude-mythos-5.2'];
  }
  if (normalized.includes('opus') && (normalized.includes('5.5') || normalized.includes('5-5') || normalized.includes('5_5'))) {
    return MODEL_PRICING['claude-opus-5.5'];
  }
  if (normalized.includes('sonnet') && (normalized.includes('5.5') || normalized.includes('5-5') || normalized.includes('5_5'))) {
    return MODEL_PRICING['claude-sonnet-5.5'];
  }
  if (normalized.includes('haiku') && (normalized.includes('5.5') || normalized.includes('5-5') || normalized.includes('5_5'))) {
    return MODEL_PRICING['claude-haiku-5.5'];
  }
  if (normalized.includes('opus-5') || normalized.includes('opus_5') || normalized.includes('opus5')) {
    return MODEL_PRICING['claude-opus-5'];
  }
  if (normalized.includes('opus') && (normalized.includes('4.8') || normalized.includes('4-8'))) {
    return MODEL_PRICING['claude-opus-4.8'];
  }
  if (normalized.includes('sonnet-5') || normalized.includes('sonnet_5') || normalized.includes('sonnet5')) {
    return MODEL_PRICING['claude-sonnet-5'];
  }
  if (normalized.includes('opus') && (normalized.includes('4.7') || normalized.includes('4-7'))) {
    return MODEL_PRICING['claude-opus-4.7'];
  }

  // Claude 4.6 Series
  if (normalized.includes('opus') && (normalized.includes('4.6') || normalized.includes('4-6'))) {
    if (normalized.includes('fast')) {
      return MODEL_PRICING['claude-opus-4.6-fast'];
    }
    return MODEL_PRICING['claude-opus-4.6'];
  }
  if (normalized.includes('sonnet') && (normalized.includes('4.6') || normalized.includes('4-6'))) {
    return MODEL_PRICING['claude-sonnet-4.6'];
  }

  // Claude 4.5 Series
  if (normalized.includes('opus') && (normalized.includes('4.5') || normalized.includes('4-5'))) {
    return MODEL_PRICING['claude-opus-4.5'];
  }
  if (normalized.includes('haiku') && (normalized.includes('4.5') || normalized.includes('4-5'))) {
    return MODEL_PRICING['claude-haiku-4.5'];
  }
  if (normalized.includes('sonnet') && (normalized.includes('4.5') || normalized.includes('4-5'))) {
    return MODEL_PRICING['claude-sonnet-4.5'];
  }

  // Claude 4.1 Series
  if (normalized.includes('opus') && (normalized.includes('4.1') || normalized.includes('4-1'))) {
    return MODEL_PRICING['claude-opus-4.1'];
  }

  // 官方 Claude Code alias 的解析结果由服务端决定；`best` 的无 Fable 回退为 Opus 5.5。
  if (normalized === 'best' || normalized === 'opus' || normalized === 'opusplan') {
    return MODEL_PRICING['claude-opus-5.5'];
  }
  if (normalized === 'fable') {
    return MODEL_PRICING['claude-fable-5.2'];
  }

  // Generic family detection (fallback - MUST match backend)
  if (normalized.includes('haiku')) {
    return MODEL_PRICING['claude-haiku-5.5']; // Default to latest
  }
  if (normalized.includes('opus')) {
    return MODEL_PRICING['claude-opus-5.5']; // 默认使用最新 Opus
  }
  if (normalized.includes('sonnet')) {
    return MODEL_PRICING['claude-sonnet-5.5']; // 默认使用最新 Sonnet
  }

  // Codex 引擎使用 GPT-6.2 Sol 默认定价
  if (engine === 'codex') {
    return MODEL_PRICING['gpt-6.2-sol'];
  }

  // Gemini 引擎使用 Gemini 4 Hydrogen 默认定价
  if (engine === 'gemini') {
    return MODEL_PRICING['gemini-4-hydrogen'];
  }

  // Unknown model - use default
  console.warn(`[pricing] Unknown model: '${model}'. Using default pricing.`);
  return MODEL_PRICING['default'];
}

function getGeminiTieredPricing(model: string, promptTokens: number): ModelPricing {
  const lower = model.toLowerCase();
  const isOver200k = promptTokens > 200_000;

  // Gemini 3.1 Pro Preview (Latest)
  if (lower.includes('gemini-3.1-pro') || lower.includes('gemini_3_1_pro') || lower.includes('3.1-pro')) {
    return {
      input: isOver200k ? 5.00 : 2.50,
      output: isOver200k ? 22.50 : 15.00,
      cacheWrite: 0.0,
      cacheRead: isOver200k ? 0.50 : 0.25,
    };
  }

  // Gemini 3 Pro Preview
  if (lower.includes('gemini-3-pro') || lower.includes('gemini_3_pro')) {
    return {
      input: isOver200k ? 4.00 : 2.00,
      output: isOver200k ? 18.00 : 12.00,
      cacheWrite: 0.0,
      cacheRead: isOver200k ? 0.40 : 0.20,
    };
  }

  // Gemini 2.5 Pro
  if (lower.includes('2.5-pro') || lower.includes('2_5_pro')) {
    return {
      input: isOver200k ? 2.50 : 1.25,
      output: isOver200k ? 15.00 : 10.00,
      cacheWrite: 0.0,
      cacheRead: isOver200k ? 0.25 : 0.125,
    };
  }

  // Non-tiered Gemini models use the standard pricing table
  return getPricingForModel(model, 'gemini');
}

/**
 * 计算单个消息的成本
 * @param tokens - token 使用统计
 * @param model - 模型名称
 * @param engine - 引擎类型（claude/codex/gemini）
 * @returns 成本（美元）
 */
export function calculateMessageCost(
  tokens: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_tokens: number;
    cache_read_tokens: number;
  },
  model?: string,
  engine?: string
): number {
  const resolvedModel = model || (engine === 'gemini' ? 'gemini-4-hydrogen' : undefined);
  const promptTokens = tokens.input_tokens + tokens.cache_creation_tokens + tokens.cache_read_tokens;

  // Gemini: tiered pricing applies to legacy Pro models (<=200k vs >200k); Gemini 4 uses flat pricing
  let pricing =
    engine === 'gemini' && resolvedModel
      ? getGeminiTieredPricing(resolvedModel, promptTokens)
      : getPricingForModel(resolvedModel, engine);

  // Claude Haiku 5.5 uses higher pricing tier when total prompt length exceeds 100K tokens
  if (
    resolvedModel &&
    resolvedModel.toLowerCase().includes('haiku') &&
    (resolvedModel.toLowerCase().includes('5.5') ||
      resolvedModel.toLowerCase().includes('5-5') ||
      resolvedModel.toLowerCase().includes('5_5') ||
      resolvedModel.toLowerCase() === 'haiku') &&
    promptTokens > 100_000
  ) {
    pricing = {
      input: 0.50,
      output: 2.50,
      cacheWrite: 0.625,
      cacheRead: 0.05,
    };
  }

  const inputCost = (tokens.input_tokens / 1_000_000) * pricing.input;
  const outputCost = (tokens.output_tokens / 1_000_000) * pricing.output;
  const cacheWriteCost = (tokens.cache_creation_tokens / 1_000_000) * pricing.cacheWrite;
  const cacheReadCost = (tokens.cache_read_tokens / 1_000_000) * pricing.cacheRead;

  return inputCost + outputCost + cacheWriteCost + cacheReadCost;
}

/**
 * 格式化成本显示
 * @param amount - 成本金额（美元）
 * @returns 格式化的字符串
 */
export function formatCost(amount: number): string {
  if (amount === 0) return '$0.00';
  if (amount < 0.01) {
    // 小于 1 美分时显示为美分
    const cents = amount * 100;
    return `$${cents.toFixed(3)}¢`;
  }
  return `$${amount.toFixed(4)}`;
}

/**
 * 格式化时长
 * @param seconds - 秒数
 * @returns 格式化的时长字符串（如 "6m 19s" 或 "6h 33m"）
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);

  if (minutes < 60) {
    return remainingSeconds > 0
      ? `${minutes}m ${remainingSeconds}s`
      : `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes > 0
    ? `${hours}h ${remainingMinutes}m`
    : `${hours}h`;
}
