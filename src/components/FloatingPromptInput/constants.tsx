import { Zap, Brain, Sparkles, Crown, Gauge, Layers, ShieldAlert } from "lucide-react";
import { ModelConfig, ModelType, ThinkingModeConfig } from "./types";
import { getCachedModelNames } from "@/lib/modelNameParser";

/**
 * Default model display names (used when no cache is available).
 * These mirror the current Claude Code family defaults, while cached
 * session metadata still takes precedence when we know the exact model.
 */
const DEFAULT_MODEL_NAMES: Record<string, string> = {
  sonnet: "Claude Sonnet 5.5",
  opus: "Claude Opus 5.5",
  haiku: "Claude Haiku 5.5",
  fable: "Claude Fable 5.2",
};

/**
 * Get available models with dynamically updated display names.
 * Reads cached model names from localStorage (populated by stream init messages).
 * Falls back to the current documented Claude Code defaults if no cache exists yet.
 */
export function getModels(): ModelConfig[] {
  const cached = getCachedModelNames();
  const sonnetName = cached["sonnet"] || DEFAULT_MODEL_NAMES.sonnet;
  const opusName = cached["opus"] || DEFAULT_MODEL_NAMES.opus;
  const haikuName = cached["haiku"] || DEFAULT_MODEL_NAMES.haiku;
  const fableName = cached["fable"] || DEFAULT_MODEL_NAMES.fable;
  const sonnet1mName = cached["sonnet"]
    ? `${cached["sonnet"]} 1M`
    : `${DEFAULT_MODEL_NAMES.sonnet} 1M`;
  const opus1mName = cached["opus"]
    ? `${cached["opus"]} 1M`
    : `${DEFAULT_MODEL_NAMES.opus} 1M`;

  return [
    {
      id: "sonnet",
      name: sonnetName,
      description: "Latest Sonnet alias for daily coding tasks",
      icon: <Zap className="h-4 w-4" />
    },
    {
      id: "opus",
      name: opusName,
      description: "Latest Opus alias for complex agentic coding & reasoning",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "fable",
      name: fableName,
      description: "Most capable alias; requires account availability and is unavailable with ZDR",
      icon: <Crown className="h-4 w-4" />
    },
    {
      id: "best",
      name: "Claude Best",
      description: "Uses Fable 5.2 when available, otherwise the latest Opus model",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "haiku",
      name: haikuName,
      description: "Latest Haiku alias for fast and efficient tasks",
      icon: <Gauge className="h-4 w-4" />
    },
    {
      id: "opusplan",
      name: "Claude Opus Plan",
      description: "Uses Opus for planning and Sonnet for execution",
      icon: <Layers className="h-4 w-4" />
    },
    {
      id: "sonnet1m",
      name: sonnet1mName,
      description: "Explicit 1M Sonnet alias for compatible gateways",
      icon: <Brain className="h-4 w-4" />
    },
    {
      id: "opus1m",
      name: opus1mName,
      description: "Explicit 1M Opus alias for compatible gateways",
      icon: <Crown className="h-4 w-4" />
    },
    {
      id: "claude-fable-5-2",
      name: "Claude Fable 5.2 (pinned)",
      description: "Pinned Fable 5.2 API model (1M context); requires account availability",
      icon: <Crown className="h-4 w-4" />
    },
    {
      id: "claude-opus-5-5",
      name: "Claude Opus 5.5 (pinned)",
      description: "Pinned Opus 5.5 model (1M context) for long-running agentic coding",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-sonnet-5-5",
      name: "Claude Sonnet 5.5 (pinned)",
      description: "Pinned Sonnet 5.5 model (1M context) for balanced speed and intelligence",
      icon: <Zap className="h-4 w-4" />
    },
    {
      id: "claude-haiku-5-5",
      name: "Claude Haiku 5.5 (pinned)",
      description: "Pinned Haiku 5.5 model (1M context) for high-volume, low-latency tasks",
      icon: <Gauge className="h-4 w-4" />
    },
    {
      id: "claude-fable-5-1",
      name: "Claude Fable 5.1 (pinned)",
      description: "Pinned Fable 5.1 model with 1M context window",
      icon: <Crown className="h-4 w-4" />
    },
    {
      id: "claude-fable-5",
      name: "Claude Fable 5 (pinned)",
      description: "Pinned Fable 5 model with 1M context window",
      icon: <Crown className="h-4 w-4" />
    },
    {
      id: "claude-opus-5",
      name: "Claude Opus 5 (pinned)",
      description: "Pinned Opus 5 model with 1M context window",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-sonnet-5",
      name: "Claude Sonnet 5 (pinned)",
      description: "Pinned Sonnet 5 model with 1M context window",
      icon: <Zap className="h-4 w-4" />
    },
    {
      id: "claude-opus-4-8",
      name: "Claude Opus 4.8 (pinned)",
      description: "Pinned 1M-context Opus 4.8 model",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-opus-4-7",
      name: "Claude Opus 4.7 (pinned)",
      description: "Pinned 1M-context Opus 4.7 model",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-opus-4-6",
      name: "Claude Opus 4.6 (pinned)",
      description: "Pinned 1M-context Opus 4.6 model",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-sonnet-4-6",
      name: "Claude Sonnet 4.6 (pinned)",
      description: "Pinned 1M-context Sonnet 4.6 model",
      icon: <Zap className="h-4 w-4" />
    },
    {
      id: "claude-opus-4-5",
      name: "Claude Opus 4.5 (pinned)",
      description: "Pinned Opus 4.5 model with a 200K context window",
      icon: <Sparkles className="h-4 w-4" />
    },
    {
      id: "claude-sonnet-4-5",
      name: "Claude Sonnet 4.5 (pinned)",
      description: "Pinned Sonnet 4.5 model with a 200K context window",
      icon: <Zap className="h-4 w-4" />
    },
    {
      id: "claude-haiku-4-5",
      name: "Claude Haiku 4.5 (pinned)",
      description: "Pinned fast model with a 200K context window",
      icon: <Gauge className="h-4 w-4" />
    },
    {
      id: "claude-mythos-5-2",
      name: "Claude Mythos 5.2 (restricted)",
      description: "Restricted access; requires explicit Anthropic verification approval",
      icon: <ShieldAlert className="h-4 w-4" />
    },
    {
      id: "claude-mythos-5",
      name: "Claude Mythos 5 (restricted)",
      description: "Project Glasswing only; requires explicit Anthropic approval",
      icon: <ShieldAlert className="h-4 w-4" />
    },
    {
      id: "default",
      name: "Claude Default",
      description: "Clears the override and uses the account or organization recommendation",
      icon: <Gauge className="h-4 w-4" />
    }
  ];
}

export function getModelDisplayName(model: ModelType): string {
  return getModels().find((entry) => entry.id === model)?.name || model;
}

/**
 * Static model list for backward compatibility.
 * Prefer using getModels() for dynamic names.
 */
export const MODELS: ModelConfig[] = getModels();

/**
 * Thinking modes configuration
 * Claude 5.5 / 5.2 自适应思考与努力级别
 * Controls thinking depth via CLAUDE_CODE_EFFORT_LEVEL env var
 *
 * Note: Names and descriptions are translation keys that will be resolved at runtime
 */
export const THINKING_MODES: ThinkingModeConfig[] = [
  {
    id: "off",
    name: "promptInput.thinkingModeOff",
    description: "promptInput.normalSpeed",
    level: 0,
  },
  {
    id: "adaptive",
    effort: "low",
    name: "promptInput.thinkingEffortLow",
    description: "promptInput.thinkingEffortLowDesc",
    level: 1,
  },
  {
    id: "adaptive",
    effort: "medium",
    name: "promptInput.thinkingEffortMedium",
    description: "promptInput.thinkingEffortMediumDesc",
    level: 2,
  },
  {
    id: "adaptive",
    effort: "high",
    name: "promptInput.thinkingEffortHigh",
    description: "promptInput.thinkingEffortHighDesc",
    level: 3,
  },
  {
    id: "adaptive",
    effort: "xhigh",
    name: "promptInput.thinkingEffortXHigh",
    description: "promptInput.thinkingEffortXHighDesc",
    level: 4,
  },
  {
    id: "adaptive",
    effort: "max",
    name: "promptInput.thinkingEffortMax",
    description: "promptInput.thinkingEffortMaxDesc",
    level: 5,
  }
];
