/**
 * Sticker clipboard, remote image fetching, and download transfer helpers.
 */
import { fetchWithTimeout } from "../core/http-timeout";
import { sendRuntimeMessage } from "../core/runtime-protocol";

declare const chrome: any;

export async function convertBlobToPngAndCopy(blob: Blob, isCurrent: () => boolean): Promise<boolean> {
  if (!isCurrent()) return false;
  let pngBlob = blob;
  if (pngBlob.type !== "image/png") {
    const bitmap = await createImageBitmap(pngBlob);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
      pngBlob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("图片转换失败"))), "image/png")
      );
    } finally {
      bitmap.close();
    }
  }
  if (!isCurrent()) return false;
  await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
  return isCurrent();
}

export async function fetchStickerRemoteBlob(
  sourceUrl: string,
  options: { signal?: AbortSignal; cache?: RequestCache; httpStatusError?: boolean } = {}
): Promise<Blob> {
  const response = await fetchWithTimeout(sourceUrl, {
    credentials: "omit",
    cache: options.cache,
    redirect: "error",
    signal: options.signal,
    timeoutMs: 15000
  });
  if (!response.ok) {
    throw new Error(options.httpStatusError ? `图片请求失败（HTTP ${response.status}）` : "图片读取失败");
  }
  return response.blob();
}

function readBlobAsDataUrl(blob: Blob, errorMessage: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error(errorMessage));
    reader.readAsDataURL(blob);
  });
}

export async function saveStickerToDiskSafeViaRuntime(param: {
  file?: File;
  blob?: Blob;
  url?: string;
  dataUrl?: string;
}): Promise<{ ok: boolean; error?: string }> {
  let finalDataUrl = param.dataUrl;

  if (!finalDataUrl && param.file) {
    finalDataUrl = await readBlobAsDataUrl(param.file, "读取图片文件失败");
  } else if (!finalDataUrl && param.blob) {
    finalDataUrl = await readBlobAsDataUrl(param.blob, "读取图片数据失败");
  }

  if (typeof chrome !== "undefined" && chrome?.runtime?.sendMessage) {
    try {
      const res = await sendRuntimeMessage(
        {
          type: "saveToFavorites",
          url: param.url,
          dataUrl: finalDataUrl
        },
        { throwOnError: true }
      );
      return { ok: Boolean(res?.ok), error: res?.error };
    } catch (err: any) {
      console.warn("[saveImageToDiskSafe] 写入异常:", err);
      return { ok: false, error: err?.message };
    }
  }

  return { ok: false, error: "环境不支持" };
}
