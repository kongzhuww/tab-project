declare const chrome: any;

export const OPTIONAL_ALL_HTTP_ORIGINS = ["https://*/*", "http://*/*"] as const;

/**
 * Convert an HTTP(S) URL to a Chrome MV3 host match pattern (`scheme://host/*`).
 * Ports are stripped because Chrome's permissions API rejects ports in match patterns.
 */
export function originPatternForUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (!parsed.hostname) return null;
    return `${parsed.protocol}//${parsed.hostname}/*`;
  } catch {
    return null;
  }
}

export async function hasOriginPermission(rawUrl: string): Promise<boolean> {
  const pattern = originPatternForUrl(rawUrl);
  if (!pattern) return false;
  if (typeof chrome === "undefined" || !chrome?.permissions?.contains) return true;
  try {
    return Boolean(await chrome.permissions.contains({ origins: [pattern] }));
  } catch {
    return false;
  }
}

export async function requestOriginPermission(rawUrl: string): Promise<boolean> {
  const pattern = originPatternForUrl(rawUrl);
  if (!pattern) return false;
  if (typeof chrome === "undefined" || !chrome?.permissions?.request) return true;
  try {
    return Boolean(await chrome.permissions.request({ origins: [pattern] }));
  } catch {
    return false;
  }
}

export async function ensureOriginPermission(
  rawUrl: string,
  options: { request?: boolean; label?: string } = {}
): Promise<boolean> {
  const pattern = originPatternForUrl(rawUrl);
  if (!pattern) {
    throw new Error(`${options.label || "目标地址"}格式无效，仅支持 http:// 或 https:// 站点`);
  }
  if (await hasOriginPermission(rawUrl)) return true;
  if (!options.request) return false;
  return requestOriginPermission(rawUrl);
}

export async function requestBroadHttpOriginPermissions(): Promise<boolean> {
  if (typeof chrome === "undefined" || !chrome?.permissions?.request) return true;
  try {
    if (chrome.permissions.contains) {
      const granted = await chrome.permissions.contains({ origins: [...OPTIONAL_ALL_HTTP_ORIGINS] });
      if (granted) return true;
    }
    return Boolean(await chrome.permissions.request({ origins: [...OPTIONAL_ALL_HTTP_ORIGINS] }));
  } catch {
    return false;
  }
}
