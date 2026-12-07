/**
 * Pure DataTransfer extraction, magic-byte image detection, and HTTPS URL guards for Stickers.
 */

export const MAX_STICKER_IMAGE_BYTES = 25 * 1024 * 1024;

export function extractStickerImageUrlFromTransfer(dataTransfer: DataTransfer): string | null {
  const html = dataTransfer.getData("text/html") || "";
  const rawText = (dataTransfer.getData("text/uri-list") || dataTransfer.getData("text/plain") || "").trim();
  const combined = html + "\n" + rawText;

  // 0. 动图超级优先级：只要拖拽内容中包含任意 .gif 资源，100% 优先提取原版 GIF 动图
  const gifMatch = combined.match(/(?:https?:)?\/\/[^\s"'()<>&;]+\.gif(?:@[^\s"'()<>&;]*)?/i);
  if (gifMatch) {
    let u = gifMatch[0];
    if (u.startsWith("//")) u = "https:" + u;
    return u.replace(/@[^/?#]+$/i, "");
  }

  // 1. 如果有 HTML 内容，利用 DOMParser 进行深度树状解析 (优先取原始 img，绝不取 avif 压缩源)
  if (html) {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const img = doc.querySelector("img[src], img[data-src]");
      if (img) {
        let src = img.getAttribute("src") || img.getAttribute("data-src") || "";
        if (src) {
          if (src.startsWith("//")) src = "https:" + src;
          if (src.includes("hdslb.com/bfs/")) return src.replace(/@[^/?#]+$/i, "");
          return src;
        }
      }
      const nonAvifSource = doc.querySelector("source:not([type*='avif'])[srcset]");
      if (nonAvifSource) {
        const srcset = nonAvifSource.getAttribute("srcset") || "";
        let firstSrc = srcset.split(",")[0].trim().split(" ")[0];
        if (firstSrc.startsWith("//")) firstSrc = "https:" + firstSrc;
        if (firstSrc.includes("hdslb.com/bfs/")) return firstSrc.replace(/@[^/?#]+$/i, "");
        return firstSrc;
      }
      const bgEl = doc.querySelector("[style*='background-image'], [style*='url']");
      if (bgEl) {
        const style = bgEl.getAttribute("style") || "";
        const match = style.match(/url\(["']?([^"')]+)["']?\)/i);
        if (match) {
          let u = match[1];
          if (u.startsWith("//")) u = "https:" + u;
          if (u.includes("hdslb.com/bfs/")) return u.replace(/@[^/?#]+$/i, "");
          return u;
        }
      }
    } catch (_) {}
  }

  // 2. 匹配 B 站专用静态 CDN 资源 (包含 hdslb.com/bfs/)
  const biliMatch = combined.match(/(?:https?:)?\/\/[a-zA-Z0-9.-]*hdslb\.com\/bfs\/[^\s"'()<>&;]+/i);
  if (biliMatch) {
    let u = biliMatch[0];
    if (u.startsWith("//")) u = "https:" + u;
    return u.replace(/@[^/?#]+$/i, "");
  }

  // 3. 匹配常见通用图片扩展名 URL (png, jpg, jpeg, gif, webp, bmp)
  const imgUrlMatch = combined.match(/(?:https?:)?\/\/[^\s"'()<>&;]+\.(?:png|jpe?g|gif|webp|bmp)(?:@[^\s"'()<>&;]*)?/i);
  if (imgUrlMatch) {
    let u = imgUrlMatch[0];
    if (u.startsWith("//")) u = "https:" + u;
    return u.replace(/@[^/?#]+$/i, "");
  }

  // 4. 纯文本本身就是有效 http(s) URL
  if (/^https?:\/\/[^\s]+$/i.test(rawText)) {
    return rawText.includes("hdslb.com/bfs/") ? rawText.replace(/@[^/?#]+$/i, "") : rawText;
  }

  // 5. 匹配 base64 内联图片
  const dataMatch = combined.match(/data:image\/[a-zA-Z0-9+.-]+;base64,[a-zA-Z0-9+/=]+/i);
  if (dataMatch) {
    return dataMatch[0];
  }

  return null;
}

export async function detectStickerImageType(blob: Blob): Promise<[string, string]> {
  if (blob.size <= 0 || blob.size > MAX_STICKER_IMAGE_BYTES) throw new Error("图片大小须在 25MB 以内");
  const bytes = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  let ascii = "";
  for (let i = 0; i < bytes.length; i++) {
    ascii += String.fromCharCode(bytes[i]);
  }
  if (bytes[0] === 0x89 && ascii.slice(1, 4) === "PNG") return ["png", "image/png"];
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ["jpg", "image/jpeg"];
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) return ["gif", "image/gif"];
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return ["webp", "image/webp"];
  if (ascii.startsWith("BM")) return ["bmp", "image/bmp"];
  throw new Error("文件不是受支持的 PNG/JPEG/GIF/WebP/BMP 图片");
}

export function assertPublicHttpsImageUrl(raw: string): string {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("只支持不带账号密码的 HTTPS 图片链接");
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error("不允许访问本机或内网地址");
  }
  return url.href;
}

export function extractDroppedImageUrl(transfer: DataTransfer): string {
  const uri = String(transfer.getData("text/uri-list") || "")
    .split(/\r?\n/)
    .find((line) => line && !line.startsWith("#"));
  if (uri) return uri;
  const html = transfer.getData("text/html");
  if (html) {
    const src = new DOMParser().parseFromString(html, "text/html").querySelector("img")?.src;
    if (src) return src;
  }
  const plain = String(transfer.getData("text/plain") || "").trim();
  return /^https:\/\//i.test(plain) || plain.startsWith("data:image/") ? plain : "";
}
