import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  writeExtensionStorage,
  readLocalMirrorJson,
  writeLocalMirrorJson,
} from "../core/storage-repo";

export type WebPluginThemeName = import("../theme/system-theme").SystemTheme;

export interface WebPluginManifest {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly entry: string;
  readonly origin: string;
  readonly description?: string;
  readonly icon?: string;
  readonly defaultWidth: number;
  readonly defaultHeight: number;
}

export interface WebPluginKvStore {
  getItem(key: string): Promise<unknown>;
  setItem(key: string, value: unknown): Promise<void>;
  removeItem(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

const PLUGIN_ID_RE = /^[a-z][a-z0-9-]{1,47}$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype", "toString", "valueOf"]);
const MAX_KEY_LENGTH = 80;
const MAX_KEYS_PER_PLUGIN = 50;
const MAX_VALUE_BYTES = 64 * 1024;

function clampDimension(raw: unknown, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

/**
 * Parses and strictly validates an external `tab-project-plugin.json` descriptor.
 * Only remote hosted web apps (`https:`) are permitted so extension builds
 * never download or execute untrusted remote JavaScript in extension contexts.
 */
export function parseWebPluginManifest(
  raw: unknown,
  options: { allowLocalhost?: boolean } = {}
): WebPluginManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new TypeError("无效的插件清单对象");
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== undefined && obj.schemaVersion !== 1) {
    throw new TypeError("不支持的插件清单版本");
  }

  const id = typeof obj.id === "string" ? obj.id.trim() : "";
  if (!PLUGIN_ID_RE.test(id)) {
    throw new TypeError("插件 ID 仅允许小写字母、数字和连字符（2~48 字符）");
  }

  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  if (!name || name.length > 64) {
    throw new TypeError("插件名称不能为空且不超过 64 字符");
  }

  const version = typeof obj.version === "string" && obj.version.trim() ? obj.version.trim().slice(0, 32) : "0.1.0";
  const entryRaw = typeof obj.entry === "string" ? obj.entry.trim() : "";
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(entryRaw);
  } catch {
    throw new TypeError("插件入口 URL 无效");
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new TypeError("插件入口 URL 禁止包含认证凭据");
  }

  const isLocalhost =
    parsedUrl.protocol === "http:" &&
    (parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1");
  const protocolOk = parsedUrl.protocol === "https:" || (options.allowLocalhost === true && isLocalhost);
  if (!protocolOk) {
    throw new TypeError("外部网页插件仅支持 HTTPS 地址");
  }

  let icon: string | undefined;
  if (typeof obj.icon === "string" && obj.icon.trim()) {
    try {
      const iconUrl = new URL(obj.icon.trim(), parsedUrl.href);
      if (iconUrl.protocol === "https:" && !iconUrl.username && !iconUrl.password) {
        icon = iconUrl.href;
      }
    } catch {
      icon = undefined;
    }
  }

  return Object.freeze({
    schemaVersion: 1,
    id,
    name,
    version,
    entry: parsedUrl.href,
    origin: parsedUrl.origin,
    description: typeof obj.description === "string" ? obj.description.trim().slice(0, 240) : undefined,
    icon,
    defaultWidth: clampDimension(obj.defaultWidth, 880, 360, 1600),
    defaultHeight: clampDimension(obj.defaultHeight, 620, 280, 1200),
  });
}

function assertValidKvKey(key: unknown): string {
  if (typeof key !== "string") throw new TypeError("存储键必须为字符串");
  const trimmed = key.trim();
  if (!trimmed || trimmed.length > MAX_KEY_LENGTH || FORBIDDEN_KEYS.has(trimmed)) {
    throw new TypeError("非法的插件存储键");
  }
  return trimmed;
}

function measureJsonBytes(value: unknown): number {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError("插件存储值不支持序列化");
  return new TextEncoder().encode(serialized).byteLength;
}

export function getWebPluginStorageKey(pluginId: string): string {
  if (!PLUGIN_ID_RE.test(pluginId)) throw new TypeError("非法插件 ID");
  return `tab_project_web_plugin_kv:${pluginId}`;
}

/**
 * Isolated per-plugin key-value store backed by `chrome.storage.local` (or
 * `localStorage` fallback), completely isolated from host tokens and WebDAV keys.
 */
const pluginWriteQueues = new Map<string, Promise<unknown>>();

function serializePluginWrite<T>(bucketKey: string, task: () => Promise<T>): Promise<T> {
  const prev = pluginWriteQueues.get(bucketKey) || Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const tail = next.then(
    () => { if (pluginWriteQueues.get(bucketKey) === tail) pluginWriteQueues.delete(bucketKey); },
    () => { if (pluginWriteQueues.get(bucketKey) === tail) pluginWriteQueues.delete(bucketKey); }
  );
  pluginWriteQueues.set(bucketKey, tail);
  return next;
}

export function createExtensionWebPluginKv(pluginId: string): WebPluginKvStore {
  const bucketKey = getWebPluginStorageKey(pluginId);

  async function readBucket(): Promise<Record<string, unknown>> {
    if (hasExtensionLocalStorage()) {
      const items = await readExtensionStorage([bucketKey]);
      const raw = items[bucketKey];
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        return { ...(raw as Record<string, unknown>) };
      }
      return {};
    }
    const mirror = readLocalMirrorJson<Record<string, unknown>>(bucketKey);
    return mirror && typeof mirror === "object" && !Array.isArray(mirror) ? { ...mirror } : {};
  }

  async function writeBucket(next: Record<string, unknown>): Promise<void> {
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({ [bucketKey]: next });
    }
    writeLocalMirrorJson(bucketKey, next);
  }

  return {
    async getItem(key: string) {
      const safeKey = assertValidKvKey(key);
      const bucket = await readBucket();
      return Object.prototype.hasOwnProperty.call(bucket, safeKey) ? bucket[safeKey] : null;
    },
    async setItem(key: string, value: unknown) {
      const safeKey = assertValidKvKey(key);
      const bytes = measureJsonBytes(value);
      if (bytes > MAX_VALUE_BYTES) {
        throw new RangeError(`插件单项存储超过 ${MAX_VALUE_BYTES} 字节限制`);
      }
      const normalized = JSON.parse(JSON.stringify(value));
      await serializePluginWrite(bucketKey, async () => {
        const bucket = await readBucket();
        const exists = Object.prototype.hasOwnProperty.call(bucket, safeKey);
        if (!exists && Object.keys(bucket).length >= MAX_KEYS_PER_PLUGIN) {
          throw new RangeError(`插件存储键数量已达上限 (${MAX_KEYS_PER_PLUGIN})`);
        }
        bucket[safeKey] = normalized;
        await writeBucket(bucket);
      });
    },
    async removeItem(key: string) {
      const safeKey = assertValidKvKey(key);
      await serializePluginWrite(bucketKey, async () => {
        const bucket = await readBucket();
        if (!Object.prototype.hasOwnProperty.call(bucket, safeKey)) return;
        delete bucket[safeKey];
        await writeBucket(bucket);
      });
    },
    async keys() {
      const bucket = await readBucket();
      return Object.keys(bucket);
    },
  };
}

export interface WebPluginThemePayload {
  type: "tab-project:theme";
  theme: WebPluginThemeName;
  focusColor: string;
}

export function buildWebPluginThemeMessage(
  theme: WebPluginThemeName,
  focusColor: string
): WebPluginThemePayload {
  return {
    type: "tab-project:theme",
    theme,
    focusColor,
  };
}

export function createWebPluginBridge(options: {
  expectedOrigin: string;
  getSourceWindow: () => { postMessage(msg: unknown, targetOrigin: string): void } | null | undefined;
  kv: WebPluginKvStore;
  getThemeSnapshot: () => { theme: WebPluginThemeName; focusColor: string };
}) {
  function postToPlugin(payload: unknown): void {
    const win = options.getSourceWindow();
    if (!win) return;
    win.postMessage(payload, options.expectedOrigin);
  }

  function pushTheme(): void {
    const { theme, focusColor } = options.getThemeSnapshot();
    postToPlugin(buildWebPluginThemeMessage(theme, focusColor));
  }

  async function handleMessage(event: {
    origin: string;
    source: unknown;
    data: unknown;
  }): Promise<boolean> {
    const win = options.getSourceWindow();
    if (!win || event.source !== win || event.origin !== options.expectedOrigin) {
      return false;
    }
    if (!event.data || typeof event.data !== "object" || Array.isArray(event.data)) {
      return false;
    }

    const msg = event.data as Record<string, unknown>;
    const type = typeof msg.type === "string" ? msg.type : "";
    const requestId = typeof msg.requestId === "string" ? msg.requestId : undefined;

    if (type === "tab-project:ready") {
      pushTheme();
      return true;
    }

    if (type === "tab-project:storage-get") {
      try {
        const value = await options.kv.getItem(String(msg.key ?? ""));
        postToPlugin({ type: "tab-project:storage-result", requestId, ok: true, value });
      } catch (err) {
        postToPlugin({
          type: "tab-project:storage-result",
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : "读取失败",
        });
      }
      return true;
    }

    if (type === "tab-project:storage-set") {
      try {
        await options.kv.setItem(String(msg.key ?? ""), msg.value);
        postToPlugin({ type: "tab-project:storage-result", requestId, ok: true });
      } catch (err) {
        postToPlugin({
          type: "tab-project:storage-result",
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : "保存失败",
        });
      }
      return true;
    }

    if (type === "tab-project:storage-remove") {
      try {
        await options.kv.removeItem(String(msg.key ?? ""));
        postToPlugin({ type: "tab-project:storage-result", requestId, ok: true });
      } catch (err) {
        postToPlugin({
          type: "tab-project:storage-result",
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : "删除失败",
        });
      }
      return true;
    }

    if (type === "tab-project:storage-keys") {
      try {
        const keys = await options.kv.keys();
        postToPlugin({ type: "tab-project:storage-result", requestId, ok: true, value: keys });
      } catch (err) {
        postToPlugin({
          type: "tab-project:storage-result",
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : "列举键失败",
        });
      }
      return true;
    }

    return false;
  }

  return {
    pushTheme,
    handleMessage,
  };
}
