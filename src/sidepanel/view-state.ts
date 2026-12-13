export type SidePanelViewTab = "tabs" | "todoist" | "music" | "ai";

export const SIDE_PANEL_VIEW_ORDER: readonly SidePanelViewTab[] = ["tabs", "todoist", "music", "ai"];
export const SIDEPANEL_ACTIVE_TAB_KEY = "lw_sidepanel_active_tab_v1";

interface StorageAreaLike {
  get?: (keys: string | string[]) => Promise<Record<string, unknown>> | Record<string, unknown>;
  set?: (items: Record<string, unknown>) => Promise<void> | void;
}

export interface SidePanelViewStorageDeps {
  localStorage?: Pick<Storage, "getItem" | "setItem"> | null;
  chromeLocal?: StorageAreaLike | null;
  chromeSession?: StorageAreaLike | null;
}

declare const chrome: {
  storage?: {
    local?: StorageAreaLike;
    session?: StorageAreaLike;
  };
} | undefined;

export function isSidePanelViewTab(value: unknown): value is SidePanelViewTab {
  return value === "tabs" || value === "todoist" || value === "music" || value === "ai";
}

export function stepSidePanelViewTab(
  current: SidePanelViewTab, delta: -1 | 1,
  order: readonly SidePanelViewTab[] = SIDE_PANEL_VIEW_ORDER
): SidePanelViewTab {
  if (!order.length) return 'tabs';
  const idx = order.indexOf(current);
  const safeIdx = idx >= 0 ? idx : 0;
  return order[(safeIdx + delta + order.length) % order.length];
}

function getDefaultLocalStorage(): Pick<Storage, "getItem" | "setItem"> | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function getDefaultChromeLocal(): StorageAreaLike | null {
  try {
    return typeof chrome !== "undefined" ? chrome?.storage?.local ?? null : null;
  } catch {
    return null;
  }
}

function getDefaultChromeSession(): StorageAreaLike | null {
  try {
    return typeof chrome !== "undefined" ? chrome?.storage?.session ?? null : null;
  } catch {
    return null;
  }
}

export function readCachedSidePanelViewTab(
  storage: Pick<Storage, "getItem"> | null | undefined = getDefaultLocalStorage()
): SidePanelViewTab {
  try {
    const raw = storage?.getItem(SIDEPANEL_ACTIVE_TAB_KEY);
    if (isSidePanelViewTab(raw)) return raw;
  } catch {}
  return "tabs";
}

export function persistSidePanelViewTab(
  tab: SidePanelViewTab,
  deps: SidePanelViewStorageDeps = {}
): void {
  const ls = deps.localStorage !== undefined ? deps.localStorage : getDefaultLocalStorage();
  const chromeLocal = deps.chromeLocal !== undefined ? deps.chromeLocal : getDefaultChromeLocal();
  const chromeSession = deps.chromeSession !== undefined ? deps.chromeSession : getDefaultChromeSession();

  try {
    ls?.setItem(SIDEPANEL_ACTIVE_TAB_KEY, tab);
  } catch {}

  if (chromeLocal?.set) {
    try {
      void Promise.resolve(chromeLocal.set({ [SIDEPANEL_ACTIVE_TAB_KEY]: tab })).catch(() => {});
    } catch {}
  }

  if (chromeSession?.set) {
    try {
      void Promise.resolve(chromeSession.set({ [SIDEPANEL_ACTIVE_TAB_KEY]: tab })).catch(() => {});
    } catch {}
  }
}

export async function restorePersistedSidePanelViewTab(
  deps: SidePanelViewStorageDeps = {}
): Promise<SidePanelViewTab | null> {
  const ls = deps.localStorage !== undefined ? deps.localStorage : getDefaultLocalStorage();
  const chromeLocal = deps.chromeLocal !== undefined ? deps.chromeLocal : getDefaultChromeLocal();
  const chromeSession = deps.chromeSession !== undefined ? deps.chromeSession : getDefaultChromeSession();

  if (chromeLocal?.get) {
    try {
      const stored = await Promise.resolve(chromeLocal.get(SIDEPANEL_ACTIVE_TAB_KEY));
      const val = stored?.[SIDEPANEL_ACTIVE_TAB_KEY];
      if (isSidePanelViewTab(val)) {
        try {
          ls?.setItem(SIDEPANEL_ACTIVE_TAB_KEY, val);
        } catch {}
        return val;
      }
    } catch {}
  }

  if (chromeSession?.get) {
    try {
      const stored = await Promise.resolve(chromeSession.get(SIDEPANEL_ACTIVE_TAB_KEY));
      const val = stored?.[SIDEPANEL_ACTIVE_TAB_KEY];
      if (isSidePanelViewTab(val)) {
        persistSidePanelViewTab(val, { localStorage: ls, chromeLocal, chromeSession: null });
        return val;
      }
    } catch {}
  }

  try {
    const raw = ls?.getItem(SIDEPANEL_ACTIVE_TAB_KEY);
    if (isSidePanelViewTab(raw)) return raw;
  } catch {}

  return null;
}
