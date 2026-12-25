const validId = /^[a-p]{32}$/;
const productName = /^tab-project(?:\s|$)/i;

export function clientError(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
}

export function parseConfiguredIds(text = "") {
  const ids = text.split(/\s+/).filter(Boolean);
  if (ids.some(id => !validId.test(id))) {
    throw clientError("BAD_EXTENSION_ID", "extension-id.txt must contain Chromium extension IDs separated by whitespace.");
  }
  return [...new Set(ids)];
}

export async function resolveReadOnlyPage(page, { extensionId, configuredIds = [] } = {}) {
  if (extensionId !== undefined && (typeof extensionId !== "string" || !validId.test(extensionId))) {
    throw clientError("BAD_EXTENSION_ID", "extensionId must be a 32-character Chromium extension ID.");
  }
  let ids = extensionId ? [extensionId] : [];
  let source = extensionId ? "explicit" : "installed";
  if (!extensionId) {
    try {
      // 只在自己的任务页读取扩展元数据，不枚举用户标签、配置文件或凭据。
      await page.goto("chrome://extensions/");
      ids = await page.evaluate(async () => {
        if (typeof chrome?.developerPrivate?.getExtensionsInfo !== "function") return [];
        const extensions = await new Promise((resolve, reject) => {
          chrome.developerPrivate.getExtensionsInfo({ includeDisabled: false, includeTerminated: true }, items => {
            if (chrome.runtime.lastError) reject(new Error("Extension metadata unavailable"));
            else resolve(items);
          });
        });
        return extensions.filter(item => item.state === "ENABLED" && /^tab-project(?:\s|$)/i.test(item.name || ""))
          .map(item => item.id);
      });
    } catch {
      ids = [];
    }
    ids = [...new Set(ids.filter(id => validId.test(id)))];
    if (!ids.length) {
      ids = configuredIds;
      source = "configured-fallback";
    }
  }
  if (ids.length > 8) throw clientError("AMBIGUOUS_EXTENSION", "Too many TabProject installations; pass an explicit extensionId.");
  const matches = [];
  let blocked = false;
  for (const id of ids) {
    try {
      await page.goto(`chrome-extension://${id}/readonly.html`);
      const identity = await page.evaluate(() => {
        const api = window.TabProjectReadOnly;
        const manifest = chrome.runtime.getManifest();
        const capabilities = api?.capabilities();
        return {
          id: chrome.runtime.id,
          name: manifest.name,
          version: manifest.version,
          valid: api?.apiVersion === 1 && capabilities?.apiVersion === 1 && capabilities.readOnly === true &&
            typeof capabilities.methods === "object" && capabilities.methods !== null
        };
      });
      if (identity.id === id && productName.test(identity.name || "") && identity.valid) {
        matches.push({ id, version: identity.version, source });
      }
    } catch (error) {
      if (/blocks CDP access|extension targets|allow-ego-node-cdp/i.test(String(error?.message || error))) blocked = true;
    }
  }
  if (!matches.length) {
    if (blocked) throw clientError("EXTENSION_ACCESS_BLOCKED", "ego blocked extension access. Ask the user to review the browser extension-debugging setting; do not change it automatically.");
    throw clientError("EXTENSION_NOT_FOUND", "No enabled TabProject with read-only API v1 was found. Load/reload the RC extension, or set extension-id.txt / pass extensionId if automatic discovery is unavailable.");
  }
  if (matches.length > 1) {
    throw clientError("AMBIGUOUS_EXTENSION", "Multiple TabProject installations are available; choose one explicitly with extensionId.", { candidates: matches });
  }
  const selected = matches[0];
  // 多候选探测可能停在另一页，确保只在已验证的扩展内执行。
  if (ids.at(-1) !== selected.id) await page.goto(`chrome-extension://${selected.id}/readonly.html`);
  return selected;
}
