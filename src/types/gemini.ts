// Gemini CLI Types

/**
 * Gemini authentication method
 */
export type GeminiAuthMethod = "google_oauth" | "api_key" | "vertex_ai";

/**
 * Gemini CLI configuration
 */
export interface GeminiConfig {
  authMethod: GeminiAuthMethod;
  defaultModel: string;
  approvalMode: string;
  apiKey?: string;
  googleCloudProject?: string;
  env?: Record<string, string>;
}

/**
 * Gemini model information
 */
export interface GeminiModelInfo {
  id: string;
  name: string;
  description: string;
  contextWindow: number;
  isDefault: boolean;
}

/**
 * Gemini execution options
 */
export interface GeminiExecutionOptions {
  projectPath: string;
  prompt: string;
  model?: string;
  approvalMode?: "auto_edit" | "yolo" | "default";
  includeDirectories?: string[];
  sessionId?: string;
  debug?: boolean;
}

/**
 * Gemini installation status
 */
export interface GeminiInstallStatus {
  installed: boolean;
  path?: string;
  version?: string;
  error?: string;
}

/**
 * Gemini session metadata
 */
export interface GeminiSession {
  id: string;
  projectPath: string;
  model: string;
  createdAt: number;
  updatedAt: number;
  status: string;
  firstMessage?: string;
}

/**
 * Gemini statistics from execution result
 */
export interface GeminiStats {
  total_tokens?: number;
  input_tokens?: number;
  output_tokens?: number;
  duration_ms?: number;
  tool_calls?: number;
}

/**
 * Gemini-specific metadata attached to unified messages
 */
export interface GeminiMetadata {
  provider: "gemini";
  eventType: string;
  delta?: boolean;
  stats?: GeminiStats;
  durationMs?: number;
  toolCalls?: number;
  toolName?: string;
  toolId?: string;
  status?: string;
  exitCode?: number;
  raw?: unknown;
}

/**
 * Gemini stream event types
 */
export type GeminiEventType =
  | "init"
  | "message"
  | "tool_use"
  | "tool_result"
  | "error"
  | "result";

/**
 * Raw Gemini stream event from JSONL output
 */
export interface GeminiStreamEvent {
  type: GeminiEventType;
  session_id?: string;
  model?: string;
  role?: string;
  content?: string;
  delta?: boolean;
  tool_name?: string;
  tool_id?: string;
  parameters?: Record<string, unknown>;
  status?: string;
  output?: string;
  error_type?: string;
  message?: string;
  code?: number;
  stats?: GeminiStats;
  timestamp?: string;
}

/**
 * Extended ClaudeStreamMessage with Gemini metadata
 * This extends the base message type to include Gemini-specific info
 */
export interface GeminiUnifiedMessage {
  type: "system" | "assistant" | "user" | "result" | "tool_use";
  subtype?: string;
  session_id?: string;
  model?: string;
  message?: {
    content?: Array<{
      type: string;
      text?: string;
      id?: string;
      name?: string;
      input?: unknown;
      tool_use_id?: string;
      is_error?: boolean;
    }>;
    role?: string;
  };
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
  error?: {
    type?: string;
    message: string;
    code?: number;
  };
  timestamp?: string;
  geminiMetadata?: GeminiMetadata;
}

/**
 * Check if a message is from Gemini provider
 */
export function isGeminiMessage(msg: unknown): msg is GeminiUnifiedMessage {
  return (
    typeof msg === "object" &&
    msg !== null &&
    "geminiMetadata" in msg &&
    (msg as GeminiUnifiedMessage).geminiMetadata?.provider === "gemini"
  );
}

/**
 * Available Gemini models (Gemini 4 / 3.8 / 3 series)
 * Updated: December 2026
 */
export const GEMINI_MODELS: GeminiModelInfo[] = [
  {
    id: "auto",
    name: "Auto",
    description: "Let Gemini CLI select an available model for the task",
    contextWindow: 1_048_576,
    isDefault: true,
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    description: "Fast everyday model for coding and agentic workflows (1M context)",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    description: "Frontier-level intelligence with fast end-to-end task completion (1M context)",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-4-argon",
    name: "Gemini 4 Argon",
    description: "Efficient frontier reasoning model for coding and analysis (1M context)",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    description: "Strongest Gemini 4 reasoning model for complex architecture and long-horizon tasks (1M context)",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    description: "Upgraded Flash workhorse with configurable thinking levels (1M context)",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-3.6-flash",
    name: "Gemini 3.6 Flash",
    description: "Previous stable model for agentic and multimodal tasks",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-3.5-flash",
    name: "Gemini 3.5 Flash",
    description: "Stable model for long-running coding workflows",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "Stable high-throughput, cost-efficient model",
    contextWindow: 1_048_576,
    isDefault: false,
  },
  {
    id: "gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro (Preview)",
    description: "Legacy flagship model with 2M context",
    contextWindow: 2_000_000,
    isDefault: false,
  },
  {
    id: "gemini-3-flash",
    name: "Gemini 3 Flash",
    description: "Legacy Flash model for everyday coding",
    contextWindow: 1_000_000,
    isDefault: false,
  },
  {
    id: "gemini-3-pro",
    name: "Gemini 3 Pro",
    description: "Legacy Pro model for reasoning and coding",
    contextWindow: 1_000_000,
    isDefault: false,
  },
  {
    id: "gemini-3-pro-preview",
    name: "Gemini 3 Pro (Preview)",
    description: "Legacy experimental preview version",
    contextWindow: 1_000_000,
    isDefault: false,
  },
  {
    id: "gemini-3-flash-thinking",
    name: "Gemini 3 Flash Thinking",
    description: "Legacy Flash model with chain-of-thought reasoning",
    contextWindow: 1_000_000,
    isDefault: false,
  },
];

/**
 * Default Gemini configuration
 */
export const DEFAULT_GEMINI_CONFIG: GeminiConfig = {
  authMethod: "google_oauth",
  defaultModel: "auto",
  approvalMode: "auto_edit",
};

// ============================================================================
// Session History Types
// ============================================================================

/**
 * Session log entry from logs.json
 */
export interface GeminiSessionLog {
  sessionId: string;
  messageId: number;
  type: string;
  message: string;
  timestamp: string;
}

/**
 * Complete session detail from chats/session-*.json
 */
export interface GeminiSessionDetail {
  sessionId: string;
  projectHash: string;
  startTime: string;
  lastUpdated: string;
  messages: Array<{
    id: string;
    timestamp: string;
    type: "user" | "gemini";
    content: string;
    toolCalls?: Array<{
      id: string;
      name: string;
      args: Record<string, unknown>;
      result?: unknown;
      status?: string;
      timestamp?: string;
      resultDisplay?: string;
      displayName?: string;
      description?: string;
      renderOutputAsMarkdown?: boolean;
    }>;
    thoughts?: unknown[];
    model?: string;
    tokens?: unknown;
  }>;
}

/**
 * Session file info (simplified for listing)
 */
export interface GeminiSessionInfo {
  sessionId: string;
  fileName: string;
  startTime: string;
  firstMessage?: string;
}
