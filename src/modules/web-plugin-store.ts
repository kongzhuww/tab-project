import { reactive, readonly } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, removeExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { registerWindowActions, windowManagerController } from "../core/window-manager.store";
import { getWebPluginStorageKey, parseWebPluginManifest, type WebPluginManifest } from "./web-plugin-bridge";
import { resolveWebPluginFromInput } from "./web-plugin-resolver";

export interface InstalledWebPlugin {
  manifest: WebPluginManifest;
  sourceInput: string;
  repoSlug?: string;
  enabled: boolean;
  addedAt: number;
}

const WEB_PLUGINS_STORAGE_KEY = "tab_project_installed_web_plugins_v1";

function parseStoredWebPlugins(rawList: unknown): InstalledWebPlugin[] {
  if (!Array.isArray(rawList)) return [];
  const out: InstalledWebPlugin[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    try {
      const manifest = parseWebPluginManifest(rec.manifest, { allowLocalhost: true });
      out.push({
        manifest,
        sourceInput: typeof rec.sourceInput === "string" ? rec.sourceInput : manifest.entry,
        repoSlug: typeof rec.repoSlug === "string" ? rec.repoSlug : undefined,
        enabled: rec.enabled !== false,
        addedAt: Number(rec.addedAt) || Date.now(),
      });
    } catch {
      // Ignore corrupted entries individually
    }
  }
  return out;
}

function loadStoredWebPlugins(): InstalledWebPlugin[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(WEB_PLUGINS_STORAGE_KEY);
    if (!raw) return [];
    return parseStoredWebPlugins(JSON.parse(raw));
  } catch {
    return [];
  }
}

function saveStoredWebPlugins(list: InstalledWebPlugin[]): boolean {
  try {
    if (typeof localStorage === "undefined") return false;
    const serialized = JSON.stringify(list);
    localStorage.setItem(WEB_PLUGINS_STORAGE_KEY, serialized);
    if (hasExtensionLocalStorage()) {
      void writeExtensionStorage({ [WEB_PLUGINS_STORAGE_KEY]: list }).catch(() => {});
    }
    return localStorage.getItem(WEB_PLUGINS_STORAGE_KEY) === serialized;
  } catch {
    return false;
  }
}

export function getWebPluginWindowId(pluginId: string): string {
  return `web-plugin-${pluginId}`;
}

const openMap = reactive<Record<string, boolean>>({});
const mountedMap = reactive<Record<string, boolean>>({});

export const webPluginState = reactive<{
  plugins: InstalledWebPlugin[];
  openMap: Record<string, boolean>;
  mountedMap: Record<string, boolean>;
  resolving: boolean;
  error: string;
}>({
  plugins: loadStoredWebPlugins(),
  openMap,
  mountedMap,
  resolving: false,
  error: "",
});

function syncWindowRegistrations(): void {
  for (const item of webPluginState.plugins) {
    const id = item.manifest.id;
    const winId = getWebPluginWindowId(id);
    registerWindowActions(winId, {
      open: () => {
        mountedMap[id] = true;
        openMap[id] = true;
      },
      close: () => {
        openMap[id] = false;
      },
      minimize: () => {
        openMap[id] = false;
      },
      isOpen: () => Boolean(openMap[id]),
    });
  }
}

syncWindowRegistrations();

function notifyDockUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"));
  }
}

async function hydrateWebPluginsFromExtensionStorage(): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  try {
    const stored = await readExtensionStorage(WEB_PLUGINS_STORAGE_KEY);
    const raw = stored[WEB_PLUGINS_STORAGE_KEY];
    if (Array.isArray(raw)) {
      const parsed = parseStoredWebPlugins(raw);
      if (JSON.stringify(parsed) !== JSON.stringify(webPluginState.plugins)) {
        webPluginState.plugins = parsed;
        if (typeof localStorage !== "undefined") {
          try { localStorage.setItem(WEB_PLUGINS_STORAGE_KEY, JSON.stringify(parsed)); } catch {}
        }
        syncWindowRegistrations();
        notifyDockUpdated();
      }
    } else if (raw === undefined && webPluginState.plugins.length > 0) {
      await writeExtensionStorage({ [WEB_PLUGINS_STORAGE_KEY]: webPluginState.plugins });
    }
  } catch {}
}

if (hasExtensionLocalStorage()) {
  void hydrateWebPluginsFromExtensionStorage();
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === WEB_PLUGINS_STORAGE_KEY || e.key === null) {
      webPluginState.plugins = loadStoredWebPlugins();
      syncWindowRegistrations();
      notifyDockUpdated();
    }
  });
  window.addEventListener("logicweaver:sync-restored", (e) => {
    const detail = (e as CustomEvent<Record<string, unknown> | undefined>)?.detail;
    if (!detail || Object.hasOwn(detail, WEB_PLUGINS_STORAGE_KEY)) {
      webPluginState.plugins = loadStoredWebPlugins();
      syncWindowRegistrations();
      notifyDockUpdated();
    }
  });
}

export function listEnabledWebPluginDockTools() {
  return webPluginState.plugins
    .filter((item) => item.enabled)
    .map((item) => ({
      id: getWebPluginWindowId(item.manifest.id),
      title: item.manifest.name,
      icon: item.manifest.icon,
      emoji: "🧩",
    }));
}

export const webPluginController = {
  state: readonly(webPluginState),

  async installFromInput(rawInput: string, customName?: string): Promise<InstalledWebPlugin | null> {
    if (webPluginState.resolving) return null;
    webPluginState.resolving = true;
    webPluginState.error = "";
    try {
      const resolved = await resolveWebPluginFromInput(rawInput, { customName });
      const record: InstalledWebPlugin = {
        manifest: resolved.manifest,
        sourceInput: resolved.sourceInput,
        repoSlug: resolved.repoSlug,
        enabled: true,
        addedAt: Date.now(),
      };
      const next = [
        ...webPluginState.plugins.filter((p) => p.manifest.id !== record.manifest.id),
        record,
      ];
      if (!saveStoredWebPlugins(next)) {
        throw new Error("无法保存外部插件配置");
      }
      webPluginState.plugins = next;
      syncWindowRegistrations();
      notifyDockUpdated();
      return record;
    } catch (err) {
      webPluginState.error = err instanceof Error ? err.message : "添加外部插件失败";
      return null;
    } finally {
      webPluginState.resolving = false;
    }
  },

  toggleEnabled(pluginId: string): void {
    const next = webPluginState.plugins.map((item) =>
      item.manifest.id === pluginId ? { ...item, enabled: !item.enabled } : item
    );
    const toggled = next.find((item) => item.manifest.id === pluginId);
    if (toggled && !toggled.enabled) {
      openMap[pluginId] = false;
      void windowManagerController.close(getWebPluginWindowId(pluginId));
    }
    webPluginState.plugins = next;
    saveStoredWebPlugins(next);
    syncWindowRegistrations();
    notifyDockUpdated();
  },

  remove(pluginId: string): void {
    openMap[pluginId] = false;
    delete mountedMap[pluginId];
    void windowManagerController.close(getWebPluginWindowId(pluginId));
    const next = webPluginState.plugins.filter((item) => item.manifest.id !== pluginId);
    webPluginState.plugins = next;
    saveStoredWebPlugins(next);
    const kvKey = getWebPluginStorageKey(pluginId);
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(kvKey);
      }
    } catch {
      // Ignore localStorage cleanup failures
    }
    if (hasExtensionLocalStorage()) {
      void removeExtensionStorage([kvKey]).catch(() => {});
    }
    notifyDockUpdated();
  },

  open(pluginId: string): void {
    const item = webPluginState.plugins.find((p) => p.manifest.id === pluginId);
    if (!item || !item.enabled) return;
    if (
      typeof document !== "undefined" &&
      !document.getElementById("logicweaver-spa-root") &&
      !document.getElementById("vue-bili-companions-root")
    ) {
      window.open(item.manifest.entry, "_blank", "noopener,noreferrer");
      return;
    }
    mountedMap[pluginId] = true;
    openMap[pluginId] = true;
    windowManagerController.open(getWebPluginWindowId(pluginId));
  },

  close(pluginId: string): void {
    openMap[pluginId] = false;
    void windowManagerController.close(getWebPluginWindowId(pluginId));
  },

  minimize(pluginId: string): void {
    openMap[pluginId] = false;
    windowManagerController.minimize(getWebPluginWindowId(pluginId));
  },
};
