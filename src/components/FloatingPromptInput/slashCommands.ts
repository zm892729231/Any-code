/**
 * 统一 Slash Command 定义
 *
 * 设计目标：
 * 1. 菜单层统一展示三引擎命令；
 * 2. 明确区分“可在当前 Workbench 非交互执行”与“仅 CLI 交互可用”；
 * 3. 为后续 App 接管型命令保留扩展位；
 * 4. 避免像 /compact 那样在错误模式下触发新建会话。
 */

export type ExecutionEngine = 'claude' | 'codex' | 'gemini';
export type SlashCommandSource = 'built-in' | 'project' | 'user';
export type SlashCommandCategory =
  | 'session'
  | 'context'
  | 'system'
  | 'git'
  | 'config'
  | 'custom'
  | 'plugin';

export type SlashCommandAvailability =
  | 'supported'
  | 'interactive-only'
  | 'app-only'
  | 'unsupported';

export interface SlashCommand {
  /** 命令名，不带 / */
  name: string;
  /** 命令说明 */
  description: string;
  /** 命令来源 */
  source: SlashCommandSource;
  /** 分类 */
  category: SlashCommandCategory;
  /** 所属引擎 */
  engine: ExecutionEngine;
  /** 当前 Workbench 下是否允许执行 */
  availability: SlashCommandAvailability;
  /** 是否支持当前非交互执行链路 */
  supportsNonInteractive: boolean;
  /** 参数提示 */
  argHint?: string;
  /** 是否优先复用当前会话，而不是新建会话 */
  requiresSessionResume?: boolean;
  /** 别名，仅用于搜索 */
  aliases?: string[];
}

const createCommand = (
  engine: ExecutionEngine,
  name: string,
  description: string,
  category: SlashCommandCategory,
  options: Partial<Omit<SlashCommand, 'engine' | 'name' | 'description' | 'category' | 'source'>> = {}
): SlashCommand => ({
  engine,
  name,
  description,
  category,
  source: 'built-in',
  availability: 'supported',
  supportsNonInteractive: true,
  ...options,
});

/**
 * Claude 内置命令
 * 说明：
 * - 这里只把对当前 App 更稳的口径标为 supported；
 * - 很多命令 CLI 里存在，但在 Workbench 这种非交互流里并不适合直接跑，标记为 interactive-only。
 */
export const CLAUDE_BUILT_IN_SLASH_COMMANDS: SlashCommand[] = [
  createCommand('claude', 'compact', '压缩当前会话上下文', 'session', {
    argHint: '[instructions]',
    requiresSessionResume: true,
  }),
  createCommand('claude', 'context', '查看上下文使用情况', 'context'),
  createCommand('claude', 'cost', '查看 Token 成本统计', 'context'),
  createCommand('claude', 'usage', '查看订阅/额度使用情况', 'context'),
  createCommand('claude', 'stats', '查看使用统计与历史', 'context'),
  createCommand('claude', 'status', '查看当前会话状态与配置', 'system'),
  createCommand('claude', 'doctor', '检查 Claude Code 安装与环境', 'system'),
  createCommand('claude', 'init', '初始化项目的 CLAUDE.md', 'system'),
  createCommand('claude', 'review', '对当前变更执行代码审查', 'git'),
  createCommand('claude', 'security-review', '执行安全审查', 'git'),
  createCommand('claude', 'pr-comments', '查看 PR 评论', 'git'),
  createCommand('claude', 'todos', '列出当前 TODO 项', 'system'),
  createCommand('claude', 'bashes', '列出后台任务', 'system'),

  createCommand('claude', 'clear', '清空会话历史', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'resume', '恢复之前的会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    argHint: '[session]',
  }),
  createCommand('claude', 'rename', '重命名当前会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    argHint: '<name>',
  }),
  createCommand('claude', 'export', '导出当前会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    argHint: '[filename]',
  }),
  createCommand('claude', 'help', '显示帮助信息', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'config', '打开配置界面', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'model', '切换模型', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'permissions', '查看或修改权限', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'privacy-settings', '隐私设置', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'output-style', '设置输出样式', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    argHint: '[style]',
  }),
  createCommand('claude', 'add-dir', '添加额外工作目录', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'memory', '编辑 CLAUDE.md 记忆文件', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'rewind', '回退会话或代码', 'git', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'mcp', '管理 MCP 服务连接', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'ide', '管理 IDE 集成', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'hooks', '管理 Hooks 配置', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'plugin', '管理 Claude 插件', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    aliases: ['plugins'],
  }),
  createCommand('claude', 'agents', '管理子代理', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'sandbox', '启用或配置沙箱', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'login', '登录 Claude 账户', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'logout', '退出 Claude 账户', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'bug', '报告 Bug', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'release-notes', '查看发布说明', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'vim', '切换 Vim 模式', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'statusline', '设置状态栏 UI', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'terminal-setup', '安装终端快捷键', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'install-github-app', '安装 GitHub Actions', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('claude', 'exit', '退出当前会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
];

/**
 * Codex 内置命令
 * 说明：
 * - 这里优先纳入已确认存在的 slash commands；
 * - 需要依赖当前线程状态的命令，标记 requiresSessionResume；
 * - 纯交互 UI 命令暂时只展示，不直接执行。
 */
export const CODEX_BUILT_IN_SLASH_COMMANDS: SlashCommand[] = [
  createCommand('codex', 'compact', '压缩当前线程上下文', 'session', {
    argHint: '[instructions]',
    requiresSessionResume: true,
    aliases: ['compress'],
  }),
  createCommand('codex', 'status', '查看当前会话配置和 Token 使用', 'context', {
    requiresSessionResume: true,
  }),
  createCommand('codex', 'review', '审查当前改动并找出问题', 'git', {
    requiresSessionResume: true,
  }),
  createCommand('codex', 'mcp', '查看或管理 MCP 工具', 'system', {
    argHint: '[verbose]',
    requiresSessionResume: true,
  }),
  createCommand('codex', 'init', '创建 AGENTS.md 供 Codex 使用', 'system', {
    requiresSessionResume: true,
  }),
  createCommand('codex', 'goal', '设置或查看长任务目标', 'system', {
    argHint: '[objective]',
    requiresSessionResume: true,
  }),

  createCommand('codex', 'permissions', '选择 Codex 可执行的权限级别', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'model', '切换模型和推理强度', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'resume', '恢复保存的会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'fork', 'Fork 当前会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'chat', '在会话中开启新聊天', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'skills', '列出可用技能', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'plugins', '管理插件', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    aliases: ['plugin'],
  }),
  createCommand('codex', 'logout', '退出 Codex 账户', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'clear', '清空当前聊天', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('codex', 'exit', '退出 Codex', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
];

/**
 * Gemini 内置命令
 * 说明：
 * - Gemini CLI 自身命令比当前项目里原来的列表多；
 * - 这里只先纳入已经确认存在、且适合当前架构的命令。
 */
export const GEMINI_BUILT_IN_SLASH_COMMANDS: SlashCommand[] = [
  createCommand('gemini', 'compress', '压缩上下文并替换为摘要', 'session', {
    aliases: ['compact', 'summarize'],
    requiresSessionResume: true,
  }),
  createCommand('gemini', 'stats', '查看会话/模型/工具统计', 'context'),
  createCommand('gemini', 'commands', '管理自定义 slash commands', 'system', {
    argHint: '[list|reload]',
  }),
  createCommand('gemini', 'commands:list', '列出可用自定义命令', 'system'),
  createCommand('gemini', 'commands:reload', '重载自定义命令定义', 'system'),
  createCommand('gemini', 'model', '设置当前模型', 'config', {
    argHint: 'set <model-name> [--persist]',
  }),
  createCommand('gemini', 'permissions', '管理目录信任权限', 'config', {
    argHint: 'trust [directory]',
  }),
  createCommand('gemini', 'skills', '管理 Gemini 技能', 'system', {
    argHint: '[list|disable|enable|reload]',
  }),
  createCommand('gemini', 'extensions', '管理扩展', 'system', {
    argHint: '[list|install|update|reload|uninstall]',
  }),
  createCommand('gemini', 'mcp', '管理 MCP 服务连接', 'system', {
    argHint: '[list|auth|...]',
  }),
  createCommand('gemini', 'init', '初始化项目 GEMINI.md', 'system'),

  createCommand('gemini', 'help', '显示帮助信息', 'system', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('gemini', 'clear', '清空当前会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('gemini', 'chat', '切换聊天相关功能', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('gemini', 'resume', '管理 checkpoint 会话', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
    argHint: '[save|resume|delete|share]',
  }),
  createCommand('gemini', 'settings', '打开设置', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('gemini', 'tools', '管理可用工具', 'config', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
  createCommand('gemini', 'quit', '退出 Gemini CLI', 'session', {
    availability: 'interactive-only',
    supportsNonInteractive: false,
  }),
];

export const CATEGORY_LABELS: Record<SlashCommandCategory, string> = {
  session: '会话',
  context: '上下文',
  system: '系统',
  git: 'Git/代码',
  config: '配置',
  custom: '自定义',
  plugin: '插件',
};

export const SOURCE_LABELS: Record<SlashCommandSource, string> = {
  'built-in': '内置',
  project: '项目',
  user: '用户',
};

export const AVAILABILITY_LABELS: Record<SlashCommandAvailability, string> = {
  supported: '可执行',
  'interactive-only': '仅交互',
  'app-only': '由应用接管',
  unsupported: '不可用',
};

export function getBuiltInSlashCommands(engine: ExecutionEngine): SlashCommand[] {
  switch (engine) {
    case 'codex':
      return CODEX_BUILT_IN_SLASH_COMMANDS;
    case 'gemini':
      return GEMINI_BUILT_IN_SLASH_COMMANDS;
    case 'claude':
    default:
      return CLAUDE_BUILT_IN_SLASH_COMMANDS;
  }
}

export function resolveSlashCommand(
  engine: ExecutionEngine,
  rawName: string
): SlashCommand | undefined {
  const normalized = rawName.trim().toLowerCase();
  return getBuiltInSlashCommands(engine).find((cmd) => {
    if (cmd.name.toLowerCase() === normalized) {
      return true;
    }
    return cmd.aliases?.some((alias) => alias.toLowerCase() === normalized);
  });
}

export function getNonInteractiveCommands(engine: ExecutionEngine): SlashCommand[] {
  return getBuiltInSlashCommands(engine).filter((cmd) => cmd.supportsNonInteractive);
}

export function filterSlashCommands(
  commands: SlashCommand[],
  query: string,
  nonInteractiveOnly = false,
  engine?: ExecutionEngine
): SlashCommand[] {
  let filtered = commands;

  if (engine) {
    filtered = filtered.filter((cmd) => cmd.engine === engine);
  }

  if (nonInteractiveOnly) {
    filtered = filtered.filter((cmd) => cmd.supportsNonInteractive);
  }

  if (query) {
    const lowerQuery = query.toLowerCase();
    filtered = filtered.filter((cmd) => {
      return (
        cmd.name.toLowerCase().includes(lowerQuery) ||
        cmd.description.toLowerCase().includes(lowerQuery) ||
        cmd.aliases?.some((alias) => alias.toLowerCase().includes(lowerQuery))
      );
    });
  }

  return filtered;
}

export function groupCommandsByCategory(
  commands: SlashCommand[]
): Map<SlashCommandCategory | string, SlashCommand[]> {
  const groups = new Map<SlashCommandCategory | string, SlashCommand[]>();

  for (const cmd of commands) {
    const existing = groups.get(cmd.category) || [];
    existing.push(cmd);
    groups.set(cmd.category, existing);
  }

  return groups;
}
