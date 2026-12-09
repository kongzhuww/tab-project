/**
 * tab-project 新标签页 - 后台 Service Worker
 *
 * 统一调度：
 * - DeclarativeNetRequest 动态网络规则（B站防盗链、AI HOT 图片代理与网页预览头处理）
 * - 图片搜索、媒体抓取与跨域防盗链代理
 * - 新标签页路由、浏览器默认空白页接管与覆盖式侧栏按需注入
 * - Todoist 后台同步、AI 定时任务与数字员工调度
 * - 本机 AI CLI 桥接代理（`native-bridge:send` -> `native-host/tab-project-native-host.mjs`）
 */

import { initBilibiliNetRules } from "./dnr";
import {
  initNotificationListeners,
  flashBadge
} from "./notifications";
import {
  routeNewTab,
  bookmarkCurrentTab,
  cleanupOrReplaceBrowserDefaultNewTabs,
  initTabWatcher,
  openOrFocusNewTab
} from "./tab-manager";
import { acquireImageSlot, fetchImageBytes, MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, validateImagePixels } from "./media-fetch";
import { initTodoistBackgroundSync, syncTodoistInBackground } from "./todoist-sync";
import { initWebDavBackgroundSync, triggerWebDavBackgroundSync } from "./webdav-sync-worker";
import { initWebSideDrawer, toggleWebSideDrawer } from "./web-side-drawer";
import { initAiScheduler } from "./ai-scheduler";
import { initEmployeeWorker } from "./employee-worker";
import { listContextStickerFolders, saveContextSticker } from "./context-sticker";
import { LIBRARY_CHANGE_KEY } from "../stickers/library-index";
import { createRuntimeMessageRouter } from "../core/runtime-protocol";
import { NATIVE_HOST_NAME } from "../native-bridge/installer";

export function isTrustedExtensionSender(sender: any): boolean {
  if (!sender || typeof chrome === "undefined" || !chrome.runtime?.id) return false;
  if (sender.id !== chrome.runtime.id) return false;
  const extPrefix = chrome.runtime.getURL?.("") || "";
  if (!extPrefix) return false;
  return typeof sender.url === "string" && sender.url.startsWith(extPrefix);
}

declare const chrome: any;

// 1. 初始化各领域核心微模块与监听器
initBilibiliNetRules();
initNotificationListeners();
initTodoistBackgroundSync();
initWebDavBackgroundSync();
initAiScheduler();
initEmployeeWorker();
// Retire persisted alarms from the removed mail/social feeds. Never clear other modules.
for (const name of ["gmail-inbox-poll", "x-account-poll"]) {
  chrome.alarms.clear(name).catch(() => console.warn("[Migration] Could not clear retired feed alarm"));
}
initTabWatcher();
initWebSideDrawer();

// Extension documents receive runtime messages, not tabs.sendMessage (content scripts).
function toggleSidePanelForTab(tab: { id?: number; url?: string; pendingUrl?: string; windowId?: number }): void {
  const failed = () => {
    void flashBadge("ERR", "#ef4444");
    console.warn("[SidePanel] Could not toggle the requested panel.");
  };
  const url = tab.pendingUrl || tab.url || "";
  const isHome = ["newtab.html", "newtab-bootstrap.html", "newtab-search.html"].some(
    path => url.split(/[?#]/, 1)[0] === chrome.runtime.getURL(path)
  ) || url === "edge://newtab/" || url === "chrome://newtab/";
  if (isHome) {
    // Never fall back to a viewport-resizing native panel on the home page.
    if (!Number.isInteger(tab.id)) { failed(); return; }
    chrome.runtime.sendMessage({ type: "TOGGLE_SIDE_DRAWER", targetTabId: tab.id })
      .then((reply: any) => { if (!reply?.ok) failed(); })
      .catch(failed);
    return;
  }
  if (/^https?:\/\//i.test(url) && Number.isInteger(tab.id)) {
    void toggleWebSideDrawer(tab.id!).catch(() => {
      failed();
      void chrome.notifications.create({
        type: "basic", iconUrl: "assets/icon-128.png", title: "无法打开侧栏",
        message: "浏览器禁止在此页面注入侧栏，或尚未授予网站访问权限。请在普通网页上重试。"
      }).catch(() => {});
    });
  } else {
    failed();
    void chrome.notifications.create({
      type: "basic", iconUrl: "assets/icon-128.png", title: "此页面不支持覆盖式侧栏",
      message: "浏览器内置页、其他扩展页面和受保护页面无法注入。请切换到普通网页或新标签页。"
    }).catch(() => {});
  }
}

function handleSidePanelRequest(tab?: { id?: number; url?: string; pendingUrl?: string; windowId?: number }): void {
  if (tab && (tab.url || tab.pendingUrl)) {
    toggleSidePanelForTab(tab);
    return;
  }
  chrome.tabs.query({ active: true, lastFocusedWindow: true })
    .then(([activeTab]: any[]) => { if (activeTab) toggleSidePanelForTab(activeTab); })
    .catch(() => console.warn("[SidePanel] Could not find the active tab."));
}

if (typeof chrome !== "undefined" && chrome.commands?.onCommand) {
  chrome.commands.onCommand.addListener((command: string, tab?: any) => {
    if (command === "focus-newtab") void openOrFocusNewTab();
    if (command === "open-side-panel" || command === "_execute_side_panel") {
      handleSidePanelRequest(tab);
    }
  });
}
chrome.action?.onClicked?.addListener(handleSidePanelRequest);
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return btoa(binary);
}

function cleanBiliImageUrl(rawUrl: string): string {
  let u = rawUrl.trim();
  if (u.startsWith("//")) u = "https:" + u;
  // 升级 B 站图片旧 http 链接到 https，避免 redirect: "error" 拒绝 301 跳转
  u = u.replace(/^http:\/\/([^/]*(?:hdslb\.com|bilibili\.com)\/)/i, "https://$1");

  // 1. 如果路径中包含 .gif，不管后面跟了什么 @...avif 还是 @...webp，强力还原为原始动图 .gif
  const gifMatch = u.match(/(https?:\/\/[^?#]+?\.gif)(?:@[^?#]*)?(?:\?[^#]*)?$/i);
  if (gifMatch) {
    return gifMatch[1];
  }

  // 2. 如果包含 hdslb.com/bfs/
  if (u.includes("hdslb.com/bfs/")) {
    // 移除尾部 @... 裁剪/转码参数 (包括 @...webp, @...avif 等)
    u = u.replace(/@[^/?#]+$/i, "");
    // 如果剥离后还是以 .avif 结尾，尝试还原前面的真实扩展名 (.png/.jpg/.gif)
    const embeddedExtMatch = u.match(/^(https?:\/\/.+?\.(?:png|jpe?g|gif))\.avif$/i);
    if (embeddedExtMatch) {
      return embeddedExtMatch[1];
    }
  }

  return u;
}

function detectImageFormatByMagic(bytes: Uint8Array): { ext: string; isAvif: boolean } {
  // GIF: GIF87a 或 GIF89a
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
    return { ext: "gif", isAvif: false };
  }
  // PNG: \x89PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: "png", isAvif: false };
  }
  // JPEG: \xff\xd8\xff
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", isAvif: false };
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", isAvif: false };
  }
  // AVIF: ....ftypavif / ftypavis
  const headerStr = String.fromCharCode.apply(null, Array.from(bytes.slice(0, 16)));
  if (headerStr.includes("ftypavif") || headerStr.includes("ftypavis")) {
    return { ext: "avif", isAvif: true };
  }
  throw new Error("不支持的图片格式");
}

async function convertAvifToPngDataUrl(buffer: ArrayBuffer): Promise<string> {
  const bitmap = await createImageBitmap(new Blob([buffer], { type: "image/avif" }));
  try {
    if (bitmap.width * bitmap.height > MAX_IMAGE_PIXELS || bitmap.width > 16384 || bitmap.height > 16384)
      throw new Error("图片尺寸过大");
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("图片转换不可用");
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await canvas.convertToBlob({ type: "image/png" });
    if (pngBlob.size > MAX_IMAGE_BYTES) throw new Error("转换后的图片超过 12 MiB 限制");
    return `data:image/png;base64,${bufferToBase64(await pngBlob.arrayBuffer())}`;
  } finally { bitmap.close(); }
}

async function saveImageToFavoritesFolder(param: { url?: string; dataUrl?: string }): Promise<{ ok: boolean; fileName?: string; error?: string }> {
  let release: (() => void) | undefined;
  try {
    release = acquireImageSlot();
    let buffer: ArrayBuffer;
    if (param.dataUrl) {
      if (param.dataUrl.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 128 ||
          !/^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(param.dataUrl)) throw new Error("图片格式无效或超过 12 MiB 限制");
      const raw = atob(param.dataUrl.slice(param.dataUrl.indexOf(",") + 1));
      if (raw.length > MAX_IMAGE_BYTES) throw new Error("图片超过 12 MiB 限制");
      buffer = Uint8Array.from(raw, char => char.charCodeAt(0)).buffer;
    } else if (param.url) {
      buffer = await fetchImageBytes(cleanBiliImageUrl(param.url));
    } else throw new Error("图片地址为空");
    const magic = detectImageFormatByMagic(new Uint8Array(buffer));
    const mime = magic.ext === "jpg" ? "image/jpeg" : "image/" + magic.ext;
    await validateImagePixels(buffer, mime);
    const dataUrl = magic.isAvif ? await convertAvifToPngDataUrl(buffer) : `data:${mime};base64,${bufferToBase64(buffer)}`;
    const ext = magic.isAvif ? "png" : magic.ext;
    const fileName = `${new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14)}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
    await chrome.downloads.download({ url: dataUrl, filename: `新标签页/收藏夹/${fileName}`, saveAs: false, conflictAction: "uniquify" });
    flashBadge("DL", "#10b981");
    return { ok: true, fileName };
  } catch (error) {
    flashBadge("ERR", "#ef4444");
    return { ok: false, error: error instanceof Error ? error.message : "图片下载未创建" };
  } finally { release?.(); }
}

const CONTEXT_MENU_STICKER_ROOT_ID = "lw-save-image-to-stickers";
const CONTEXT_MENU_STICKER_FOLDER_PREFIX = "lw-save-image-to-folder:";
let contextMenuRebuildQueue: Promise<void> = Promise.resolve();

function initContextMenu(): void {
  if (!chrome.contextMenus) return;
  contextMenuRebuildQueue = contextMenuRebuildQueue
    .then(async () => {
      const folders = await listContextStickerFolders();
      await new Promise<void>((resolve) => {
        try {
          chrome.contextMenus.removeAll(() => {
            try {
              chrome.contextMenus.create({
                id: CONTEXT_MENU_STICKER_ROOT_ID,
                title: "保存到文件夹",
                contexts: ["image"]
              });
              if (folders.length > 1) {
                for (const folder of folders.slice(0, 30)) {
                  const indent = folder.depth > 0 ? `${"　".repeat(Math.min(folder.depth, 4))}↳ ` : "";
                  chrome.contextMenus.create({
                    id: `${CONTEXT_MENU_STICKER_FOLDER_PREFIX}${encodeURIComponent(folder.id)}`,
                    parentId: CONTEXT_MENU_STICKER_ROOT_ID,
                    title: `${indent}📁 ${folder.name}`,
                    contexts: ["image"]
                  });
                }
              }
            } catch {}
            resolve();
          });
        } catch {
          resolve();
        }
      });
    })
    .catch(() => {});
}

async function fetchValidatedImageBlob(rawUrl: string): Promise<{ blob: Blob; ext: string; mime: string; dataUrl?: string }> {
  const url = String(rawUrl || "").trim();
  let buffer: ArrayBuffer;
  if (url.startsWith("data:")) {
    if (
      url.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 128 ||
      !/^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(url)
    ) {
      throw new Error("不支持的图片格式");
    }
    const raw = atob(url.slice(url.indexOf(",") + 1));
    if (raw.length > MAX_IMAGE_BYTES) throw new Error("图片超过 12 MiB");
    buffer = Uint8Array.from(raw, (char) => char.charCodeAt(0)).buffer;
  } else {
    const cleaned = cleanBiliImageUrl(url);
    try {
      buffer = await fetchImageBytes(cleaned);
    } catch (primaryErr) {
      const normalizedRaw = url.startsWith("//")
        ? `https:${url}`
        : url.replace(/^http:\/\/([^/]*(?:hdslb\.com|bilibili\.com)\/)/i, "https://$1");
      if (normalizedRaw && normalizedRaw !== cleaned) {
        buffer = await fetchImageBytes(normalizedRaw);
      } else {
        throw primaryErr;
      }
    }
  }
  const format = detectImageFormatByMagic(new Uint8Array(buffer));
  const mime = format.ext === "jpg" ? "image/jpeg" : `image/${format.ext}`;
  await validateImagePixels(buffer, mime);
  if (format.isAvif) {
    const pngDataUrl = await convertAvifToPngDataUrl(buffer);
    const blob = await (await fetch(pngDataUrl)).blob();
    return { blob, ext: "png", mime: "image/png", dataUrl: pngDataUrl };
  }
  return { blob: new Blob([buffer], { type: mime }), ext: format.ext, mime };
}

async function saveImageUrlToStickerFolder(
  rawUrl: string,
  options?: { folder?: string; name?: string }
): Promise<{ ok: boolean; folderName?: string; error?: string }> {
  let release: (() => void) | undefined;
  try {
    release = acquireImageSlot();
    const { blob, ext } = await fetchValidatedImageBlob(rawUrl);
    const saved = await saveContextSticker(blob, ext, options);
    void flashBadge("✓", "#10b981");
    return { ok: true, folderName: saved.folderName };
  } catch (error: any) {
    void flashBadge("ERR", "#ef4444");
    const message = error instanceof Error ? error.message : typeof error?.message === "string" ? error.message : String(error || "图片保存失败");
    return { ok: false, error: message || "图片保存失败" };
  } finally {
    release?.();
  }
}

chrome.contextMenus?.onClicked?.addListener?.(async (info: any) => {
  const menuId = String(info.menuItemId || "");
  let targetFolder: string | undefined;
  if (menuId === CONTEXT_MENU_STICKER_ROOT_ID) {
    targetFolder = undefined;
  } else if (menuId.startsWith(CONTEXT_MENU_STICKER_FOLDER_PREFIX)) {
    try {
      targetFolder = decodeURIComponent(menuId.slice(CONTEXT_MENU_STICKER_FOLDER_PREFIX.length));
    } catch {
      targetFolder = undefined;
    }
  } else {
    return;
  }
  const res = await saveImageUrlToStickerFolder(String(info.srcUrl || ""), { folder: targetFolder });
  if (res.ok) {
    void chrome.notifications?.create({
      type: "basic",
      iconUrl: "assets/icon-128.png",
      title: "已保存到文件夹",
      message: `图片已保存到「${res.folderName || "默认"}」`
    });
  } else {
    void chrome.notifications?.create({
      type: "basic",
      iconUrl: "assets/icon-128.png",
      title: "图片保存失败",
      message: res.error || "图片保存失败"
    });
  }
});

chrome.storage?.onChanged?.addListener?.((changes: Record<string, unknown>, area: string) => {
  if (area === "local" && LIBRARY_CHANGE_KEY in changes) {
    initContextMenu();
  }
});

const OFFSCREEN_AUDIO_PATH = "offscreen-audio.html";
const OFFSCREEN_CLOSE_GRACE_MS = 1800;
let creatingOffscreenAudio: Promise<void> | null = null;
const activeAudioClients = new Set<any>();
let audioStopGraceTimer: ReturnType<typeof setTimeout> | null = null;

function cancelAudioStopGraceTimer(): void {
  if (audioStopGraceTimer !== null) {
    clearTimeout(audioStopGraceTimer);
    audioStopGraceTimer = null;
  }
}

async function stopAndCloseOffscreenAudio(): Promise<void> {
  if (!(await hasOffscreenAudioDocument())) return;
  try {
    await Promise.all([
      new Promise<void>((resolve) => {
        chrome.runtime.sendMessage({ type: "offscreen-audio:command", target: "music", action: "pause" }, () => resolve());
      }),
      new Promise<void>((resolve) => {
        chrome.runtime.sendMessage({ type: "offscreen-audio:command", target: "bili", action: "pause" }, () => resolve());
      }),
    ]);
  } catch {}
  try {
    if (typeof chrome.offscreen?.closeDocument === "function") {
      await chrome.offscreen.closeDocument();
    }
  } catch {}
}

chrome.runtime.onConnect?.addListener?.((port: any) => {
  if (port?.name !== "offscreen-audio-keepalive") return;
  cancelAudioStopGraceTimer();
  activeAudioClients.add(port);
  port.onDisconnect?.addListener?.(() => {
    activeAudioClients.delete(port);
    if (activeAudioClients.size > 0) return;
    cancelAudioStopGraceTimer();
    audioStopGraceTimer = setTimeout(() => {
      audioStopGraceTimer = null;
      if (activeAudioClients.size === 0) {
        void stopAndCloseOffscreenAudio();
      }
    }, OFFSCREEN_CLOSE_GRACE_MS);
  });
});

async function hasOffscreenAudioDocument(): Promise<boolean> {
  if (typeof chrome.runtime?.getContexts === "function") {
    const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_AUDIO_PATH);
    const contexts = await chrome.runtime.getContexts({
      contextTypes: ["OFFSCREEN_DOCUMENT"],
      documentUrls: [offscreenUrl],
    });
    return contexts.length > 0;
  }
  return false;
}

async function ensureOffscreenAudioDocument(): Promise<void> {
  if (await hasOffscreenAudioDocument()) return;
  if (creatingOffscreenAudio) {
    await creatingOffscreenAudio;
    return;
  }
  creatingOffscreenAudio = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_AUDIO_PATH,
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Keep music and Bilibili radio playing seamlessly across page refreshes",
    })
    .finally(() => {
      creatingOffscreenAudio = null;
    });
  await creatingOffscreenAudio;
}

// 2. 统一全局消息分发路由（表驱动协议分发）
const handleCleanupDefaultTabs = async () => {
  await cleanupOrReplaceBrowserDefaultNewTabs();
  return { ok: true };
};

chrome.runtime.onMessage.addListener(
  createRuntimeMessageRouter({
    // 0. Offscreen 后台音频桥接（跨刷新不断声）
    "audio-bg:get-state": async () => {
      try {
        if (!(await hasOffscreenAudioDocument())) {
          return { ok: true, music: null, bili: null };
        }
        return await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: "offscreen-audio:get-state" }, (reply: any) => {
            if (chrome.runtime?.lastError || !reply?.ok) {
              resolve({ ok: true, music: null, bili: null });
              return;
            }
            resolve(reply);
          });
        });
      } catch {
        return { ok: true, music: null, bili: null };
      }
    },

    "audio-bg:command": async (message) => {
      try {
        await ensureOffscreenAudioDocument();
        return await new Promise((resolve) => {
          chrome.runtime.sendMessage(
            {
              type: "offscreen-audio:command",
              target: message.target,
              action: message.action,
              payload: message.payload,
            },
            (reply: any) => {
              if (chrome.runtime?.lastError) {
                resolve({ ok: false });
                return;
              }
              resolve(reply || { ok: true });
            }
          );
        });
      } catch {
        return { ok: false };
      }
    },

    // A. 新标签页路由（主界面 / 极速搜索）
    routeNewTab: (_message, sender, sendResponse) => {
      routeNewTab(sendResponse, sender.tab?.id);
      return true;
    },

    // C. 保存图片直入「新标签页/收藏夹」
    saveToFavorites: (message) => saveImageToFavoritesFolder(message),

    // C2. 表情包文件夹列表与从扩展页面（如 B 站评论区）保存/读取图片
    "stickers:list-folders": async () => {
      try {
        const folders = await listContextStickerFolders();
        return { ok: true, folders };
      } catch (err: any) {
        return { ok: false, folders: [], error: err?.message || "读取文件夹列表失败" };
      }
    },

    "stickers:save-url-to-folder": async (message) => {
      const url = typeof message?.url === "string" ? message.url : "";
      const folder = typeof message?.folder === "string" ? message.folder : undefined;
      const name = typeof message?.name === "string" ? message.name : undefined;
      return saveImageUrlToStickerFolder(url, { folder, name });
    },

    "stickers:fetch-image-data-url": async (message) => {
      let release: (() => void) | undefined;
      try {
        release = acquireImageSlot();
        const url = typeof message?.url === "string" ? message.url : "";
        const { blob, mime, dataUrl } = await fetchValidatedImageBlob(url);
        const finalDataUrl = dataUrl || `data:${mime};base64,${bufferToBase64(await blob.arrayBuffer())}`;
        return { ok: true, dataUrl: finalDataUrl, mime };
      } catch (err: any) {
        return { ok: false, error: err?.message || "图片读取失败" };
      } finally {
        release?.();
      }
    },

    // E. 快捷将当前页面收藏为书签
    bookmarkCurrentPage: async (message) => {
      try {
        let targetTab = message?.tab;
        const targetPage = message?.targetPage || "";
        if (!targetTab || !targetTab.url) {
          try {
            const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
            if (tabs && tabs.length && tabs[0]?.url) targetTab = tabs[0];
          } catch {}
        }
        if (!targetTab || !targetTab.url) {
          try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tabs && tabs.length && tabs[0]?.url) targetTab = tabs[0];
          } catch {}
        }
        return await bookmarkCurrentTab(targetTab, targetPage);
      } catch (err: any) {
        return { ok: false, error: err?.message || "保存失败" };
      }
    },

    // J. 清理重启扩展时残留的浏览器默认空白标签页（历史兼容命名 cleanupNativeTabs）
    cleanupNativeTabs: handleCleanupDefaultTabs,
    cleanupBrowserDefaultTabs: handleCleanupDefaultTabs,

    // L. 本机 Native Messaging 代理
    "native-bridge:send": (message, _sender, sendResponse) => {
      const hostName = typeof message?.hostName === "string" ? message.hostName.trim() : "";
      const payload = message?.payload;
      if (!hostName || hostName !== NATIVE_HOST_NAME) {
        sendResponse({ ok: false, error: "不允许的 Native Messaging Host" });
        return false;
      }
      if (!payload || typeof payload !== "object") {
        sendResponse({ ok: false, error: "无效的 Native Messaging 请求" });
        return false;
      }
      if (typeof chrome.runtime?.sendNativeMessage !== "function") {
        sendResponse({ ok: false, error: "UNSUPPORTED_CONTEXT" });
        return false;
      }
      return chrome.runtime
        .sendNativeMessage(hostName, payload)
        .then((response: unknown) => ({ ok: true, response }))
        .catch((error: unknown) => ({
          ok: false,
          error: error instanceof Error ? error.message : String(error || "Native Messaging 调用失败"),
        }));
    },
  },
  { validateSender: isTrustedExtensionSender }
  )
);

// 3. 安装与启动生命周期初始化

chrome.runtime.onInstalled?.addListener?.(() => {
  initContextMenu();
  void initBilibiliNetRules();
  setTimeout(cleanupOrReplaceBrowserDefaultNewTabs, 200);
  setTimeout(cleanupOrReplaceBrowserDefaultNewTabs, 1000);
  setTimeout(() => void syncTodoistInBackground(), 3000);
  setTimeout(() => void triggerWebDavBackgroundSync("startup"), 5000);
});

chrome.runtime.onStartup?.addListener?.(() => {
  initContextMenu();
  void initBilibiliNetRules();
  setTimeout(cleanupOrReplaceBrowserDefaultNewTabs, 200);
  setTimeout(cleanupOrReplaceBrowserDefaultNewTabs, 1000);
  setTimeout(() => void syncTodoistInBackground(), 3000);
  setTimeout(() => void triggerWebDavBackgroundSync("startup"), 5000);
});
