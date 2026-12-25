export function publicFeedHost(host: string) {
  return host.includes(".") && !/[:\[\]]/.test(host) && !/^[0-9.]+$/.test(host) && !/(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(host);
}
/** 不改写含 query/hash 的身份链接；无法安全展示时明确省略，而非伪造直达地址。 */
export function safeResourceUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port || url.search || url.hash || !publicFeedHost(url.hostname)) return;
    return url.href;
  } catch { return; }
}
/** 对资料链接保留 origin + pathname，剥离 query/hash 并显式标记 queryOmitted；RSS 仍走严格的 safeResourceUrl。 */
export function formatResourceUrl(value: unknown): { url: string; queryOmitted: boolean } | undefined {
  if (typeof value !== "string" || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port || !publicFeedHost(url.hostname)) return;
    if (!url.search && !url.hash) return { url: url.href, queryOmitted: false };
    return { url: `${url.origin}${url.pathname}`, queryOmitted: true };
  } catch { return; }
}
