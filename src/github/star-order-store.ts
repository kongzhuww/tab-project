declare const chrome: any;

export function getGitHubSidebarOrderKey(owner: string, sectionKey: string): string {
  if (!owner) return "";
  return `ghSidebarTileOrderV1:${owner}:${sectionKey || "default"}`;
}

export function getGitHubFolderRepoOrderKey(owner: string, listId: string): string {
  if (!owner || !listId) return "";
  return `ghFolderRepoOrderV1:${owner}:${listId}`;
}

export async function readGitHubOrderArray(key: string): Promise<string[]> {
  if (!key) return [];
  try {
    const raw =
      typeof chrome !== "undefined" && chrome.storage?.local
        ? (await chrome.storage.local.get(key))[key]
        : JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

let pendingOrderWrites: Promise<void> = Promise.resolve();

export function writeGitHubOrderArray(key: string, values: readonly string[]): Promise<void> {
  if (!key) return Promise.resolve();
  const snapshot = [...values];
  const run = async () => {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set({ [key]: snapshot });
    } else {
      localStorage.setItem(key, JSON.stringify(snapshot));
    }
  };
  const task = pendingOrderWrites.then(run, run);
  pendingOrderWrites = task.catch(() => {});
  return task;
}

export function sortItemsByOrderKey<T>(
  items: readonly T[],
  order: readonly string[],
  getKey: (item: T) => string
): T[] {
  if (!order.length) return [...items];
  const rank = new Map(order.map((key, idx) => [key, idx]));
  return [...items].sort(
    (a, b) => (rank.get(getKey(a)) ?? order.length) - (rank.get(getKey(b)) ?? order.length)
  );
}

export type GitHubFolderSize = "small" | "large";

export function getGitHubFolderSizesKey(owner: string): string {
  if (!owner) return "";
  return `ghFolderSizesV1:${owner}`;
}

function normalizeFolderSizeMap(raw: unknown): Record<string, GitHubFolderSize> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, GitHubFolderSize> = {};
  for (const [id, sz] of Object.entries(raw as Record<string, unknown>)) {
    if (sz === "large" || sz === "small") out[id] = sz;
  }
  return out;
}

export async function readGitHubFolderSizes(
  owner: string
): Promise<Record<string, GitHubFolderSize>> {
  const key = getGitHubFolderSizesKey(owner);
  if (!key) return {};
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      const data = await chrome.storage.local.get(key);
      if (data && data[key] !== undefined) return normalizeFolderSizeMap(data[key]);
    }
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    return raw ? normalizeFolderSizeMap(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function writeGitHubFolderSizes(
  owner: string,
  sizes: Record<string, GitHubFolderSize>
): Promise<void> {
  const key = getGitHubFolderSizesKey(owner);
  if (!key) return Promise.resolve();
  const normalized = normalizeFolderSizeMap(sizes);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(normalized));
    }
  } catch {}
  const run = async () => {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set({ [key]: normalized });
    }
  };
  const task = pendingOrderWrites.then(run, run);
  pendingOrderWrites = task.catch(() => {});
  return task;
}
