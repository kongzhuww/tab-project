export const READONLY_UI_BILI_KEY = "tabProjectReadOnlyUiBiliV1";
export const READONLY_UI_GITHUB_KEY = "tabProjectReadOnlyUiGitHubV1";

export interface ReadOnlyUiPlayback {
  currentTime: number | null;
  duration: number | null;
  paused: boolean | null;
}

export interface ReadOnlyUiBiliEntry {
  bvid: string;
  part?: number;
  title?: string;
  playback?: ReadOnlyUiPlayback;
  updatedAt: number;
}

export interface ReadOnlyUiGitHubEntry {
  repo: string;
  kind: "repo" | "issue" | "pr" | "file";
  number?: number;
  path?: string;
  ref?: string;
  title?: string;
  updatedAt: number;
}

export interface ReadOnlyUiContext {
  bilibili: ReadOnlyUiBiliEntry | null;
  github: ReadOnlyUiGitHubEntry | null;
}

const BVID_RE = /^BV[0-9A-Za-z]{10}$/;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

interface SessionStorageLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

function getSessionStorage(): SessionStorageLike | null {
  try {
    const area = (globalThis as any).chrome?.storage?.session;
    return area && typeof area.get === "function" && typeof area.set === "function" && typeof area.remove === "function"
      ? area
      : null;
  } catch {
    return null;
  }
}

function cleanTitle(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\s+/g, " ").trim().slice(0, 200);
  return trimmed || undefined;
}

function isValidRepo(value: string): boolean {
  return REPO_RE.test(value) && !value.split("/").some(part => part === "." || part === "..");
}

function sanitizePlayback(raw: unknown): ReadOnlyUiPlayback | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const rec = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null);
  const currentTime = num(rec.currentTime);
  const duration = num(rec.duration);
  const paused = typeof rec.paused === "boolean" ? rec.paused : null;
  if (currentTime === null && duration === null && paused === null) return undefined;
  return { currentTime, duration, paused };
}

function sanitizeBili(raw: unknown): ReadOnlyUiBiliEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const bvid = typeof rec.bvid === "string" ? rec.bvid.trim() : "";
  if (!BVID_RE.test(bvid)) return null;
  const part = typeof rec.part === "number" && Number.isSafeInteger(rec.part) && rec.part >= 1 && rec.part <= 999 ? rec.part : undefined;
  const title = cleanTitle(rec.title);
  const playback = sanitizePlayback(rec.playback);
  const updatedAt = typeof rec.updatedAt === "number" && Number.isFinite(rec.updatedAt) ? rec.updatedAt : Date.now();
  return { bvid, ...(part ? { part } : {}), ...(title ? { title } : {}), ...(playback ? { playback } : {}), updatedAt };
}

function sanitizeGitHub(raw: unknown): ReadOnlyUiGitHubEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const repo = typeof rec.repo === "string" ? rec.repo.trim() : "";
  if (!isValidRepo(repo)) return null;
  const kind = rec.kind === "issue" || rec.kind === "pr" || rec.kind === "file" ? rec.kind : "repo";
  const number = typeof rec.number === "number" && Number.isSafeInteger(rec.number) && rec.number >= 1 ? rec.number : undefined;
  const path = typeof rec.path === "string" && rec.path.trim() ? rec.path.trim().slice(0, 500) : undefined;
  const ref = typeof rec.ref === "string" && rec.ref.trim() ? rec.ref.trim().slice(0, 128) : undefined;
  const title = cleanTitle(rec.title);
  const updatedAt = typeof rec.updatedAt === "number" && Number.isFinite(rec.updatedAt) ? rec.updatedAt : Date.now();
  return { repo, kind, ...(number ? { number } : {}), ...(path ? { path } : {}), ...(ref ? { ref } : {}), ...(title ? { title } : {}), updatedAt };
}

/** 仅在浏览器扩展会话内存中记录当前 TabProject 打开的 B站视频定位信息，不落盘、不存凭据。 */
export function setReadOnlyUiBilibili(entry: { bvid?: string; part?: number; title?: string } | null): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    if (!entry) {
      void Promise.resolve(storage.remove(READONLY_UI_BILI_KEY)).catch(() => {});
      return;
    }
    const clean = sanitizeBili({ ...entry, updatedAt: Date.now() });
    if (!clean) {
      void Promise.resolve(storage.remove(READONLY_UI_BILI_KEY)).catch(() => {});
      return;
    }
    void Promise.resolve(storage.set({ [READONLY_UI_BILI_KEY]: clean })).catch(() => {});
  } catch {
    // 忽略非扩展上下文或权限限制，绝不影响主界面交互。
  }
}

let lastPlaybackSyncAt = 0;

/** 按需同步 TabProject 内部播放器的播放进度（带 2s 节流；暂停/seeked/force 立即写入）。 */
export function updateReadOnlyUiBilibiliPlayback(
  bvid: string | undefined,
  playback: ReadOnlyUiPlayback,
  force = false
): void {
  if (!bvid || !BVID_RE.test(bvid.trim())) return;
  const now = Date.now();
  if (!force && playback.paused !== true && now - lastPlaybackSyncAt < 2000) return;
  const storage = getSessionStorage();
  if (!storage) return;
  const cleanPlayback = sanitizePlayback(playback);
  if (!cleanPlayback) return;
  lastPlaybackSyncAt = now;
  const targetBvid = bvid.trim();
  void (async () => {
    try {
      const data = await storage.get(READONLY_UI_BILI_KEY);
      const current = sanitizeBili(data?.[READONLY_UI_BILI_KEY]);
      if (!current || current.bvid !== targetBvid) return;
      await storage.set({ [READONLY_UI_BILI_KEY]: { ...current, playback: cleanPlayback, updatedAt: now } });
    } catch {
      // 忽略非扩展上下文或权限限制。
    }
  })();
}

/** 仅在浏览器扩展会话内存中记录当前 TabProject 打开的 GitHub 仓库定位信息，不落盘、不存凭据。 */
export function setReadOnlyUiGitHub(entry: { repo?: string; kind?: "repo" | "issue" | "pr" | "file"; number?: number; path?: string; ref?: string; title?: string } | null): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    if (!entry) {
      void Promise.resolve(storage.remove(READONLY_UI_GITHUB_KEY)).catch(() => {});
      return;
    }
    const clean = sanitizeGitHub({ ...entry, kind: entry.kind ?? "repo", updatedAt: Date.now() });
    if (!clean) {
      void Promise.resolve(storage.remove(READONLY_UI_GITHUB_KEY)).catch(() => {});
      return;
    }
    void Promise.resolve(storage.set({ [READONLY_UI_GITHUB_KEY]: clean })).catch(() => {});
  } catch {
    // 忽略非扩展上下文或权限限制，绝不影响主界面交互。
  }
}

/** A user-initiated handoff needs the video identity only, never the GitHub snapshot or player state. */
export async function readBiliVideoIdentity() {
  const storage = getSessionStorage();
  if (!storage) return null;
  const raw = (await storage.get(READONLY_UI_BILI_KEY))[READONLY_UI_BILI_KEY] as Partial<ReadOnlyUiBiliEntry> | undefined;
  if (!raw || typeof raw.bvid !== 'string' || !BVID_RE.test(raw.bvid)) return null;
  return { bvid:raw.bvid, part:raw.part ?? 1, title:cleanTitle(raw.title) };
}

/** 读取 TabProject 页面内存态快照；读取失败或缺失时返回 null。 */
export async function readReadOnlyUiContext(): Promise<ReadOnlyUiContext> {
  const storage = getSessionStorage();
  if (!storage) return { bilibili: null, github: null };
  try {
    const data = await storage.get([READONLY_UI_BILI_KEY, READONLY_UI_GITHUB_KEY]);
    return {
      bilibili: sanitizeBili(data?.[READONLY_UI_BILI_KEY]),
      github: sanitizeGitHub(data?.[READONLY_UI_GITHUB_KEY])
    };
  } catch {
    return { bilibili: null, github: null };
  }
}
