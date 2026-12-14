import { reactive, readonly } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { homePrefsState } from "../launcher/home-prefs-state";

declare const chrome: any;

export type PluginCategory =
  | "all"
  | "installed"
  | "productivity"
  | "communication"
  | "system"
  | "entertainment"
  | "media";

export type StoreItemKind = "widget" | "module" | "plugin";
export type HomeWidgetPrefKey =
  | "showMotto"
  | "showClock"
  | "showSearch"
  | "showWeather"
  | "showHomePlayer"
  | "showSites"
  | "showHomeGitHub"
  | "showHomeNews"
  | "showTodo";

export const HOME_WIDGET_PREF_MAP: Readonly<Record<string, HomeWidgetPrefKey>> = {
  "home-motto": "showMotto",
  "home-clock": "showClock",
  "home-search": "showSearch",
  "home-weather": "showWeather",
  "home-player": "showHomePlayer",
  "home-sites": "showSites",
  "home-github": "showHomeGitHub",
  "home-aihot": "showHomeNews",
  "home-todo": "showTodo",
};

const HOME_WIDGET_PARENT_PLUGIN: Readonly<Record<string, string>> = {
  "home-aihot": "daily-aihot",
  "home-todo": "todoist",
};

const WIDGET_PREF_KEYS = Object.values(HOME_WIDGET_PREF_MAP) as HomeWidgetPrefKey[];

export interface PluginMarketItem {
  id: string;
  title: string;
  version: string;
  kind?: StoreItemKind; // "module" 为独立小窗模块，"plugin" 为全屏常驻插件
  category: PluginCategory;
  categoryLabel: string;
  icon?: string;
  emoji?: string;
  desc: string;
  author: string;
  tags: string[];
  builtIn: boolean;
  docUrl?: string;
  downloadUrl?: string;
  isDev?: boolean; // 实验性组件需显式逐项启用；不纳入批量启用
  devNotice?: string;
}

export const PLUGIN_CATALOG: readonly PluginMarketItem[] = [
  // ==================== 1. 独立模块区 (Modules) ====================
  {
    id: "multica",
    title: "AI 工作区",
    version: "v1.0.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · AI 助手",
    icon: "assets/nav-ai.svg",
    emoji: "✦",
    desc: "本机终端 Agent（Pi / Claude Code / Codex / ACP）与多模型对话、定时自动化及数字员工工作台。",
    author: "tab-project Lab",
    tags: ["本机 Agent", "多模型", "自动化", "工作台"],
    builtIn: true,
    isDev: true,
    devNotice: "实验性功能：新用户默认关闭，需单独启用。功能仍在完善，使用前请核对本机工具权限与外部模型调用费用。"
  },
  {
    id: 'file-center', title: '文件中心', version: 'v0.1.0', kind: 'module', category: 'productivity',
    categoryLabel: '独立模块 · 资料', icon: 'assets/nav-folder.svg', author: 'tab-project',
    desc: '按标题查找背包、图片库、书籍与表格，管理双向引用和回收站。', tags: ['文件', '检索', '引用', '回收站'],
    builtIn: true, isDev: true, devNotice: '默认关闭。仅按需读取现有资料，不扫描磁盘。引用随 WebDAV 同步，不包含原文件。'
  },
  {
    id: 'diagnostics', title: '开发者诊断', version: 'v0.1.0', kind: 'module', category: 'system',
    categoryLabel: '开发工具 · 诊断', icon: 'assets/nav-workbench.svg', author: 'tab-project',
    desc: '查看页面启动耗时、托管定时器、活跃音频轨、分层存储占用与模块权限边界。', tags: ['诊断', '性能', '存储', '权限'],
    builtIn: true, isDev: true, devNotice: '仅供开发者使用，默认关闭、纯本地运行，绝不采集或上传遥测数据。'
  },
  {
    id: 'office', title: '表格编辑器', version: 'v0.1.0', kind: 'module', category: 'productivity',
    categoryLabel: '独立模块 · 表格', icon: 'assets/nav-office.svg',
    desc: '基于 Univer 开源核心的本地表格编辑器，支持基础公式、多工作表、自动保存，以及 XLSX（仅值）、CSV/TSV 与完整 JSON 快照交换。',
    author: 'tab-project / Univer', tags: ['表格', 'XLSX', 'CSV', '本地草稿', '独立页面'], builtIn: true, isDev: true,
    devNotice: '实验性，新用户默认关闭、需单独启用。XLSX 仅交换全部工作表的值（≤8 MiB、≤16 表），隐藏内容将变为可见，公式仅取可能过期的缓存值（无缓存将拒绝），日期通常为数字序列；不保留格式、图表、宏，也不支持 Word/PPT。CSV 仅导出当前表（≤2 MiB）；完整编辑备份请导出 JSON（单文档 ≤4 MiB、整库 ≤50 份 / 12 MiB）。已保存文档遵循已配置的 WebDAV 同步与加密设置。'
  },
  {
    id: "backpack",
    title: "资料库",
    version: "v2.0.0",
    kind: "module",
    category: "productivity",
    categoryLabel: "独立模块 · 资料库",
    icon: "assets/nav-folder.svg",
    emoji: "📁",
    desc: "Windows 11 文件资源管理器风格的独立资料库，统一整理提示词、收藏文章与本地图片文件夹。",
    author: "tab-project Lab",
    tags: ["提示词", "文章收藏", "图片管理", "独立浮窗"],
    builtIn: true
  },
  {
    id: "todoist",
    title: "todoist",
    version: "v3.0.0",
    kind: "module",
    category: "productivity",
    categoryLabel: "独立模块 · 待办",
    icon: "assets/nav-todoist.svg",
    emoji: "✅",
    desc: "独立可拖动待办看板与项目协作工作台，支持日历联动、时间规划与云端标签管理。",
    author: "Doist / tab-project",
    tags: ["待办看板", "日程规划", "独立浮窗"],
    builtIn: true
  },
  {
    id: "music",
    title: "网易云模块",
    version: "v2.0.1",
    kind: "module",
    category: "media",
    categoryLabel: "独立模块 · 多媒体",
    icon: "assets/netease.svg",
    emoji: "🎵",
    desc: "网易云音乐在线搜索、浏览器官网会话只读连接、同步个人歌单与每日推荐歌曲，独立小窗便捷操控。",
    author: "Netease Cloud",
    tags: ["网易云", "在线歌单", "官网会话"],
    builtIn: true
  },
  {
    id: "siren",
    title: "莱茵唱片",
    version: "v1.0.0",
    kind: "module",
    category: "media",
    categoryLabel: "独立模块 · 多媒体",
    icon: "assets/siren.svg",
    emoji: "💿",
    desc: "塞壬唱片 MSR 官方原声专辑与曲库独立浏览播放窗口，支持专辑检索、曲目收藏与首页黑胶联动。",
    author: "Monster Siren / tab-project",
    tags: ["塞壬唱片", "原声专辑", "独立浮窗"],
    builtIn: true
  },

  // ==================== 2. 全屏插件区 (Plugins) ====================
  {
    id: "daily-bilibili",
    title: "b站插件",
    version: "v2.8.0",
    kind: "plugin",
    category: "media",
    categoryLabel: "全屏插件 · 影院",
    icon: "assets/bilibili.svg",
    emoji: "📺",
    desc: "B站全屏双栏收藏夹知识库、小窗画中画影院、AI 字幕提取与原声电台一体化工作台。",
    author: "tab-project Lab",
    tags: ["核心常驻", "Bilibili", "视频整理"],
    builtIn: true
  },
  {
    id: "card-github",
    title: "github插件",
    version: "v2.5.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · 开发",
    icon: "assets/nav-github.svg",
    emoji: "🐙",
    desc: "GitHub Star 知识库整理、本地多级分类文件夹、实时趋势发现与仓库 AI 智能分析。",
    author: "GitHub Community",
    tags: ["核心常驻", "代码仓库", "Star管理"],
    builtIn: true
  },
  {
    id: "daily-aihot",
    title: "ai hot插件",
    version: "v1.8.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · 资讯",
    icon: "assets/nav-aihot.svg",
    emoji: "🔥",
    desc: "查看 AI 资讯和开源项目动态，支持分页浏览和文章阅读。",
    author: "tab-project Lab",
    tags: ["核心常驻", "AI资讯", "前沿技术"],
    builtIn: true
  },

  // ==================== 3. 首页小组件区 (Home Widgets) ====================
  {
    id: "home-motto",
    title: "标语组件",
    version: "v1.0.0",
    kind: "widget",
    category: "system",
    categoryLabel: "小组件 · 主页顶部",
    emoji: "💬",
    desc: "显示问候语或自定义标语。点击编辑，滚轮切换历史，可在首页网格中移动。",
    author: "tab-project Lab",
    tags: ["小组件", "问候标语", "顶部挂件"],
    builtIn: true
  },
  {
    id: "home-clock",
    title: "时钟组件",
    version: "v1.0.0",
    kind: "widget",
    category: "system",
    categoryLabel: "小组件 · 主页核心",
    emoji: "🕒",
    desc: "首页数字时钟与日期卡片，支持字体风格、秒数开关与 12 列网格自由摆放（4×1）。",
    author: "tab-project Lab",
    tags: ["小组件", "数字时钟", "核心挂件"],
    builtIn: true
  },
  {
    id: "home-search",
    title: "搜索栏",
    version: "v1.0.0",
    kind: "widget",
    category: "productivity",
    categoryLabel: "小组件 · 快捷搜索",
    emoji: "🔍",
    desc: "集成多引擎、/bm 书签过滤与 GitHub 检索的首页搜索栏，支持在 12 列网格中自由摆放（6×1）。",
    author: "tab-project Lab",
    tags: ["小组件", "极速搜索", "引擎切换"],
    builtIn: true
  },
  {
    id: "home-weather",
    title: "天气组件",
    version: "v1.0.0",
    kind: "widget",
    category: "system",
    categoryLabel: "小组件 · 时钟右侧",
    emoji: "⛅",
    desc: "显示在首页时钟右侧的实时天气挂件，支持城市温度、天气图标与多日预报浮窗。",
    author: "tab-project Lab",
    tags: ["小组件", "实时天气", "时钟挂件"],
    builtIn: true
  },
  {
    id: "home-player",
    title: "黑胶播放器",
    version: "v1.0.0",
    kind: "widget",
    category: "media",
    categoryLabel: "小组件 · 时钟左侧",
    emoji: "🎧",
    desc: "显示在首页时钟左侧的黑胶唱片播放卡片，支持切歌、暂停与专辑封面律动展示。",
    author: "tab-project Lab",
    tags: ["小组件", "黑胶音乐", "时钟挂件"],
    builtIn: true
  },
  {
    id: "home-sites",
    title: "书签看板",
    version: "v2.0.0",
    kind: "widget",
    category: "productivity",
    categoryLabel: "小组件 · 主页底部",
    icon: "assets/nav-folder.svg",
    emoji: "🗂️",
    desc: "新标签页底部核心书签网格看板，支持多板块切换、大/中文件夹收纳与拖拽整理。",
    author: "tab-project Lab",
    tags: ["小组件", "书签看板", "底部卡片"],
    builtIn: true
  },
  {
    id: "home-github",
    title: "星标看板",
    version: "v1.0.0",
    kind: "widget",
    category: "productivity",
    categoryLabel: "小组件 · 主页底部",
    icon: "assets/github-star.svg",
    emoji: "⭐",
    desc: "展示 GitHub Star 分类与常用项目，支持方格矩阵独立陈列或与书签看板重叠切换。",
    author: "GitHub Community",
    tags: ["小组件", "星标看板", "方格矩阵"],
    builtIn: true
  },
  {
    id: "home-aihot",
    title: "AI HOT 资讯卡片",
    version: "v1.2.0",
    kind: "widget",
    category: "productivity",
    categoryLabel: "小组件 · 主页底部",
    icon: "assets/nav-aihot.svg",
    emoji: "🔥",
    desc: "展示在主页底部的 AI 热点与自定义 RSS 情报流卡片，点击标题可直接在阅读器打开。",
    author: "tab-project Lab",
    tags: ["小组件", "AI 资讯", "底部卡片"],
    builtIn: true
  },
  {
    id: "home-todo",
    title: "Todoist 待办卡片",
    version: "v1.1.0",
    kind: "widget",
    category: "productivity",
    categoryLabel: "小组件 · 主页底部",
    icon: "assets/nav-todoist.svg",
    emoji: "✅",
    desc: "展示在主页底部的 Todoist 任务概览卡片，实时同步收件箱、今天及项目待办任务。",
    author: "Doist / tab-project",
    tags: ["小组件", "Todoist", "底部卡片"],
    builtIn: true
  }
];

export const CORE_PLUGIN_IDS: readonly string[] = [
  "todoist", "backpack", "daily-bilibili", "card-github", "daily-aihot"
];

const STORAGE_KEY = "logicweaver_installed_dock_modules";
const DEV_STORAGE_KEY = "logicweaver_dev_mode";

export interface PluginMarketState {
  isOpen: boolean;
  isSaving: boolean;
  searchQuery: string;
  selectedCategory: PluginCategory;
  kindFilter: StoreItemKind;
  kindFilterRequest: number;
  installedIds: string[];
  isDevMode: boolean;
  errorMessage: string;
}

function loadDevMode(): boolean {
  try {
    return localStorage.getItem(DEV_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

let installedReadFailed = false;
function loadInstalledIds(): string[] {
  try {
    installedReadFailed = false;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.every(id => typeof id === "string")) {
        throw new Error("Invalid enabled module preference");
      }
      return Array.from(new Set(parsed as string[])).filter(id => id !== "daily-youtube" && id !== "chat");
    }
  } catch {
    installedReadFailed = true;
  }
  return ["music"];
}

function persistInstalledIds(ids: string[]): boolean {
  try {
    const serialized = JSON.stringify(ids);
    localStorage.setItem(STORAGE_KEY, serialized);
    if (hasExtensionLocalStorage()) {
      void writeExtensionStorage({ [STORAGE_KEY]: ids }).catch(() => {});
    }
    return localStorage.getItem(STORAGE_KEY) === serialized;
  } catch {
    return false;
  }
}

const state = reactive<PluginMarketState>({
  isOpen: false,
  isSaving: false,
  searchQuery: "",
  selectedCategory: "all",
  kindFilter: "plugin",
  kindFilterRequest: 0,
  installedIds: loadInstalledIds(),
  isDevMode: loadDevMode(),
  errorMessage: installedReadFailed ? "启用状态读取失败，暂不允许覆盖；重新打开可重读。" : ""
});

function hydrateWidgetPrefs(): void {
  if (!hasExtensionLocalStorage()) return;
  void readExtensionStorage(WIDGET_PREF_KEYS)
    .then((values) => {
      if (!values || typeof values !== "object") return;
      for (const key of WIDGET_PREF_KEYS) {
        if (Object.prototype.hasOwnProperty.call(values, key)) {
          homePrefsState[key] = (values as Record<string, unknown>)[key] !== false;
        }
      }
    })
    .catch(() => {});
}

async function commitWidgetPref(id: string, enabled: boolean): Promise<boolean> {
  const prefKey = HOME_WIDGET_PREF_MAP[id];
  if (!prefKey) return false;
  if (state.isSaving) {
    state.errorMessage = "启用状态正在保存，未重复提交。";
    return false;
  }
  if (enabled) {
    const parentId = HOME_WIDGET_PARENT_PLUGIN[id];
    if (parentId && !pluginMarketController.isInstalled(parentId)) {
      const parentOk = await pluginMarketController.install(parentId);
      if (!parentOk) return false;
    }
  }
  const previous = homePrefsState[prefKey];
  state.isSaving = true;
  state.errorMessage = "";
  homePrefsState[prefKey] = enabled;
  try {
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({ [prefKey]: enabled });
    }
    return true;
  } catch {
    homePrefsState[prefKey] = previous;
    state.errorMessage = "小组件开关保存失败，已恢复原状态。";
    return false;
  } finally {
    state.isSaving = false;
  }
}

async function commitInstalledIds(change: (latest: string[]) => string[] | null): Promise<boolean> {
  if (state.isSaving) {
    state.errorMessage = "启用状态正在保存，未重复提交。";
    return false;
  }
  if (installedReadFailed) {
    state.errorMessage = "启用状态读取失败，未覆盖原数据。请重新打开商店重读。";
    return false;
  }
  if (typeof navigator === "undefined" || !navigator.locks?.request) {
    state.errorMessage = "当前环境不支持跨标签写入保护，未保存启用状态。";
    return false;
  }
  state.isSaving = true;
  state.errorMessage = "";
  const controller = new AbortController();
  const deadline = Date.now() + 10000;
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    return await navigator.locks.request(`logicweaver:market:${STORAGE_KEY}`,
      { mode: "exclusive", signal: controller.signal }, () => {
        if (controller.signal.aborted || Date.now() >= deadline) {
          state.errorMessage = "等待其他页面保存超时，未提交本次修改；请稍后再试。";
          return false;
        }
        // Cooperating tabs serialize the latest-read/intent/write block, with no await inside.
        const latest = loadInstalledIds();
        if (installedReadFailed) {
          state.errorMessage = "最新启用状态读取失败，未覆盖其他页面的数据。";
          return false;
        }
        const changed = change(latest);
        if (changed === null) return false;
        const next = Array.from(new Set(changed));
        if (!persistInstalledIds(next)) {
          installedReadFailed = true;
          state.errorMessage = "启用状态保存结果未确认，当前 Dock 保留；请重新打开商店核对，未自动重试。";
          return false;
        }
        state.installedIds = next;
        state.errorMessage = "";
        window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"));
        return true;
      });
  } catch {
    state.errorMessage = controller.signal.aborted
      ? "等待其他页面保存超时，未提交本次修改；请稍后再试。"
      : "跨标签写入保护不可用，未自动重试；请重新打开商店核对。";
    return false;
  } finally {
    clearTimeout(timer);
    state.isSaving = false;
  }
}

// Storage events update display; the Web Lock serializes participating controller writes.
if (typeof window !== "undefined") {
  window.addEventListener("storage", event => {
    if (event.storageArea !== localStorage) return;
    if (event.key === STORAGE_KEY || event.key === null) {
      const next = loadInstalledIds();
      if (installedReadFailed) {
        state.errorMessage = "其他页面的启用状态无法读取，当前入口保留，未覆盖数据。";
      } else {
        state.installedIds = next;
        state.errorMessage = "";
        window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"));
      }
    }
    if (event.key === DEV_STORAGE_KEY || event.key === null) state.isDevMode = loadDevMode();
  });
  const applySyncedInstalledIds = (incoming: unknown) => {
    if (!Array.isArray(incoming) || !incoming.every(id => typeof id === "string")) return;
    const next = Array.from(new Set(incoming)).filter(id => id !== "daily-youtube" && id !== "chat");
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    installedReadFailed = false;
    state.installedIds = next;
    state.errorMessage = "";
    window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"));
  };
  window.addEventListener("logicweaver:sync-restored", (ev: any) => {
    const detail = ev?.detail;
    if (detail && typeof detail === "object" && detail[STORAGE_KEY]) {
      applySyncedInstalledIds(detail[STORAGE_KEY]);
    }
  });
  if (hasExtensionLocalStorage()) {
    void readExtensionStorage([STORAGE_KEY, ...WIDGET_PREF_KEYS]).then((res) => {
      if (Array.isArray(res?.[STORAGE_KEY])) applySyncedInstalledIds(res[STORAGE_KEY]);
      for (const key of WIDGET_PREF_KEYS) {
        if (res && Object.prototype.hasOwnProperty.call(res, key)) {
          homePrefsState[key] = (res as Record<string, unknown>)[key] !== false;
        }
      }
    }).catch(() => {});
    chrome.storage?.onChanged?.addListener?.((changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area !== "local") return;
      if (changes[STORAGE_KEY]?.newValue) {
        applySyncedInstalledIds(changes[STORAGE_KEY].newValue);
      }
      for (const key of WIDGET_PREF_KEYS) {
        if (changes[key] !== undefined && Object.prototype.hasOwnProperty.call(changes[key], "newValue")) {
          homePrefsState[key] = changes[key].newValue !== false;
        }
      }
    });
  }
}

export const pluginMarketController = {
  get state() {
    return readonly(state);
  },

  isInstalled(id: string): boolean {
    const widgetPrefKey = HOME_WIDGET_PREF_MAP[id];
    if (widgetPrefKey) {
      const parentId = HOME_WIDGET_PARENT_PLUGIN[id];
      if (parentId && !this.isInstalled(parentId)) return false;
      return Boolean(homePrefsState[widgetPrefKey]);
    }
    // Core entries are available by default, not necessarily mounted or running.
    if (CORE_PLUGIN_IDS.includes(id)) {
      return !state.installedIds.includes(`disabled:${id}`);
    }
    return state.installedIds.includes(id);
  },

  isCorePlugin(id: string): boolean {
    return CORE_PLUGIN_IDS.includes(id);
  },

  open() {
    state.isOpen = true;
    state.searchQuery = "";
    this.refresh();
  },

  refresh() {
    const next = loadInstalledIds();
    if (!installedReadFailed) {
      state.installedIds = next;
      window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"));
    }
    hydrateWidgetPrefs();
    state.errorMessage = installedReadFailed ? "启用状态读取失败，暂不允许覆盖原数据。" : "";
  },

  close() {
    state.isOpen = false;
  },

  setKindFilter(kind: StoreItemKind) {
    state.kindFilter = kind;
    state.kindFilterRequest++;
  },

  setCategory(category: PluginCategory) {
    state.selectedCategory = category;
  },

  setSearchQuery(query: string) {
    state.searchQuery = query;
  },

  install(id: string): Promise<boolean> {
    if (HOME_WIDGET_PREF_MAP[id]) {
      return commitWidgetPref(id, true);
    }
    const item = PLUGIN_CATALOG.find(item => item.id === id);
    if (!item) {
      state.errorMessage = "该组件不可启用。";
      return Promise.resolve(false);
    }
    return commitInstalledIds(latest => [...latest.filter(entry => entry !== `disabled:${id}`), id]).then(ok => {
      if (ok && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tab-project:module-state-changed', { detail: { id } }));
      }
      return ok;
    });
  },

  uninstall(id: string): Promise<boolean> {
    if (HOME_WIDGET_PREF_MAP[id]) {
      return commitWidgetPref(id, false);
    }
    if (!PLUGIN_CATALOG.some(item => item.id === id)) {
      state.errorMessage = "该入口不由当前商店管理，未删除旧偏好。";
      return Promise.resolve(false);
    }
    return commitInstalledIds(latest => CORE_PLUGIN_IDS.includes(id)
      ? [...latest.filter(entry => entry !== id), `disabled:${id}`]
      : latest.filter(entry => entry !== id)).then(ok => {
      if (ok && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tab-project:module-state-changed', { detail: { id } }));
      }
      return ok;
    });
  },

  toggle(id: string): Promise<boolean> {
    const item = PLUGIN_CATALOG.find(item => item.id === id);
    if (!item) return Promise.resolve(false);
    return this.isInstalled(id) ? this.uninstall(id) : this.install(id);
  },

  installAll(): Promise<boolean> {
    // Bulk enable never silently opts into experimental components or flips home widgets.
    const moduleIds = PLUGIN_CATALOG
      .filter(p => !p.isDev && p.kind !== "widget" && !this.isCorePlugin(p.id))
      .map(p => p.id);
    return commitInstalledIds(latest => [...latest.filter(id => !CORE_PLUGIN_IDS.some(core => id === `disabled:${core}`)), ...moduleIds]);
  },

  uninstallAll(): Promise<boolean> {
    const managed = new Set(PLUGIN_CATALOG.filter(p => p.kind !== "widget").map(p => p.id));
    return commitInstalledIds(latest => [...latest.filter(id => !managed.has(id)), ...CORE_PLUGIN_IDS.map(id => `disabled:${id}`)]).then(ok => {
      if (ok && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tab-project:module-state-changed', { detail: { id: '*' } }));
      }
      return ok;
    });
  }
};
