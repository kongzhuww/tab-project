/**
 * OptionsService — 现代化设置与多端同步纯数据服务 (Pure TypeScript, Zero DOM)
 * 职责：
 * 1. 核心首选项读写与跨窗口广播 (Storage Engine)；
 * 2. 自定义工具全局快捷键管理；
 * 3. 搜索排除书签文件夹管理与收集；
 * 5. Limbus 沉浸歌词样式参数模型与预设；
 * 6. 早期旧版伴侣进程（Git 检查旧接口）存根（现行本机 AI CLI 桥接位于 native-bridge.service.ts）；
 * 7. 多端私有云配置安全同步与白名单校验。
 */

import { sameSettingValue, cloneSettingValue, SettingsSaveUnconfirmedError } from "../settings/draft-values";
import { mergeShortcutDraft, mergeIgnoredFolderDraft } from "../settings/entry-preferences";
import { type NativeRequest } from "../core/native-protocol";
import { parseGitCheckReply, type GitCheckReply } from "../settings/git-native-reply";
import { extractSyncPayload, type SyncPayloadResult } from "./sync.service";
import type { HomeBottomModuleId } from "../launcher/home-prefs-state";
export { SYNC_WHITELIST_KEYS } from "./sync.service";

declare const chrome: any;

export interface GlobalSettingsConfig {
  experimentalHome?: boolean;
  displaySize: string;
  city: string;
  showWeather: boolean;
  showSites: boolean;
  showHomeNews: boolean;
  showHomePlayer: boolean;
  showQuickSearchWallpaper: boolean;
  sitesTransparency: number;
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
  singleNewTab: boolean;
  enableQuickSearch: boolean;
  autoOpenSideDrawerOnAiNav?: boolean;
  showHomeMusicVisualizer: boolean;
  dockPosition?: "bottom" | "left" | "right" | "top";
  customAvatarUrl?: string;
  bottomOrder?: HomeBottomModuleId[];
}

export type { ShortcutTool } from "./shortcut-catalog";

export interface IgnoredBookmarkFolder {
  id: string;
  title: string;
  path: string;
}

// Explicit allowlist: global UI must never read or overwrite module credentials.
export const GLOBAL_SETTINGS_KEYS: (keyof GlobalSettingsConfig)[] = [
  "experimentalHome", "displaySize", "city", "showWeather", "showSites", "showHomeNews", "showHomePlayer", "showQuickSearchWallpaper", "sitesTransparency", "weatherTransparency", "newsTransparency", "playerTransparency", "showBili", "showTodo",
  "showLeftNavigation", "showNavBall", "showBookmarkPanel", "showBookmarkFoldersTop",
  "showStartupAnimation", "startupAnimationStyle", "singleNewTab", "enableQuickSearch",
  "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer", "dockPosition", "bottomOrder"
];

export const SETTINGS_TOGGLE_KEYS: (keyof GlobalSettingsConfig)[] = [
  "experimentalHome", "showStartupAnimation", "showWeather", "showSites", "showHomeNews", "showHomePlayer", "showQuickSearchWallpaper", "showBili",
  "showTodo", "showLeftNavigation", "showNavBall", "showBookmarkPanel",
  "showBookmarkFoldersTop", "singleNewTab", "enableQuickSearch", "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer"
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
    if (typeof chrome === "undefined" || !chrome.storage?.local) throw new Error("设置存储不可用，未读取配置");
    const data = await chrome.storage.local.get([
      ...GLOBAL_SETTINGS_KEYS, SHORTCUT_STORAGE_KEY, CUSTOM_AVATAR_STORAGE_KEY,
      SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY
    ]);
    if (typeof localStorage !== "undefined") {
      if (data.showStartupAnimation !== undefined) {
        localStorage.setItem("showStartupAnimation", data.showStartupAnimation ? "1" : "0");
        localStorage.setItem("logicweaverEndfieldLoader", data.showStartupAnimation ? "1" : "0");
      }
      if (data.startupAnimationStyle) {
        localStorage.setItem("startupAnimationStyle", String(data.startupAnimationStyle));
        localStorage.setItem("logicweaverStartupStyle", String(data.startupAnimationStyle));
      }
    }
    return data;
  }

  /** Save only edited keys, rejecting stale drafts under a lock shared by new settings views. */
  public async saveSettings(data: Record<string, any>, expected: Record<string, unknown>): Promise<Record<string, any>> {
    if (typeof chrome === "undefined" || !chrome.storage?.local) throw new Error("设置存储不可用，未保存");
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
    const controller = new AbortController();
    const deadline = Date.now() + 10000;
    const timer = setTimeout(() => controller.abort(), 10000);
    let writeStarted = false;
    try {
      return await navigator.locks.request("logicweaver:global-settings", { signal: controller.signal }, async () => {
        const latest = await chrome.storage.local.get(keys);
        if (controller.signal.aborted || Date.now() >= deadline) {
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
          clearTimeout(timer);
          writeStarted = true;
          await chrome.storage.local.set(patch);
          const confirmed = await chrome.storage.local.get(keys);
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
        } catch {
          throw new SettingsSaveUnconfirmedError("设置已保存，但开屏缓存未确认；请重读核对，未自动重试");
        }
        try { window.parent?.postMessage?.({ type: "newtab-options-saved" }, "*"); } catch {}
        return cloneSettingValue(accepted);
      });
    } catch (error) {
      if (error instanceof SettingsSaveUnconfirmedError) throw error;
      if (writeStarted) throw new SettingsSaveUnconfirmedError();
      if (controller.signal.aborted) throw new Error("等待设置保存超时，未提交本次修改");
      throw error;
    } finally {
      clearTimeout(timer);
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

  /**
   * 早期旧版伴侣进程接口存根（Git 检查旧通道已停用，不再发起原生连接）。
   * 现行本机 AI CLI Native Host 请使用 `src/services/native-bridge.service.ts`。
   */
  public async callNativeHost(payload: NativeRequest): Promise<GitCheckReply> {
    if (payload.command !== "git-check-update" && payload.command !== "git-apply-update") {
      return { ok: false, error: "设置服务不允许此原生命令；未发送请求" };
    }
    const reply = { ok: false, error: "旧版伴侣进程更新通道已停用；扩展已升级为纯前端模式" };
    return payload.command === "git-check-update" ? parseGitCheckReply(reply) : reply;
  }

  /** Shared, lossless backup selection; transport limits are checked by the uploader. */
  public extractSyncPayload(allData: Record<string, unknown>): SyncPayloadResult {
    return extractSyncPayload(allData);
  }

}

export const optionsService = OptionsService.getInstance();
