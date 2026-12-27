import { InputError, integer } from './readonly-common';

// Parse a public video identity without loading the account, page or network.
export function parseBiliVideoTarget(target: string): { bvid: string; part?: number } {
  if (/^BV[0-9A-Za-z]{10}$/.test(target)) return { bvid: target };
  let url: URL;
  try { url = new URL(target); } catch { throw new InputError("target 必须是 BV 号或完整 B站视频链接"); }
  const match = url.pathname.match(/^\/video\/(BV[0-9A-Za-z]{10})\/?$/);
  if (!["https:", "http:"].includes(url.protocol) || !["bilibili.com", "www.bilibili.com", "m.bilibili.com"].includes(url.hostname) || url.username || url.password || url.port || !match) {
    throw new InputError("仅支持 bilibili.com 的完整视频链接；不会请求任意 URL");
  }
  const partValue = url.searchParams.get("p");
  return { bvid: match[1], ...(partValue !== null ? { part: integer(Number(partValue), 1, 1000, "p") } : {}) };
}
