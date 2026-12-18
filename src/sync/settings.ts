import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import type { WebDavConfig } from "../services/webdav.service";
export const WEBDAV_SETTINGS_KEYS = ["webdavUrl", "webdavUsername", "webdavPassword", "webdavFilename"] as const;
export type WebDavSettings = Record<typeof WEBDAV_SETTINGS_KEYS[number], string>;
export const WEBDAV_DEFAULTS: WebDavSettings = {
  webdavUrl: "https://dav.jianguoyun.com/dav/tab-project/",
  webdavUsername: "",
  webdavPassword: "",
  webdavFilename: "tab-project-settings.json",
};
export const LEGACY_WEBDAV_DEFAULTS = {
  webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/",
  webdavFilename: "logicweaver-settings.json",
} as const;

export async function loadWebDavSettings(): Promise<WebDavSettings> {
  const stored = hasExtensionLocalStorage()
    ? await readExtensionStorage([...WEBDAV_SETTINGS_KEYS])
    : Object.fromEntries(WEBDAV_SETTINGS_KEYS.map(key => [key, localStorage.getItem(key)]));
  // 兼容老版本未显式写入默认路径/文件名、仅保存了账号或密码的用户，继续沿用旧目录与旧文件名。
  const hasLegacyAccount = Boolean(
    (typeof stored.webdavUsername === "string" && stored.webdavUsername.trim()) ||
    (typeof stored.webdavPassword === "string" && stored.webdavPassword)
  );
  const defaultUrl = hasLegacyAccount ? LEGACY_WEBDAV_DEFAULTS.webdavUrl : WEBDAV_DEFAULTS.webdavUrl;
  const defaultFilename = hasLegacyAccount ? LEGACY_WEBDAV_DEFAULTS.webdavFilename : WEBDAV_DEFAULTS.webdavFilename;
  return {
    webdavUrl: typeof stored.webdavUrl === "string" ? stored.webdavUrl : defaultUrl,
    webdavUsername: typeof stored.webdavUsername === "string" ? stored.webdavUsername : WEBDAV_DEFAULTS.webdavUsername,
    webdavPassword: typeof stored.webdavPassword === "string" ? stored.webdavPassword : WEBDAV_DEFAULTS.webdavPassword,
    webdavFilename: typeof stored.webdavFilename === "string" ? stored.webdavFilename : defaultFilename,
  };
}
export async function saveWebDavSettings(draft: WebDavSettings, initial: WebDavSettings): Promise<void> {
  if (draft.webdavUrl.trim()) {
    const url = new URL(draft.webdavUrl.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("invalid-url");
  }
  if (/[\\/]/.test(draft.webdavFilename)) throw new Error("invalid-filename");
  const payload: Partial<WebDavSettings> = {};
  for (const key of WEBDAV_SETTINGS_KEYS) {
    if (draft[key] !== initial[key]) payload[key] = key === "webdavPassword" ? draft[key] : draft[key].trim();
  }
  if (!Object.keys(payload).length) return;
  if (payload.webdavUsername !== undefined || payload.webdavPassword !== undefined) {
    if (payload.webdavUrl === undefined && draft.webdavUrl.trim() === WEBDAV_DEFAULTS.webdavUrl) {
      payload.webdavUrl = WEBDAV_DEFAULTS.webdavUrl;
    }
    if (payload.webdavFilename === undefined && draft.webdavFilename.trim() === WEBDAV_DEFAULTS.webdavFilename) {
      payload.webdavFilename = WEBDAV_DEFAULTS.webdavFilename;
    }
  }
  if (hasExtensionLocalStorage()) await writeExtensionStorage(payload);
  else for (const [key, value] of Object.entries(payload)) localStorage.setItem(key, value);
}
export function toWebDavConfig(settings: WebDavSettings): WebDavConfig {
  const hasAccount = Boolean(settings.webdavUsername.trim() || settings.webdavPassword);
  return {
    url: settings.webdavUrl.trim() || (hasAccount ? LEGACY_WEBDAV_DEFAULTS.webdavUrl : WEBDAV_DEFAULTS.webdavUrl),
    username: settings.webdavUsername.trim(),
    password: settings.webdavPassword,
    filename: settings.webdavFilename.trim() || (hasAccount ? LEGACY_WEBDAV_DEFAULTS.webdavFilename : WEBDAV_DEFAULTS.webdavFilename)
  };
}

export const WEBDAV_PROFILES_KEY = "webdavProfilesV1";

export interface WebDavProfile extends WebDavSettings {
  id: string;
  name: string;
}

export interface WebDavProfilesState {
  activeId: string;
  profiles: WebDavProfile[];
}

function validateWebDavDraftFields(draft: WebDavSettings): void {
  if (draft.webdavUrl.trim()) {
    const url = new URL(draft.webdavUrl.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("invalid-url");
  }
  if (/[\\/]/.test(draft.webdavFilename)) throw new Error("invalid-filename");
}

function sanitizeWebDavProfile(raw: unknown, index: number): WebDavProfile | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" && r.id.trim() ? r.id.trim() : `webdav-${index + 1}`;
  const name = typeof r.name === "string" && r.name.trim() ? r.name.trim() : `WebDAV ${index + 1}`;
  return {
    id,
    name,
    webdavUrl: typeof r.webdavUrl === "string" ? r.webdavUrl : WEBDAV_DEFAULTS.webdavUrl,
    webdavUsername: typeof r.webdavUsername === "string" ? r.webdavUsername : "",
    webdavPassword: typeof r.webdavPassword === "string" ? r.webdavPassword : "",
    webdavFilename: typeof r.webdavFilename === "string" && r.webdavFilename.trim()
      ? r.webdavFilename
      : WEBDAV_DEFAULTS.webdavFilename,
  };
}

export function createNewWebDavProfile(existing: readonly WebDavProfile[]): WebDavProfile {
  const usedNames = new Set(existing.map((p) => p.name.trim()));
  let num = existing.length + 1;
  while (usedNames.has(`WebDAV ${num}`)) num++;
  const uid = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().slice(0, 8)
    : `${Date.now().toString(36)}-${num}`;
  return {
    id: `webdav-${uid}`,
    name: `WebDAV ${num}`,
    webdavUrl: "",
    webdavUsername: "",
    webdavPassword: "",
    webdavFilename: WEBDAV_DEFAULTS.webdavFilename,
  };
}

export function formatWebDavEndpointSummary(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "未填写服务器地址";
  try {
    const parsed = new URL(trimmed);
    const decodedPath = decodeURIComponent(parsed.pathname || "/");
    return `${parsed.host}${decodedPath}`;
  } catch {
    return trimmed;
  }
}

export async function loadWebDavProfiles(): Promise<WebDavProfilesState> {
  let rawProfiles: unknown;
  if (hasExtensionLocalStorage()) {
    const stored = await readExtensionStorage([WEBDAV_PROFILES_KEY]);
    rawProfiles = stored[WEBDAV_PROFILES_KEY];
  } else {
    try {
      const raw = localStorage.getItem(WEBDAV_PROFILES_KEY);
      rawProfiles = raw ? JSON.parse(raw) : undefined;
    } catch {
      rawProfiles = undefined;
    }
  }

  if (rawProfiles && typeof rawProfiles === "object" && !Array.isArray(rawProfiles)) {
    const obj = rawProfiles as Record<string, unknown>;
    const list = Array.isArray(obj.profiles)
      ? obj.profiles.map((item, idx) => sanitizeWebDavProfile(item, idx)).filter((p): p is WebDavProfile => Boolean(p))
      : [];
    if (list.length) {
      const activeId = typeof obj.activeId === "string" && list.some((p) => p.id === obj.activeId)
        ? obj.activeId
        : list[0].id;
      return { activeId, profiles: list };
    }
  }

  const migrated = await loadWebDavSettings();
  const defaultProfile: WebDavProfile = {
    id: "webdav-1",
    name: "WebDAV 1",
    ...migrated,
  };
  return { activeId: defaultProfile.id, profiles: [defaultProfile] };
}

export async function saveWebDavProfiles(state: WebDavProfilesState): Promise<WebDavProfilesState> {
  if (!state.profiles.length) throw new Error("empty-profiles");
  const seenIds = new Set<string>();
  const cleanProfiles: WebDavProfile[] = state.profiles.map((profile, idx) => {
    const normalized: WebDavProfile = {
      id: profile.id.trim() || `webdav-${idx + 1}`,
      name: profile.name.trim() || `WebDAV ${idx + 1}`,
      webdavUrl: profile.webdavUrl.trim(),
      webdavUsername: profile.webdavUsername.trim(),
      webdavPassword: profile.webdavPassword,
      webdavFilename: profile.webdavFilename.trim() || WEBDAV_DEFAULTS.webdavFilename,
    };
    validateWebDavDraftFields(normalized);
    if (seenIds.has(normalized.id)) normalized.id = `${normalized.id}-${idx + 1}`;
    seenIds.add(normalized.id);
    return normalized;
  });
  const active = cleanProfiles.find((p) => p.id === state.activeId) || cleanProfiles[0];
  const cleanState: WebDavProfilesState = { activeId: active.id, profiles: cleanProfiles };

  const payload: Record<string, unknown> = {
    [WEBDAV_PROFILES_KEY]: cleanState,
    webdavUrl: active.webdavUrl,
    webdavUsername: active.webdavUsername,
    webdavPassword: active.webdavPassword,
    webdavFilename: active.webdavFilename,
  };
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage(payload);
  } else {
    localStorage.setItem(WEBDAV_PROFILES_KEY, JSON.stringify(cleanState));
    for (const key of WEBDAV_SETTINGS_KEYS) localStorage.setItem(key, String(payload[key]));
  }
  return cleanState;
}
