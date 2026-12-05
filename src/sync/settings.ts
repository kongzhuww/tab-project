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
