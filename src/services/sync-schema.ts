/**
 * Single authoritative schema & canonical serialization helpers shared by
 * backup snapshots, WebDAV encryption baseline checks, and diff reporting.
 */

// Retired snapshot fields: never import them, even from old JSON exports or encrypted shards.
export const DEVICE_ONLY_SYNC_KEYS: ReadonlySet<string> = new Set([
  "logicweaverLauncherSearchMode", "todoistActiveProjectIdV1", "todoist_last_active_view",
  "bili_radio_active_folder_id", "biliEmbeddedPlaybackPositionsV1", "bili_upg_only_ungrouped_pref",
  "lw-rss-selected-v1"
]);

type Fields = Record<string, unknown>;
function record(value: unknown): value is Fields {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export const STAR_GROUP_BACKUP_SUFFIX = '_before_folder_only_v1';

export function isStarGroupBackupKey(key: string): boolean {
  return key.startsWith('ghLocalStarGroupsV1:') && key.endsWith(STAR_GROUP_BACKUP_SUFFIX);
}

export function isPortableStarGroupKey(key: string): boolean {
  return key.startsWith('ghLocalStarGroupsV1:') && !key.endsWith(STAR_GROUP_BACKUP_SUFFIX);
}

// Handle both a legacy single account and the current account-keyed map.
// A restore may reattach this device's fold state, never the sender's.
export function projectStarGroups(value: unknown, local: Fields = {}): unknown {
  if (!record(value)) return value;
  function project(account: unknown, key: string) {
    if (!record(account)) return account;
    const { collapsedIds: _discard, ...portable } = account;
    const existing = local[key];
    if (record(existing) && Array.isArray(existing.collapsedIds) && Array.isArray(account.groups)) {
      const valid = new Set(account.groups.filter(record).map(group => group.id));
      portable.collapsedIds = existing.collapsedIds.filter(id => typeof id === 'string' && valid.has(id));
    }
    return portable;
  }
  if (typeof value.owner === 'string') return project(value, 'ghLocalStarGroupsV1:' + value.owner);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !isStarGroupBackupKey(key))
      .map(([key, account]) => [key, project(account, key)])
  );
}

export const SYNC_CONNECTION_GROUPS: readonly (readonly string[])[] = [
  ["ghUser", "ghToken"],
  ["todoistToken"],
  ["googleCalendarSessionTokenV1"]
];

export const SENSITIVE_SYNC_KEYS = new Set<string>([
  "ghToken",
  "ghAiServiceConfigV1",
  "todoistToken",
  "googleCalendarSessionTokenV1"
]);

export const BASE_SYNC_KEYS = [
  "displaySize", "city", "showMotto", "showClock", "showSearch", "showWeather", "showSites", "showHomeGitHub", "allowSitesGithubOverlap", "showHomeNews", "showHomePlayer", "showHomeSiren", "showQuickSearchWallpaper", "showBili",
  "showTodo", "showLeftNavigation", "showNavBall", "showBookmarkPanel",
  "showBookmarkFoldersTop", "showStartupAnimation", "startupAnimationStyle", "pageTransitionEnabled", "pageTransitionStyle",
  "singleNewTab", "enableQuickSearch", "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer",
  "sitesTransparency", "githubTransparency", "weatherTransparency", "newsTransparency", "playerTransparency",
  "dockPosition", "dockAutoHide", "railAutoFold", "theme", "homeSkin", "experimentalHome", "bottomOrder", "bottomMatrixSizes", "heroGridPlacements", "liquidGlass", "sceneFrame", "windowFocusColor"
] as const;

export type BackupModuleId =
  | "launcher"
  | "ai"
  | "backpack"
  | "library"
  | "office"
  | "file_lifecycle"
  | "github"
  | "bilibili"
  | "todoist"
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
    label: "快捷导航、搜索与书签设置",
    description: "自定义快捷键、搜索引擎槽位、书签搜索排除目录与大文件夹布局",
    keys: [
      "customShortcuts", "searchIgnoredBookmarkFolders", "bookmarkFolderSizesV1",
      "tab_project_search_slots"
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
    label: "资料库（提示词、文章与书籍）",
    description: "提示词、收藏文章及分类层级；书签书籍的链接快照、排版，以及网站预览/书籍共用的备注与截图",
    keys: [
      "logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1",
      "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1",
      "bookmarkBooksV1"
    ],
    sensitive: false
  },
  {
    id: "library",
    label: "图片库",
    description: "图片原图与虚拟文件夹（需开启图片库同步；JSON 快照仅含索引，原图由 WebDAV 附件传输）",
    keys: ["imageLibraryV1"],
    sensitive: false
  },
  {
    id: 'office', label: '历史表格文档',
    description: '历史表格文档完整快照；编辑器已退役，仅保留数据兼容与同步，同一文档双端修改需显式处理冲突',
    keys: ['officeDocumentsV1'], sensitive: false
  },
  {
    id: 'file_lifecycle', label: '回收站与跨模块引用',
    description: '统一回收站可恢复快照与跨模块资源引用关系（本地版本历史仅留本机）',
    keys: ['unifiedTrashV1', 'fileReferencesV1'], sensitive: false
  },
  {
    id: "github",
    label: "GitHub 分组与备注",
    description: "Star 仓库本地分组、排序布局、仓库备注、历史仓库分组与 Archify Webhook",
    keys: [
      "ghRepoRemarksV1", "ghLocalStarGroupsV1",
      "gh_my_repo_groups_v2", "gh_my_repo_groups_map_v2",
      "ghSidebarTileOrderV1", "ghFolderRepoOrderV1", "ghFolderSizesV1",
      "ghArchifyWebhookUrl"
    ],
    sensitive: false
  },
  {
    id: "bilibili",
    label: "B 站工作台与电台",
    description: "收藏夹目录树、关注分组、自定义订阅频道、电台系列与播放偏好",
    keys: [
      "foTree", "biliFollowingGroupsV1", "biliSubCustomChannelsV1", "biliRadioSeriesV1",
      "bili_radio_mode"
    ],
    sensitive: false
  },
  {
    id: "todoist",
    label: "Todoist 扩展配置",
    description: "默认分组、番茄钟时长、任务开始日期、本地提醒、GitHub 投递目标与日历关联",
    keys: [
      "todoistDefaultSectionName", "todoistTimerDurationV1",
      "todoist_task_start_dates", "todoist_github_task_target_v1",
      "googleTodoistCalendarLinksV1",
      "todoist_reminder_v2"
    ],
    sensitive: false
  },
  {
    id: "rss",
    label: "RSS 订阅频道",
    description: "自定义 RSS / Atom 订阅列表，不含当前阅读位置",
    keys: [
      "lw-rss-channels-v1"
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
    label: "界面外观、Dock 与基础设置",
    description: "主题、壁纸、时钟样式、标语、Dock 布局与启用模块、语言及播放器收藏",
    keys: [
      ...BASE_SYNC_KEYS,
      "app_language", "logicweaver_installed_dock_modules", "logicweaver_dock_custom_order",
      "heroCustomMottoV1",
      "lw_clock_font", "lw_clock_color", "lw_clock_tz",
      "lw_side_font", "lw_side_color", "lw_bottom_font", "lw_bottom_color",
      "heroBackground", "heroBackgroundHistory",
      "customNewtabAvatar", "customAvatar",
      "msFavoriteSongs"
    ],
    sensitive: false
  },
  {
    id: "credentials",
    label: "账号连接与凭据（敏感）",
    description: "GitHub、Todoist、Google 日历与 GitHub AI 配置（含明文 Token / Key）",
    keys: [
      "ghUser", "ghToken", "ghAiServiceConfigV1", "todoistToken",
      "googleCalendarSessionTokenV1"
    ],
    sensitive: true
  }
] as const;

export const BACKUP_MODULE_MAP: Record<BackupModuleId, BackupModuleDefinition> = Object.fromEntries(
  BACKUP_MODULES.map((m) => [m.id, m])
) as Record<BackupModuleId, BackupModuleDefinition>;

export const CREDENTIAL_SYNC_KEYS = new Set<string>(BACKUP_MODULE_MAP.credentials.keys);

export function stripCredentialSettings(settings: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(settings)) {
    if (CREDENTIAL_SYNC_KEYS.has(key) || SENSITIVE_SYNC_KEYS.has(key)) continue;
    result[key] = value;
  }
  return result;
}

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
  app_language: "界面语言",
  sceneFrame: "壁纸构图",
  liquidGlass: "液态玻璃",
  windowFocusColor: "窗口聚焦颜色",
  homeSkin: "主页皮肤",
  experimentalHome: "实验性主页",
  bottomOrder: "主页小组件顺序",
  bottomMatrixSizes: "主页小组件方格尺寸",
  heroGridPlacements: "主页 12 列网格坐标",
  dockPosition: "Dock 停靠方位",
  dockAutoHide: "Dock 自动隐藏",
  railAutoFold: "挂架自动收起",
  lw_clock_font: "时钟字体",
  lw_clock_color: "时钟颜色",
  lw_clock_tz: "时钟时区",
  showMotto: "标语组件",
  showClock: "时钟组件",
  showSearch: "搜索栏",
  showWeather: "天气挂件",
  showSites: "书签看板",
  showHomeGitHub: "首页星标看板",
  allowSitesGithubOverlap: "允许书签与星标重叠切换",
  showHomeNews: "AI HOT 资讯",
  showHomePlayer: "音乐播放器",
  showHomeSiren: "莱茵唱片小组件",
  showBili: "B站卡片",
  showTodo: "待办卡片",
  showBookmarkPanel: "书签栏",
  singleNewTab: "极速搜索（旧设置）",
  autoOpenSideDrawerOnAiNav: "AI 跳转自动展开侧栏",
  city: "天气城市",
  todoistDefaultSectionName: "Todoist 默认分组名",
  todoistTimerDurationV1: "Todoist 番茄钟时长",
  ghArchifyWebhookUrl: "GitHub Archify Webhook",
  bili_radio_mode: "B站电台播放模式"
};

export const SYNC_ALL_FIELD_LABELS: Record<string, string> = {
  ...SYNC_DIFF_SETTING_LABELS,
  displaySize: "界面缩放尺寸",
  showQuickSearchWallpaper: "极速搜索壁纸",
  showLeftNavigation: "左侧导航栏",
  showNavBall: "悬浮导航球",
  showBookmarkFoldersTop: "书签文件夹置顶",
  showStartupAnimation: "开屏动画开关",
  startupAnimationStyle: "开屏动画风格",
  pageTransitionEnabled: "页面切换动画开关",
  pageTransitionStyle: "页面切换动画风格",
  sitesTransparency: "书签看板透明度",
  githubTransparency: "星标看板透明度",
  weatherTransparency: "天气卡片透明度",
  newsTransparency: "资讯卡片透明度",
  playerTransparency: "音乐播放器透明度",
  showHomeMusicVisualizer: "首页音乐律动效果",
  heroBackground: "当前壁纸",
  heroBackgroundHistory: "壁纸历史记录",
  customNewtabAvatar: "自定义头像",
  customAvatar: "自定义头像",
  msFavoriteSongs: "塞壬唱片收藏",
  logicweaver_installed_dock_modules: "Dock 启用组件",
  logicweaver_dock_custom_order: "Dock 图标排序",
  heroCustomMottoV1: "首页自定义标语",
  lw_side_font: "侧边时钟字体",
  lw_side_color: "侧边时钟颜色",
  lw_bottom_font: "底部文字字体",
  lw_bottom_color: "底部文字颜色",
  customShortcuts: "自定义快捷键",
  searchIgnoredBookmarkFolders: "搜索排除的书签目录",
  bookmarkFolderSizesV1: "书签文件夹卡片尺寸",
  tab_project_search_slots: "搜索引擎列表",
  byokProviderPrefsV1: "AI 模型偏好设置",
  logicweaver_prompt_backpack_v1: "提示词背包",
  logicweaver_prompt_backpack_categories_v1: "提示词分类",
  logicweaver_saved_articles_v1: "收藏文章",
  logicweaver_saved_article_categories_v1: "收藏文章分类",
  bookmarkBooksV1: "书籍及共用的网站备注与截图",
  imageLibraryV1: "图片库原图索引与文件夹",
  officeDocumentsV1: '表格文档完整快照',
  unifiedTrashV1: '统一回收站可恢复快照',
  fileReferencesV1: '跨模块文件引用关系',
  ghRepoRemarksV1: "GitHub 仓库备注",
  ghLocalStarGroupsV1: "GitHub Star 本地分组",
  gh_my_repo_groups_v2: "历史仓库分组",
  gh_my_repo_groups_map_v2: "历史仓库归属",
  ghSidebarTileOrderV1: "GitHub 侧栏排序",
  ghFolderRepoOrderV1: "GitHub 分组仓库排序",
  ghFolderSizesV1: "GitHub 分组卡片大小",
  foTree: "B 站收藏夹目录树",
  biliFollowingGroupsV1: "B 站关注分组",
  biliSubCustomChannelsV1: "B 站自定义订阅频道",
  biliRadioSeriesV1: "B 站电台合集",
  todoist_task_start_dates: "Todoist 任务开始日期",
  todoist_github_task_target_v1: "GitHub 任务投递目标",
  googleTodoistCalendarLinksV1: "Google 日历关联",
  todoist_reminder_v2: "Todoist 本地提醒",
  "lw-rss-channels-v1": "RSS 订阅频道",
  digitalEmployeesV1: "数字员工",
  tab_project_installed_web_plugins_v1: "外部网页插件",
  ghUser: "GitHub 账号",
  ghToken: "GitHub 登录凭据",
  ghAiServiceConfigV1: "GitHub AI 密钥设置",
  todoistToken: "Todoist 登录凭据",
  googleCalendarSessionTokenV1: "Google 日历凭据",
  multicaCredentialV1: "历史 AI 凭据",
  credentials: "账号与凭据"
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
