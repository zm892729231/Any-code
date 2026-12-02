export type View =
  | "projects"
  | "editor"
  | "codex-editor"
  | "gemini-editor"
  | "claude-file-editor"
  | "claude-tab-manager"
  | "settings"
  | "mcp"
  | "usage-dashboard"
  | "project-settings"
  | "claude-extensions";

export interface NavigationState {
  currentView: View;
  history: View[];
  previousView: View | null;
}
