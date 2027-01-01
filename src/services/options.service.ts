/**
 * OptionsService — 现代化设置与多端同步纯数据服务 (Pure TypeScript, Zero DOM)
 * 职责：
 * 1. 核心首选项读写与跨窗口广播 (Storage Engine)；
 * 2. 自定义工具全局快捷键管理；
 * 3. 搜索排除书签文件夹管理与收集；
 * 5. Limbus 沉浸歌词样式参数模型与预设；
 * 6. 多端私有云配置安全同步与白名单校验。
 */

import { sameSettingValue, cloneSettingValue, SettingsSaveUnconfirmedError } from "../settings/draft-values";
import { mergeShortcutDraft, mergeIgnoredFolderDraft } from "../settings/entry-preferences";
import { extractSyncPayload, type SyncPayloadResult } from "./sync.service";
import type { HeroBottomMatrixSizes, HeroGridPlacementsMap, HomeBottomModuleId, HomeSkinId } from "../launcher/home-prefs-state";
import { normalizeFocusColor, WINDOW_FOCUS_STORAGE_KEY } from "../theme/focus-color";
import { deadlineSignal } from "../core/http-timeout";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
export { SYNC_WHITELIST_KEYS } from "./sync.service";

export interface GlobalSettingsConfig {
  homeSkin?: HomeSkinId;
  experimentalHome?: boolean;
  displaySize: string;
  city: string;
  showMotto?: boolean;
  showClock?: boolean;
  showSearch?: boolean;
  showWeather: boolean;
  showSites: boolean;
  showHomeGitHub?: boolean;
  allowSitesGithubOverlap?: boolean;
  showHomeNews: boolean;
  showHomePlayer: boolean;
  showHomeSiren: boolean;
  showQuickSearchWallpaper: boolean;
  sitesTransparency: number;
  githubTransparency: number;
  weatherTransparency: number;
  newsTransparency: number;
  playerTransparency: number;
  showBili: boolean;
  showTodo: boolean;
  showLeftNavigation: boolean;
  showNavBall: boolean;
  showBookmarkPanel: boolean;
  showBookmarkFoldersTop: boolean;
  showStartupAnimation: boolean;
  startupAnimationStyle: string;
  pageTransitionEnabled?: boolean;
  pageTransitionStyle?: string;
  singleNewTab: boolean;
  enableQuickSearch: boolean;
  autoOpenSideDrawerOnAiNav?: boolean;
  showHomeMusicVisualizer: boolean;
  dockPosition?: "bottom" | "left" | "right" | "top";
  dockAutoHide?: boolean;
  customAvatarUrl?: string;
  bottomOrder?: HomeBottomModuleId[];
  bottomMatrixSizes?: HeroBottomMatrixSizes;
  heroGridPlacements?: HeroGridPlacementsMap;
  sceneFrame?: import("../theme/frame").Frame;
  liquidGlass?: import("../theme/liquid-glass").Glass;
  windowFocusColor?: string;
}

export type { ShortcutTool } from "./shortcut-catalog";

export interface IgnoredBookmarkFolder {
  id: string;
  title: string;
  path: string;
}

// Explicit allowlist: global UI must never read or overwrite module credentials.
export const GLOBAL_SETTINGS_KEYS: (keyof GlobalSettingsConfig)[] = [
  "homeSkin", "experimentalHome", "displaySize", "city", "showMotto", "showClock", "showSearch", "showWeather", "showSites", "showHomeGitHub", "allowSitesGithubOverlap", "showHomeNews", "showHomePlayer", "showHomeSiren", "showQuickSearchWallpaper", "sitesTransparency", "githubTransparency", "weatherTransparency", "newsTransparency", "playerTransparency", "showBili", "showTodo",
  "showLeftNavigation", "showNavBall", "showBookmarkPanel", "showBookmarkFoldersTop",
  "showStartupAnimation", "startupAnimationStyle", "pageTransitionEnabled", "pageTransitionStyle", "singleNewTab", "enableQuickSearch",
  "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer", "dockPosition", "dockAutoHide", "bottomOrder", "bottomMatrixSizes", "heroGridPlacements", "liquidGlass", "sceneFrame", "windowFocusColor"
];

export const SETTINGS_TOGGLE_KEYS: (keyof GlobalSettingsConfig)[] = [
  "experimentalHome", "showStartupAnimation", "pageTransitionEnabled", "showMotto", "showClock", "showSearch", "showWeather", "showSites", "showHomeGitHub", "allowSitesGithubOverlap", "showHomeNews", "showHomePlayer", "showHomeSiren", "showQuickSearchWallpaper", "showBili",
  "showTodo", "showLeftNavigation", "showNavBall", "showBookmarkPanel",
  "showBookmarkFoldersTop", "singleNewTab", "enableQuickSearch", "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer", "dockAutoHide"
];

export const SHORTCUT_STORAGE_KEY = "customShortcuts";
export const CUSTOM_AVATAR_STORAGE_KEY = "customNewtabAvatar";
export const SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY = "searchIgnoredBookmarkFolders";

export { AVAILABLE_SHORTCUT_TOOLS } from "./shortcut-catalog";

export class OptionsService {
  private static instance: OptionsService;

  private constructor() {}

  public static getInstance(): OptionsService {
    if (!OptionsService.instance) {
      OptionsService.instance = new OptionsService();
    }
    return OptionsService.instance;
  }

  /** Global settings are explicitly scoped; community sources can contain Tokens. */
  public async loadGlobalSettings(): Promise<Record<string, any>> {
    if (!hasExtensionLocalStorage()) throw new Error("设置存储不可用，未读取配置");
    const data = await readExtensionStorage([
      ...GLOBAL_SETTINGS_KEYS, SHORTCUT_STORAGE_KEY, CUSTOM_AVATAR_STORAGE_KEY
    ]) as Record<string, any>;
    if (typeof localStorage !== "undefined") {
      if (data.showStartupAnimation !== undefined) {
        localStorage.setItem("showStartupAnimation", data.showStartupAnimation ? "1" : "0");
        localStorage.setItem("logicweaverEndfieldLoader", data.showStartupAnimation ? "1" : "0");
      }
      if (data.startupAnimationStyle) {
        localStorage.setItem("startupAnimationStyle", String(data.startupAnimationStyle));
        localStorage.setItem("logicweaverStartupStyle", String(data.startupAnimationStyle));
      }
      if (data[WINDOW_FOCUS_STORAGE_KEY]) {
        localStorage.setItem(WINDOW_FOCUS_STORAGE_KEY, normalizeFocusColor(data[WINDOW_FOCUS_STORAGE_KEY]));
      }
    }
    return data;
  }

  /** Save only edited keys, rejecting stale drafts under a lock shared by new settings views. */
  public async saveSettings(data: Record<string, any>, expected: Record<string, unknown>): Promise<Record<string, any>> {
    if (!hasExtensionLocalStorage()) throw new Error("设置存储不可用，未保存");
    const allowed = new Set<string>([
      ...GLOBAL_SETTINGS_KEYS, SHORTCUT_STORAGE_KEY, CUSTOM_AVATAR_STORAGE_KEY,
      SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY
    ]);
    const keys = Object.keys(data);
    if (keys.some(key => !allowed.has(key) || !Object.prototype.hasOwnProperty.call(expected, key))) {
      throw new Error("保存范围或草稿基线无效，未提交设置");
    }
    if (!keys.length) return {};
    if (typeof navigator === "undefined" || !navigator.locks?.request) {
      throw new Error("当前环境不支持跨标签保存保护，未提交设置");
    }
    const submitted = cloneSettingValue(data);
    const baseline = cloneSettingValue(expected);
    const deadlineAt = Date.now() + 10000;
    const lockDeadline = deadlineSignal(10000);
    let writeStarted = false;
    try {
      return await navigator.locks.request("logicweaver:global-settings", { signal: lockDeadline.signal }, async () => {
        const latest = await readExtensionStorage(keys) as Record<string, any>;
        if (lockDeadline.signal.aborted || Date.now() >= deadlineAt) {
          throw new Error("等待设置保存超时，未提交本次修改");
        }
        const accepted: Record<string, unknown> = {};
        for (const key of keys) {
          if (key === SHORTCUT_STORAGE_KEY) {
            accepted[key] = mergeShortcutDraft(baseline[key], submitted[key], latest[key]);
          } else if (key === SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY) {
            accepted[key] = mergeIgnoredFolderDraft(baseline[key], submitted[key], latest[key]);
          } else {
            if (!sameSettingValue(latest[key], baseline[key]) && !sameSettingValue(latest[key], submitted[key])) {
              throw new Error("其他页面已修改同一项设置，未覆盖；本页草稿保留。可重读设置后重新编辑。");
            }
            accepted[key] = submitted[key];
          }
        }
        const patch: Record<string, unknown> = {};
        for (const key of keys) {
          if (!sameSettingValue(latest[key], accepted[key])) patch[key] = accepted[key];
        }
        if (Object.keys(patch).length) {
          // Once issued, do not timeout/release the lock while storage might still commit.
          lockDeadline.clearTimer();
          writeStarted = true;
          await writeExtensionStorage(patch);
          const confirmed = await readExtensionStorage(keys) as Record<string, any>;
          if (keys.some(key => !sameSettingValue(confirmed[key], accepted[key]))) {
            throw new Error("设置保存结果未确认，请重读核对；未自动重试");
          }
        }
        // Update only edited fast-start fields, still under the same cooperating-writer lock.
        try {
          if (Object.prototype.hasOwnProperty.call(submitted, "showStartupAnimation")) {
            localStorage.setItem("showStartupAnimation", submitted.showStartupAnimation ? "1" : "0");
            localStorage.setItem("logicweaverEndfieldLoader", submitted.showStartupAnimation ? "1" : "0");
          }
          if (Object.prototype.hasOwnProperty.call(submitted, "startupAnimationStyle")) {
            localStorage.setItem("startupAnimationStyle", submitted.startupAnimationStyle || "endfield");
          }
          if (Object.prototype.hasOwnProperty.call(submitted, WINDOW_FOCUS_STORAGE_KEY)) {
            localStorage.setItem(WINDOW_FOCUS_STORAGE_KEY, normalizeFocusColor(submitted[WINDOW_FOCUS_STORAGE_KEY]));
          }
        } catch {
          throw new SettingsSaveUnconfirmedError("设置已保存，但开屏缓存未确认；请重读核对，未自动重试");
        }
        try { window.parent?.postMessage?.({ type: "newtab-options-saved" }, "*"); } catch {}
        return cloneSettingValue(accepted);
      });
    } catch (error) {
      if (error instanceof SettingsSaveUnconfirmedError) throw error;
      if (writeStarted) throw new SettingsSaveUnconfirmedError();
      if (lockDeadline.signal.aborted) throw new Error("等待设置保存超时，未提交本次修改");
      throw error;
    } finally {
      lockDeadline.dispose();
    }
  }

  /**
   * 收集书签树中的全部文件夹路径
   */
  public collectBookmarkFolders(node: any, path = "", out: IgnoredBookmarkFolder[] = []): IgnoredBookmarkFolder[] {
    if (!node) return out;
    const isRoot = !node.parentId || node.id === "0";
    let title = node.title || "";
    if (!title) {
      if (node.id === "1") title = "书签栏";
      else if (node.id === "2") title = "其他书签";
      else if (node.id === "mobile" || node.id === "3") title = "移动设备书签";
    }
    const nextPath = isRoot ? path : (path ? `${path} / ${title}` : title);
    if (!node.url && !isRoot) {
      out.push({
        id: String(node.id),
        title: title || "未命名文件夹",
        path: nextPath || title || "书签文件夹"
      });
    }
    for (const child of node.children || []) {
      if (!child.url) this.collectBookmarkFolders(child, nextPath, out);
    }
    return out;
  }

  /** Shared, lossless backup selection; transport limits are checked by the uploader. */
  public extractSyncPayload(allData: Record<string, unknown>): SyncPayloadResult {
    return extractSyncPayload(allData);
  }

}

export const optionsService = OptionsService.getInstance();
