export interface ShortcutTool {
  id: string;
  label: string;
  defaultKey: string;
  group: "navigation" | "components";
  moduleId?: string;
  enabledBy?: string;
}

// One catalog for settings and dispatch. Retired tool preferences remain stored,
// but are not presented or executed as live shortcuts.
export const AVAILABLE_SHORTCUT_TOOLS: readonly ShortcutTool[] = [
  { id: "nav-wheel", label: "导航轮盘", defaultKey: "Alt+E", group: "navigation" },
  { id: "toolbox", label: "工具轮盘", defaultKey: "Alt+Q", group: "navigation" },
  { id: "settings", label: "设置", defaultKey: "Alt+,", group: "navigation" },
  { id: "search", label: "聚焦搜索栏", defaultKey: "/", group: "navigation" },
  { id: "todoist", label: "todoist 任务看板", defaultKey: "Alt+D", group: "components", moduleId: "todoist" },
  { id: "music", label: "网易云模块", defaultKey: "", group: "components", moduleId: "music" },
  { id: "stickers", label: "表情库", defaultKey: "", group: "components", moduleId: "stickers" }
];

export const DEFAULT_TOOL_SHORTCUTS: Record<string, string> = Object.fromEntries(
  AVAILABLE_SHORTCUT_TOOLS.map(tool => [tool.id, tool.defaultKey])
);
