/**
 * Gemini Slash Commands 兼容导出层
 *
 * 保留旧文件名，避免大面积修改引用。
 */

import {
  GEMINI_BUILT_IN_SLASH_COMMANDS,
  type SlashCommand,
} from './slashCommands';

export { GEMINI_BUILT_IN_SLASH_COMMANDS };

export function getGeminiNonInteractiveCommands(): SlashCommand[] {
  return GEMINI_BUILT_IN_SLASH_COMMANDS.filter((cmd) => cmd.supportsNonInteractive);
}
