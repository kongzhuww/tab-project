declare const chrome: any;

// Session rules survive worker suspension, but never change normal website logins.
// Serialize allocation so concurrent WebDAV requests cannot overwrite each other's rule.
let ruleQueue: Promise<void> = Promise.resolve();
const FIRST_RULE_ID = 41000;
const LAST_RULE_ID = 41015; // Cap to 16 origin/directory prefix urlFilter rules (zero regex quota)

/**
 * Derive a DNR `urlFilter` scoped to the WebDAV directory prefix (`|https://host/dir/`).
 * All files, query variants, and wallpaper blobs under the same WebDAV folder reuse ONE rule,
 * preventing unbounded DNR rule accumulation and zeroing out Chrome's regex rule quota usage.
 */
export function buildWebDavUrlFilter(target: string): string {
  const url = new URL(target);
  const path = url.pathname || "/";
  const lastSlash = path.lastIndexOf("/");
  const dirPath = lastSlash >= 0 ? path.slice(0, lastSlash + 1) : "/";
  // Strip characters with special wildcard meaning in DNR urlFilter if present in unusual paths
  const safeDir = dirPath.replace(/[*^|]/g, "");
  return `|${url.origin}${safeDir.startsWith("/") ? safeDir : `/${safeDir}`}`;
}

export function ensureWebDavAuthRule(target: string): Promise<void> {
  const operation = ruleQueue.then(async () => {
    const url = new URL(target);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("WebDAV 地址无效");
    }
    url.hash = "";
    const api = typeof chrome !== "undefined" ? chrome.declarativeNetRequest : undefined;
    const extensionId = typeof chrome !== "undefined" ? chrome.runtime?.id : undefined;
    if (!api?.getSessionRules || !api?.updateSessionRules || !extensionId) {
      throw new Error("WebDAV 登录弹窗保护不可用，请在扩展中操作；未发送请求");
    }
    const urlFilter = buildWebDavUrlFilter(url.href);
    const rules = await api.getSessionRules();
    const managed = rules.filter((rule: any) => rule.id >= FIRST_RULE_ID && rule.id <= LAST_RULE_ID);
    const matching = managed.find((rule: any) =>
      rule.condition?.urlFilter === urlFilter &&
      JSON.stringify(rule.condition?.initiatorDomains) === JSON.stringify([extensionId]) &&
      JSON.stringify(rule.condition?.resourceTypes) === JSON.stringify(["xmlhttprequest"]) &&
      rule.action?.type === "modifyHeaders" &&
      rule.action?.responseHeaders?.some((header: any) =>
        header.header.toLowerCase() === "www-authenticate" && header.operation === "remove"));
    if (matching) return;

    // Also prune any legacy per-URL regexFilter rules left over from earlier versions in 41000-41999.
    const legacyIds = rules
      .filter((rule: any) => rule.id >= FIRST_RULE_ID && rule.id <= 41999 && Boolean(rule.condition?.regexFilter))
      .map((rule: any) => rule.id);

    const used = new Set(managed.filter((r: any) => !legacyIds.includes(r.id)).map((rule: any) => rule.id));
    let id = FIRST_RULE_ID;
    while (used.has(id) && id <= LAST_RULE_ID) id++;

    const removeRuleIds = [...legacyIds];
    if (id > LAST_RULE_ID) {
      // Ring-evict the oldest managed rule when switching across >16 distinct WebDAV directories
      id = FIRST_RULE_ID;
      removeRuleIds.push(id);
    }

    await api.updateSessionRules({
      ...(removeRuleIds.length ? { removeRuleIds } : {}),
      addRules: [{
        id,
        priority: 1,
        action: {
          type: "modifyHeaders",
          responseHeaders: [{ header: "WWW-Authenticate", operation: "remove" }]
        },
        condition: { urlFilter, initiatorDomains: [extensionId], resourceTypes: ["xmlhttprequest"] }
      }]
    });
  });
  ruleQueue = operation.catch(() => {});
  return operation;
}

export async function webDavFetch(target: string, init: RequestInit): Promise<Response> {
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    throw new Error("WebDAV 地址无效");
  }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("WebDAV 地址无效");
  }
  if (typeof chrome !== "undefined" && chrome.permissions?.contains) {
    const granted = await chrome.permissions
      .contains({ origins: [`${url.protocol}//${url.hostname}/*`] })
      .catch(() => false);
    if (!granted) {
      throw new Error(`缺少 WebDAV 站点（${url.origin}）访问授权，请在“同步设置”中点击测试连接或保存以授权`);
    }
  }
  await ensureWebDavAuthRule(target);
  // Redirects must not escape the protected URL or forward credentials elsewhere.
  return fetch(target, { ...init, credentials: "omit", redirect: "error" });
}
