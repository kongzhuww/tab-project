import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "./storage-repo";

// Local-only workspace presentation preference: open/active floating windows depend on
// device viewport and installed modules, so this is never synced via WebDAV.
export const WORKSPACE_LAYOUT_KEY = "workspaceWindowLayoutV1";
const MAX_RESTORED_WINDOWS = 8;

export interface WorkspaceLayoutSnapshot {
  readonly schemaVersion: 1;
  readonly openWindows: readonly string[];
  readonly activeWindow: string;
  readonly updatedAt: number;
}

export function parseWorkspaceLayout(raw: unknown): WorkspaceLayoutSnapshot | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const candidate = raw as Record<string, unknown>;
  if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.openWindows)) return null;
  const seen = new Set<string>();
  const openWindows: string[] = [];
  for (const item of candidate.openWindows) {
    if (typeof item !== "string") continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    openWindows.push(id);
    if (openWindows.length >= MAX_RESTORED_WINDOWS) break;
  }
  const activeRaw = typeof candidate.activeWindow === "string" ? candidate.activeWindow.trim() : "";
  const activeWindow = seen.has(activeRaw) ? activeRaw : (openWindows[openWindows.length - 1] || "");
  const updatedAt = typeof candidate.updatedAt === "number" && Number.isFinite(candidate.updatedAt) ? candidate.updatedAt : 0;
  return Object.freeze({
    schemaVersion: 1,
    openWindows: Object.freeze(openWindows),
    activeWindow,
    updatedAt,
  });
}

export function captureWorkspaceLayout(
  openOrder: readonly string[],
  activeId: string,
  allowedIds: ReadonlySet<string>,
  now = Date.now()
): WorkspaceLayoutSnapshot {
  const seen = new Set<string>();
  const openWindows: string[] = [];
  for (const rawId of openOrder) {
    const id = rawId.trim();
    if (!id || !allowedIds.has(id) || seen.has(id)) continue;
    seen.add(id);
    openWindows.push(id);
    if (openWindows.length >= MAX_RESTORED_WINDOWS) break;
  }
  const activeWindow = seen.has(activeId) ? activeId : (openWindows[openWindows.length - 1] || "");
  return Object.freeze({
    schemaVersion: 1,
    openWindows: Object.freeze(openWindows),
    activeWindow,
    updatedAt: now,
  });
}

export function readWorkspaceLayoutSync(): WorkspaceLayoutSnapshot | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(WORKSPACE_LAYOUT_KEY);
    return raw ? parseWorkspaceLayout(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function readWorkspaceLayout(): Promise<WorkspaceLayoutSnapshot | null> {
  if (hasExtensionLocalStorage()) {
    try {
      const stored = await readExtensionStorage(WORKSPACE_LAYOUT_KEY);
      const parsed = parseWorkspaceLayout(stored?.[WORKSPACE_LAYOUT_KEY]);
      if (parsed) return parsed;
    } catch {}
  }
  return readWorkspaceLayoutSync();
}

export async function saveWorkspaceLayout(snapshot: WorkspaceLayoutSnapshot): Promise<void> {
  const clean = parseWorkspaceLayout(snapshot);
  if (!clean) return;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(WORKSPACE_LAYOUT_KEY, JSON.stringify(clean));
    }
  } catch {}
  if (hasExtensionLocalStorage()) {
    try {
      await writeExtensionStorage({ [WORKSPACE_LAYOUT_KEY]: clean });
    } catch {}
  }
}

export function applyWorkspaceLayoutSnapshot(
  snapshot: WorkspaceLayoutSnapshot | null,
  options: {
    canRestoreId: (id: string) => boolean;
    openWindow: (id: string) => void;
    focusWindow?: (id: string) => void;
  }
): string[] {
  if (!snapshot || !snapshot.openWindows.length) return [];
  const restored: string[] = [];
  for (const id of snapshot.openWindows) {
    if (!options.canRestoreId(id)) continue;
    options.openWindow(id);
    restored.push(id);
  }
  if (snapshot.activeWindow && restored.includes(snapshot.activeWindow)) {
    options.focusWindow?.(snapshot.activeWindow);
  }
  return restored;
}
