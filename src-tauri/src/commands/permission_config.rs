use serde::{Deserialize, Serialize};

/// Claude权限管理配置结构
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClaudePermissionConfig {
    pub allowed_tools: Vec<String>,
    pub disallowed_tools: Vec<String>,
    pub permission_mode: PermissionMode,
    pub auto_approve_edits: bool,
    pub enable_dangerous_skip: bool, // 向后兼容选项
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum PermissionMode {
    Interactive,
    AcceptEdits,
    ReadOnly,
    Plan, // Claude CLI 原生支持的 Plan Mode
}

impl Default for ClaudePermissionConfig {
    fn default() -> Self {
        Self {
            allowed_tools: vec![
                "Read".to_string(),
                "Write".to_string(),
                "Edit".to_string(),
                "Bash".to_string(),
            ],
            disallowed_tools: vec![],
            permission_mode: PermissionMode::Interactive,
            auto_approve_edits: false,
            enable_dangerous_skip: true, // 默认保持现有行为
        }
    }
}

impl std::fmt::Display for PermissionMode {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            PermissionMode::Interactive => write!(f, "default"),
            PermissionMode::AcceptEdits => write!(f, "acceptEdits"),
            PermissionMode::ReadOnly => write!(f, "bypassPermissions"), // 使用 CLI 正确的参数
            PermissionMode::Plan => write!(f, "plan"),                  // Plan Mode
        }
    }
}

/// Claude执行配置结构
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClaudeExecutionConfig {
    pub output_format: OutputFormat,
    pub timeout_seconds: Option<u32>,
    pub max_tokens: Option<u32>,
    pub max_thinking_tokens: Option<u32>,
    pub verbose: bool,
    pub permissions: ClaudePermissionConfig,
    #[serde(default)]
    pub disable_rewind_git_operations: bool,
    #[serde(default)]
    pub disable_prompt_auto_commit: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum OutputFormat {
    StreamJson,
    Json,
    Text,
}

impl Default for ClaudeExecutionConfig {
    fn default() -> Self {
        Self {
            output_format: OutputFormat::StreamJson,
            timeout_seconds: None,
            max_tokens: None,
            max_thinking_tokens: None,
            verbose: true,
            permissions: ClaudePermissionConfig::default(),
            disable_rewind_git_operations: false,
            disable_prompt_auto_commit: false,
        }
    }
}

impl std::fmt::Display for OutputFormat {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            OutputFormat::StreamJson => write!(f, "stream-json"),
            OutputFormat::Json => write!(f, "json"),
            OutputFormat::Text => write!(f, "text"),
        }
    }
}

/// 权限构建辅助函数
pub fn build_permission_args(config: &ClaudePermissionConfig) -> Vec<String> {
    let mut args = Vec::new();

    // 如果启用了危险跳过模式（向后兼容）
    if config.enable_dangerous_skip {
        args.push("--dangerously-skip-permissions".to_string());
        return args;
    }

    // 添加允许的工具
    if !config.allowed_tools.is_empty() {
        args.push("--allowedTools".to_string());
        args.push(config.allowed_tools.join(","));
    }

    // 添加禁止的工具
    if !config.disallowed_tools.is_empty() {
        args.push("--disallowedTools".to_string());
        args.push(config.disallowed_tools.join(","));
    }

    // 添加权限模式
    args.push("--permission-mode".to_string());
    args.push(config.permission_mode.to_string());

    args
}

/// 执行参数构建函数
/// 注意：prompt 不再通过命令行参数传递，而是通过 stdin 管道传递
/// 这样可以避免操作系统命令行长度限制（Windows ~8KB, Linux/macOS ~128KB-2MB）
pub fn build_execution_args(config: &ClaudeExecutionConfig, model: &str) -> Vec<String> {
    let mut args = Vec::new();

    // prompt 通过 stdin 传递，不再作为命令行参数

    // 🔥 修复：仅为内置模型添加 --model 参数
    // 对于自定义模型（非 sonnet/opus/sonnet[1m]/opus[1m]），通过 ANTHROPIC_MODEL 环境变量设置
    // 避免命令行参数与环境变量冲突导致发送失败
    let is_builtin_model =
        model == "sonnet" || model == "opus" || model == "sonnet[1m]" || model == "opus[1m]";
    if is_builtin_model {
        args.push("--model".to_string());
        args.push(model.to_string());
    }

    // 添加输出格式
    args.push("--output-format".to_string());
    args.push(config.output_format.to_string());

    // 添加详细输出
    if config.verbose {
        args.push("--verbose".to_string());
    }

    // 添加超时参数
    if let Some(timeout) = config.timeout_seconds {
        args.push("--timeout".to_string());
        args.push(timeout.to_string());
    }

    // 添加token限制
    if let Some(max_tokens) = config.max_tokens {
        args.push("--max-tokens".to_string());
        args.push(max_tokens.to_string());
    }

    // Claude 5.5 / 5.2 / 5 与 Opus 4.8 使用自适应推理，不接受旧式手动 thinking token 预算。
    let uses_adaptive_thinking = matches!(
        model,
        "default"
            | "best"
            | "fable"
            | "sonnet"
            | "opus"
            | "haiku"
            | "opusplan"
            | "sonnet[1m]"
            | "opus[1m]"
    ) || model.contains("fable-5")
        || model.contains("mythos-5")
        || model.contains("opus-5")
        || model.contains("sonnet-5")
        || model.contains("haiku-5")
        || model.contains("opus-4-8");

    if let Some(max_thinking_tokens) = config
        .max_thinking_tokens
        .filter(|_| !uses_adaptive_thinking)
    {
        args.push("--max-thinking-tokens".to_string());
        args.push(max_thinking_tokens.to_string());
    }

    // 添加权限参数
    args.extend(build_permission_args(&config.permissions));

    args
}

/// 预设权限配置
impl ClaudePermissionConfig {
    /// Plan Mode - 使用 Claude CLI 原生的 plan 权限模式
    /// Plan Mode 允许分析但禁止修改文件或执行命令
    ///
    /// 官方定义：Claude can analyze but not modify files or execute commands
    /// - 允许：Read, Grep, Glob, LS, NotebookRead (只读工具)
    /// - 允许：WebFetch, WebSearch (信息获取)
    /// - 允许：TodoWrite (规划任务)
    /// - 允许：MCP 只读工具（根据具体工具特性）
    /// - 禁止：Edit, Write, MultiEdit, Bash (修改和执行)
    pub fn plan_mode() -> Self {
        Self {
            allowed_tools: vec![],    // CLI 的 --permission-mode plan 会自动处理
            disallowed_tools: vec![], // 不需要额外禁止，CLI 已经处理
            permission_mode: PermissionMode::Plan,
            auto_approve_edits: false,
            enable_dangerous_skip: false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{build_execution_args, ClaudeExecutionConfig};

    #[test]
    fn adaptive_thinking_models_omit_max_thinking_tokens() {
        let mut config = ClaudeExecutionConfig::default();
        config.max_thinking_tokens = Some(16_000);

        for model in [
            "sonnet",
            "opus",
            "haiku",
            "fable",
            "claude-sonnet-5-5",
            "claude-opus-5-5",
            "claude-haiku-5-5",
            "claude-fable-5-2",
        ] {
            let args = build_execution_args(&config, model);
            assert!(
                !args.contains(&"--max-thinking-tokens".to_string()),
                "model {model} should not pass legacy --max-thinking-tokens"
            );
        }

        let legacy_args = build_execution_args(&config, "claude-sonnet-4-5");
        assert!(legacy_args.contains(&"--max-thinking-tokens".to_string()));
    }
}
