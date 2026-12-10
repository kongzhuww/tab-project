/**
 * 在任何带副作用的业务模块（如 fullscreen-card-state）执行前，第一时间捕获一次性 embed token。
 */
export function readEmbedTokenFromLocation(): string {
  try {
    if (typeof location === "undefined") return "";
    return (
      new URLSearchParams(location.hash.slice(1)).get("embed") ||
      new URLSearchParams(location.search).get("embed") ||
      ""
    );
  } catch {
    return "";
  }
}

export const INITIAL_EMBED_TOKEN = readEmbedTokenFromLocation();
