import { reactive, readonly } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";

declare const chrome: any;

export type PluginCategory =
  | "all"
  | "installed"
  | "productivity"
  | "communication"
  | "system"
  | "entertainment"
  | "media";

export type StoreItemKind = "module" | "plugin";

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
    builtIn: true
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
    desc: "全网前沿 AI 科技头条、技术论文与开源爆点聚合情报站，内置沉浸式长文阅读器。",
    author: "tab-project Lab",
    tags: ["核心常驻", "AI资讯", "前沿技术"],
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
  kindFilter: "module" | "plugin";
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
  installedIds: loadInstalledIds(),
  isDevMode: loadDevMode(),
  errorMessage: installedReadFailed ? "启用状态读取失败，暂不允许覆盖；重新打开可重读。" : ""
});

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
    void readExtensionStorage([STORAGE_KEY]).then((res) => {
      if (Array.isArray(res?.[STORAGE_KEY])) applySyncedInstalledIds(res[STORAGE_KEY]);
    }).catch(() => {});
    chrome.storage?.onChanged?.addListener?.((changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area === "local" && changes[STORAGE_KEY]?.newValue) {
        applySyncedInstalledIds(changes[STORAGE_KEY].newValue);
      }
    });
  }
}

export const pluginMarketController = {
  get state() {
    return readonly(state);
  },

  isInstalled(id: string): boolean {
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
    state.errorMessage = installedReadFailed ? "启用状态读取失败，暂不允许覆盖原数据。" : "";
  },

  close() {
    state.isOpen = false;
  },

  setKindFilter(kind: "module" | "plugin") {
    state.kindFilter = kind;
  },

  setCategory(category: PluginCategory) {
    state.selectedCategory = category;
  },

  setSearchQuery(query: string) {
    state.searchQuery = query;
  },

  install(id: string): Promise<boolean> {
    const item = PLUGIN_CATALOG.find(item => item.id === id);
    if (!item) {
      state.errorMessage = "该组件不可启用。";
      return Promise.resolve(false);
    }
    return commitInstalledIds(latest => [...latest.filter(entry => entry !== `disabled:${id}`), id]);
  },

  uninstall(id: string): Promise<boolean> {
    if (!PLUGIN_CATALOG.some(item => item.id === id)) {
      state.errorMessage = "该入口不由当前商店管理，未删除旧偏好。";
      return Promise.resolve(false);
    }
    return commitInstalledIds(latest => CORE_PLUGIN_IDS.includes(id)
      ? [...latest.filter(entry => entry !== id), `disabled:${id}`]
      : latest.filter(entry => entry !== id));
  },

  toggle(id: string): Promise<boolean> {
    const item = PLUGIN_CATALOG.find(item => item.id === id);
    if (!item) return Promise.resolve(false);
    return this.isInstalled(id) ? this.uninstall(id) : this.install(id);
  },

  installAll(): Promise<boolean> {
    // Bulk enable never silently opts into experimental components.
    const moduleIds = PLUGIN_CATALOG.filter(p => !p.isDev && !this.isCorePlugin(p.id)).map(p => p.id);
    return commitInstalledIds(latest => [...latest.filter(id => !CORE_PLUGIN_IDS.some(core => id === `disabled:${core}`)), ...moduleIds]);
  },

  uninstallAll(): Promise<boolean> {
    const managed = new Set(PLUGIN_CATALOG.map(p => p.id));
    return commitInstalledIds(latest => [...latest.filter(id => !managed.has(id)), ...CORE_PLUGIN_IDS.map(id => `disabled:${id}`)]);
  }
};
