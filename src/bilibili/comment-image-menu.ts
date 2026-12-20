import { reactive } from "vue";
import { fetchWithTimeout } from "../core/http-timeout";
import { sendRuntimeMessage } from "../core/runtime-protocol";
import { detectStickerImageType } from "../stickers/image-transfer";
import { images } from "../sdk/images";
import { notifications } from "../sdk/notifications";

export interface CommentStickerFolderOption {
  id: string;
  name: string;
  depth: number;
}

export const biliCommentImageMenuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  url: string;
  name: string;
  folders: CommentStickerFolderOption[];
  loadingFolders: boolean;
  savingFolderId: string | null;
  copying: boolean;
}>({
  visible: false,
  x: 0,
  y: 0,
  url: "",
  name: "",
  folders: [{ id: "默认", name: "默认", depth: 0 }],
  loadingFolders: false,
  savingFolderId: null,
  copying: false,
});

let loadSequence = 0;

function normalizeBiliCommentImageUrl(rawUrl: string): { cleaned: string; fallback: string } {
  let base = String(rawUrl || "").trim();
  if (base.startsWith("//")) base = `https:${base}`;
  base = base.replace(/^http:\/\/([^/]*(?:hdslb\.com|bilibili\.com)\/)/i, "https://$1");

  let cleaned = base;
  const gifMatch = cleaned.match(/(https?:\/\/[^?#]+?\.gif)(?:@[^?#]*)?(?:\?[^#]*)?$/i);
  if (gifMatch) {
    cleaned = gifMatch[1];
  } else if (cleaned.includes("hdslb.com/bfs/")) {
    cleaned = cleaned.replace(/@[^/?#]+$/i, "");
    const embeddedExtMatch = cleaned.match(/^(https?:\/\/.+?\.(?:png|jpe?g|gif))\.avif$/i);
    if (embeddedExtMatch) cleaned = embeddedExtMatch[1];
  }
  return { cleaned, fallback: base };
}

async function fetchImageBlobLocally(rawUrl: string): Promise<Blob> {
  const { cleaned, fallback } = normalizeBiliCommentImageUrl(rawUrl);
  const candidates = cleaned === fallback ? [cleaned] : [cleaned, fallback];
  let lastError: unknown = null;
  for (const candidate of candidates) {
    try {
      const resp = await fetchWithTimeout(candidate, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        timeoutMs: 15000,
      });
      if (!resp.ok) throw new Error(`图片读取失败（HTTP ${resp.status}）`);
      const blob = await resp.blob();
      if (!blob || blob.size === 0) throw new Error("图片内容为空");
      if (blob.size > 12 * 1024 * 1024) throw new Error("图片超过 12 MiB 限制");
      return blob;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError || "图片读取失败"));
}

async function convertAvifBlobToPng(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画布不可用");
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error("AVIF 转 PNG 失败");
    return pngBlob;
  } finally {
    bitmap.close();
  }
}

export function openBiliCommentImageMenu(
  event: MouseEvent,
  target: { url?: string; name?: string }
): void {
  const url = String(target?.url || "").trim();
  if (!url) return;
  event.preventDefault();
  event.stopPropagation();

  biliCommentImageMenuState.url = url;
  biliCommentImageMenuState.name = String(target?.name || "").trim();
  biliCommentImageMenuState.x = event.clientX;
  biliCommentImageMenuState.y = event.clientY;
  biliCommentImageMenuState.savingFolderId = null;
  biliCommentImageMenuState.copying = false;
  biliCommentImageMenuState.loadingFolders = true;
  biliCommentImageMenuState.visible = true;

  const seq = ++loadSequence;
  void import("../background/context-sticker")
    .then(({ listContextStickerFolders }) => listContextStickerFolders())
    .then((list) => {
      if (seq !== loadSequence) return;
      biliCommentImageMenuState.folders = list.length > 0
        ? list
        : [{ id: "默认", name: "默认", depth: 0 }];
    })
    .catch(() => {
      if (seq !== loadSequence) return;
      biliCommentImageMenuState.folders = [{ id: "默认", name: "默认", depth: 0 }];
    })
    .finally(() => {
      if (seq === loadSequence) {
        biliCommentImageMenuState.loadingFolders = false;
      }
    });
}

export function closeBiliCommentImageMenu(): void {
  biliCommentImageMenuState.visible = false;
  biliCommentImageMenuState.savingFolderId = null;
  biliCommentImageMenuState.copying = false;
}

export async function saveBiliCommentImageToFolder(folderId: string): Promise<void> {
  if (!biliCommentImageMenuState.url || biliCommentImageMenuState.savingFolderId) return;
  const targetUrl = biliCommentImageMenuState.url;
  const targetName = biliCommentImageMenuState.name || undefined;
  biliCommentImageMenuState.savingFolderId = folderId;
  try {
    let folderName: string | undefined;
    try {
      let blob = await fetchImageBlobLocally(targetUrl);
      const header = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
      const ascii = String.fromCharCode(...header);
      let ext: string;
      let mime: string;
      if (ascii.includes("ftypavif") || ascii.includes("ftypavis") || blob.type === "image/avif") {
        blob = await convertAvifBlobToPng(blob);
        ext = "png";
        mime = "image/png";
      } else {
        [ext, mime] = await detectStickerImageType(blob);
        if (blob.type !== mime) {
          blob = new Blob([blob], { type: mime });
        }
      }
      const { saveContextSticker } = await import("../background/context-sticker");
      const saved = await saveContextSticker(blob, ext, { folder: folderId, name: targetName });
      folderName = saved.folderName;
    } catch (localErr) {
      // 若页面直连遇到跨域限制，再尝试通过后台 Service Worker 拉取保存
      const bgRes = await sendRuntimeMessage({
        type: "stickers:save-url-to-folder",
        url: targetUrl,
        folder: folderId,
        name: targetName,
      });
      if (bgRes?.ok) {
        folderName = bgRes.folderName;
      } else {
        throw new Error(bgRes?.error || (localErr instanceof Error ? localErr.message : String(localErr || "图片保存失败")));
      }
    }

    notifications.show({
      appName: "表情包",
      title: "已保存到文件夹",
      message: `图片已保存到「${folderName || folderId || "默认"}」`,
      level: "success",
      duration: 2600,
      history: false,
    });
    closeBiliCommentImageMenu();
  } catch (err: any) {
    const message = err instanceof Error ? err.message : typeof err?.message === "string" ? err.message : String(err || "图片保存失败");
    notifications.show({
      appName: "表情包",
      title: "保存图片失败",
      message,
      level: "error",
      duration: 3600,
      history: false,
    });
  } finally {
    biliCommentImageMenuState.savingFolderId = null;
  }
}

async function blobToPngBlob(srcBlob: Blob): Promise<Blob> {
  if (srcBlob.type === "image/png") return srcBlob;
  const bitmap = await createImageBitmap(srcBlob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画布不可用");
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error("PNG 转换失败");
    return pngBlob;
  } finally {
    bitmap.close();
  }
}

export async function copyBiliCommentImage(): Promise<void> {
  if (!biliCommentImageMenuState.url || biliCommentImageMenuState.copying) return;
  const targetUrl = biliCommentImageMenuState.url;
  biliCommentImageMenuState.copying = true;
  try {
    let rawBlob: Blob;
    try {
      rawBlob = await fetchImageBlobLocally(targetUrl);
    } catch (localErr) {
      const res = await sendRuntimeMessage({ type: "stickers:fetch-image-data-url", url: targetUrl });
      if (!res?.ok || !res.dataUrl) {
        throw new Error(res?.error || (localErr instanceof Error ? localErr.message : "图片读取失败"));
      }
      rawBlob = await (await fetch(res.dataUrl)).blob();
    }
    const pngBlob = await blobToPngBlob(rawBlob);
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    notifications.show({
      appName: "哔哩哔哩",
      title: "已复制图片",
      message: "评论图片已复制到剪贴板",
      level: "success",
      duration: 2200,
      history: false,
    });
    closeBiliCommentImageMenu();
  } catch (err: any) {
    const message = err instanceof Error ? err.message : typeof err?.message === "string" ? err.message : String(err || "剪贴板写入失败");
    notifications.show({
      appName: "哔哩哔哩",
      title: "复制图片失败",
      message,
      level: "error",
      duration: 3200,
      history: false,
    });
  } finally {
    biliCommentImageMenuState.copying = false;
  }
}

export function previewBiliCommentImage(): void {
  if (!biliCommentImageMenuState.url) return;
  const { url, name } = biliCommentImageMenuState;
  closeBiliCommentImageMenu();
  images.open({ source: url, title: name || "评论图片" });
}
