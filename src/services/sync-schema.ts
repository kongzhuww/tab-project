/**
 * Single authoritative schema & canonical serialization helpers shared by
 * backup snapshots, WebDAV encryption baseline checks, and diff reporting.
 */

export const SYNC_CONNECTION_GROUPS: readonly (readonly string[])[] = [
  ["ghUser", "ghToken"],
  ["todoistToken", "todoistActiveProjectIdV1"],
  ["googleCalendarSessionTokenV1"]
];

export const SENSITIVE_SYNC_KEYS = new Set<string>([
  "ghToken",
  "todoistToken",
  "googleCalendarSessionTokenV1"
]);

export const BASE_SYNC_KEYS = [
  "displaySize", "city", "showWeather", "showSites", "showHomeGitHub", "showHomeNews", "showHomePlayer", "showQuickSearchWallpaper", "showBili",
  "showTodo", "showLeftNavigation", "showNavBall", "showBookmarkPanel",
  "showBookmarkFoldersTop", "showStartupAnimation", "startupAnimationStyle",
  "singleNewTab", "enableQuickSearch", "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer",
  "sitesTransparency", "weatherTransparency", "newsTransparency", "playerTransparency",
  "dockPosition", "dockAutoHide", "theme", "homeSkin", "experimentalHome", "bottomOrder", "windowFocusColor"
] as const;

export type BackupModuleId =
  | "launcher"
  | "ai"
  | "backpack"
  | "github"
  | "bilibili"
  | "rss"
  | "employees"
  | "plugins"
  | "appearance"
  | "credentials";

export interface BackupModuleDefinition {
  readonly id: BackupModuleId;
  readonly label: string;
  readonly description: string;
  readonly keys: readonly string[];
  readonly sensitive: boolean;
}

export const BACKUP_MODULES: readonly BackupModuleDefinition[] = [
  {
    id: "launcher",
    label: "快捷导航与书签设置",
    description: "自定义快捷键、书签搜索排除目录与大文件夹布局",
    keys: [
      "customShortcuts", "searchIgnoredBookmarkFolders", "bookmarkFolderSizesV1"
    ],
    sensitive: false
  },
  {
    id: "ai",
    label: "AI 工作区配置",
    description: "自定义 AI 接口地址、预设与模型偏好（不含 API Key）",
    keys: [
      "byokProviderPrefsV1"
    ],
    sensitive: false
  },
  {
    id: "backpack",
    label: "AI 资料库（提示词与文章）",
    description: "提示词背包、收藏文章及各自自定义分类",
    keys: [
      "logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1",
      "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1"
    ],
    sensitive: false
  },
  {
    id: "github",
    label: "GitHub 工作区",
    description: "Star 仓库本地分组、仓库备注与我的仓库分组",
    keys: [
      "ghRepoRemarksV1", "ghLocalStarGroupsV1",
      "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2"
    ],
    sensitive: false
  },
  {
    id: "bilibili",
    label: "B 站工作台与电台",
    description: "收藏夹目录树、关注分组、自定义订阅频道与电台系列",
    keys: [
      "foTree", "biliFollowingGroupsV1", "biliSubCustomChannelsV1", "biliRadioSeriesV1"
    ],
    sensitive: false
  },
  {
    id: "rss",
    label: "RSS 订阅频道",
    description: "自定义 RSS / Atom 订阅列表与当前选中频道",
    keys: [
      "lw-rss-channels-v1", "lw-rss-selected-v1"
    ],
    sensitive: false
  },
  {
    id: "employees",
    label: "数字员工",
    description: "数字员工配置（新设备恢复默认暂停）",
    keys: ["digitalEmployeesV1"],
    sensitive: false
  },
  {
    id: "plugins",
    label: "外部网页插件",
    description: "通过 GitHub 或 HTTPS 清单安装的外部网页插件及启用状态",
    keys: ["tab_project_installed_web_plugins_v1"],
    sensitive: false
  },
  {
    id: "appearance",
    label: "界面外观与基础设置",
    description: "主题、壁纸、头像、卡片开关、透明度与播放器收藏",
    keys: [
      ...BASE_SYNC_KEYS,
      "heroBackground", "heroBackgroundHistory",
      "customNewtabAvatar", "customAvatar",
      "msFavoriteSongs"
    ],
    sensitive: false
  },
  {
    id: "credentials",
    label: "账号连接与凭据（敏感）",
    description: "GitHub、Todoist 与 Google 日历连接配置（含明文 Token）",
    keys: [
      "ghUser", "ghToken", "todoistToken", "todoistActiveProjectIdV1",
      "googleCalendarSessionTokenV1"
    ],
    sensitive: true
  }
] as const;

export const BACKUP_MODULE_MAP: Record<BackupModuleId, BackupModuleDefinition> = Object.fromEntries(
  BACKUP_MODULES.map((m) => [m.id, m])
) as Record<BackupModuleId, BackupModuleDefinition>;

export const NON_SENSITIVE_BACKUP_MODULE_IDS: readonly BackupModuleId[] = BACKUP_MODULES
  .filter((m) => !m.sensitive)
  .map((m) => m.id);

export function getKeysForBackupModules(moduleIds: readonly BackupModuleId[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of moduleIds) {
    const mod = BACKUP_MODULE_MAP[id];
    if (!mod) continue;
    for (const key of mod.keys) {
      if (!seen.has(key)) {
        seen.add(key);
        result.push(key);
      }
    }
  }
  return result;
}

export const SYNC_DIFF_SETTING_LABELS: Record<string, string> = {
  enableQuickSearch: "极速搜索",
  theme: "界面主题",
  windowFocusColor: "窗口聚焦颜色",
  homeSkin: "主页皮肤",
  experimentalHome: "实验性主页",
  bottomOrder: "主页底部布局顺序",
  showWeather: "天气挂件",
  showSites: "书签看板",
  showHomeGitHub: "首页 GitHub 收藏夹",
  showHomeNews: "AI HOT 资讯",
  showHomePlayer: "音乐播放器",
  showBili: "B站卡片",
  showTodo: "待办卡片",
  showBookmarkPanel: "书签栏",
  singleNewTab: "极速搜索（旧设置）",
  autoOpenSideDrawerOnAiNav: "AI 跳转自动展开侧栏",
  city: "天气城市"
};

export function canonicalJson(value: unknown, depth = 0): string {
  if (depth > 64) return JSON.stringify(value) ?? "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item, depth + 1)).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .filter((key) => obj[key] !== undefined)
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(obj[key], depth + 1)}`)
    .join(",")}}`;
}
