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
