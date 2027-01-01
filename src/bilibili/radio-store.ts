import { reactive } from "vue";
import { bilibiliService } from "../services/bilibili.service";
import { biliRadioPlayer } from "./radio-player";
import { notificationController } from "../notifications/store";
import { hasExtensionLocalStorage, readExtensionStorage, syncMirroredValue, writeExtensionStorage } from "../core/storage-repo";

const SERIES_KEY = "biliRadioSeriesV1";
const SERIES_BACKUP_KEY = "lw_backup_bili_radio_series";
const RADIO_ACTIVE_FOLDER_KEY = "bili_radio_active_folder_id";
const DEFAULT_SERIES_ID = "default-series";

function readSavedRadioFolderId(): number {
  try {
    if (typeof localStorage === "undefined") return 0;
    const raw = Number(localStorage.getItem(RADIO_ACTIVE_FOLDER_KEY) || 0);
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
}

function saveRadioFolderId(id: number): void {
  if (!id) return;
  void syncMirroredValue(RADIO_ACTIVE_FOLDER_KEY, String(id), { rawString: true });
}
export const LIKED_SERIES_ID = "liked-radio-series";
export const LIKED_SERIES_NAME = "我喜欢的电台";
export interface BiliRadioTrack {
  bvid: string;
  title: string;
  author: string;
  cover?: string;
  duration?: number;
}

export interface BiliRadioSeries {
  id: string;
  name: string;
  count: number;
  items: BiliRadioTrack[];
}

export interface BiliRadioState {
  radioQueue: BiliRadioTrack[];
  radioFolders: Array<{ id: number; title: string; count: number }>;
  radioVideos: BiliRadioTrack[];
  radioActiveFolderId: number;
  radioError: string;
  radioLoading: boolean;
  radioSeries: BiliRadioSeries[];
  radioSeriesName: string;
}

export const biliRadioState = reactive<BiliRadioState>({
  radioQueue: [],
  radioFolders: [],
  radioVideos: [],
  radioActiveFolderId: 0,
  radioError: "",
  radioLoading: false,
  radioSeries: [],
  radioSeriesName: ""
});

type RadioTrack = BiliRadioTrack;
let requestId = 0;
let initialized = false;
let defaultSeriesWrites: Promise<void> = Promise.resolve();

function message(error: unknown): string {
  return error instanceof Error ? error.message : "读取电台失败";
}

function normalizeTrack(raw: any): RadioTrack {
  return {
    bvid: String(raw?.bvid || ""),
    title: String(raw?.title || "未命名视频"),
    cover: String(raw?.cover || "").replace(/^http:/, "https:"),
    author: String(raw?.author || raw?.upper?.name || raw?.upper || ""),
    duration: Number(raw?.duration || 0)
  };
}

async function storageGet(keys: string[]): Promise<Record<string, unknown>> {
  return readExtensionStorage(keys);
}

type RadioSeries = BiliRadioSeries;
async function readSavedSeries(): Promise<unknown[] | null> {
  const stored = await storageGet([SERIES_KEY, SERIES_BACKUP_KEY]);
  for (const key of [SERIES_KEY, SERIES_BACKUP_KEY]) {
    if (stored[key] !== undefined) {
      if (!Array.isArray(stored[key])) throw new Error("电台存储格式无效，未覆盖数据");
      return stored[key];
    }
  }
  for (const key of [SERIES_KEY, SERIES_BACKUP_KEY]) {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      let parsed: unknown;
      try { parsed = JSON.parse(raw); }
      catch { throw new Error("电台本地副本无法解析，未覆盖数据"); }
      if (!Array.isArray(parsed)) throw new Error("电台本地副本格式无效，未覆盖数据");
      if (hasExtensionLocalStorage()) void writeExtensionStorage({ [SERIES_KEY]: parsed }).catch(() => {});
      return parsed;
    }
  }
  return null;
}

function normalizeSavedSeries(rawList: unknown[]): RadioSeries[] {
  return rawList.map((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("电台系列格式无效，未覆盖数据");
    const series = raw as Record<string, unknown>;
    const rawItems = series.items == null ? [] : Array.isArray(series.items) ? series.items
      : typeof series.items === "object" ? Object.values(series.items) : null;
    if (!rawItems) throw new Error("电台曲目格式无效，未覆盖数据");
    const items = rawItems.map((item: unknown) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("电台曲目格式无效，未覆盖数据");
      const track = item as Record<string, unknown>;
      if (typeof track.bvid !== "string" || !track.bvid.trim()) throw new Error("电台曲目缺少视频 ID，未覆盖数据");
      const normalized = normalizeTrack(track);
      if (!Number.isFinite(normalized.duration)) throw new Error("电台曲目时长格式无效，未覆盖数据");
      return { ...track, ...normalized };
    });
    return {
      ...series,
      id: String(series.id || `series_${Math.random().toString(36).slice(2, 9)}`),
      name: String(series.name || "未命名系列"),
      count: items.length,
      items
    };
  });
}

async function persistSeries(seriesList: RadioSeries[], options: { allowEmpty?: boolean } = {}): Promise<void> {
  // Keep the existing protection, but never report a rejected write as successful.
  if (!seriesList.length && !options.allowEmpty) {
    const existing = await storageGet([SERIES_KEY]);
    const current = existing[SERIES_KEY];
    if (Array.isArray(current) && current.length) throw new Error("空列表不能覆盖现有电台系列，未保存");
  }
  const serialized = JSON.stringify(seriesList);
  await writeExtensionStorage({ [SERIES_KEY]: seriesList, [SERIES_BACKUP_KEY]: seriesList });
  // Preserve the existing mirror keys. Errors propagate instead of pretending success.
  localStorage.setItem(SERIES_KEY, serialized);
  localStorage.setItem(SERIES_BACKUP_KEY, serialized);
}

export function playBiliRadioQueue(startIndex = 0, shuffle = false, customName?: string): void {
  const items = biliRadioState.radioQueue.map((item) => ({ ...item, upper: item.author }));
  if (!items.length) return;
  if (shuffle) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    startIndex = 0;
  }
  const safeIndex = Math.max(0, Math.min(items.length - 1, Number(startIndex) || 0));
  biliRadioPlayer.playQueue({
    name: customName || (shuffle ? "B站电台 · 随机" : "B站电台"),
    items,
    startIndex: safeIndex
  });
}

if (typeof window !== "undefined") {
  (window as any).playBiliRadioQueue = playBiliRadioQueue;
}

export const biliRadioController = {
  async ensureSeriesLoaded(): Promise<void> {
    if (initialized) return;
    initialized = true;
    try {
      const saved = await readSavedSeries();
      biliRadioState.radioSeries = saved === null
        ? [{ id: DEFAULT_SERIES_ID, name: '默认系列', count: 0, items: [] }]
        : normalizeSavedSeries(saved);
      if (saved === null) biliRadioState.radioSeriesName = '默认系列';
    } catch (error) {
      initialized = false;
      console.warn("[BiliRadio] 读取系列失败", error);
    }
  },

  async init(): Promise<void> {
    await this.ensureSeriesLoaded();
    if (!biliRadioState.radioFolders.length || !biliRadioState.radioVideos.length) {
      await this.refresh();
    }
  },

  /** CLI repair is storage-only: no login, seed injection or inferred remote folder. */
  async repairStoredSeries() {
    const next = normalizeSavedSeries((await readSavedSeries()) ?? []);
    if (next.length) await persistSeries(next);
    biliRadioState.radioSeries = next;
    // Do not refresh folders or start audio from a repair command.
    return {
      ok: true,
      repairedCount: next.length,
      emptySeries: next.filter(series => !series.items.length).map(series => ({ id: series.id, name: series.name })),
      message: "仅整理已存曲目结构和数量；空系列请在电台选择收藏夹、添加队列后重新保存。",
      series: next.map(series => ({ id: series.id, name: series.name, count: series.count, sampleItem: series.items[0]?.title }))
    };
  },

  async refresh(): Promise<void> {
    const currentRequest = ++requestId;
    biliRadioState.radioLoading = true;
    biliRadioState.radioError = "";
    try {
      const nav = await bilibiliService.getUserNav();
      if (!nav.isLogin) throw new Error("请先登录 B站");
      const folders = await bilibiliService.getCreatedFolders(nav.mid);
      if (currentRequest !== requestId) return;
      biliRadioState.radioFolders = folders.map((folder) => ({
        id: Number(folder.id), title: folder.title || "收藏夹", count: Number(folder.media_count || 0)
      }));
      const preferredId = Number(biliRadioState.radioActiveFolderId || 0) || readSavedRadioFolderId();
      const target = (preferredId
        ? biliRadioState.radioFolders.find((f) => Number(f.id) === preferredId)
        : undefined) || biliRadioState.radioFolders[0];
      if (target) await this.selectFolder(target.id);
      else {
        biliRadioState.radioActiveFolderId = 0;
        biliRadioState.radioVideos = [];
      }
      // Existing empty series may match the logged-in account by exact folder title only.
      void this.autoHealEmptySeries();
    } catch (error) {
      if (currentRequest === requestId) biliRadioState.radioError = message(error);
    } finally {
      if (currentRequest === requestId) biliRadioState.radioLoading = false;
    }
  },

  async autoHealEmptySeries(): Promise<void> {
    let changed = false;
    for (const s of biliRadioState.radioSeries) {
      if (s.id === DEFAULT_SERIES_ID) continue;
      if (s.count === 0 || !s.items.length) {
        const match = biliRadioState.radioFolders.find(
          (f) => f.title.trim().toLowerCase() === s.name.trim().toLowerCase()
        );
        if (match) {
          try {
            const res = await bilibiliService.getFolderVideos(match.id, 1, 40);
            const tracks = (res.medias || []).map((raw: any) => normalizeTrack({ ...raw, author: raw.upper?.name }));
            if (tracks.length) {
              s.items = tracks;
              s.count = tracks.length;
              changed = true;
            }
          } catch {}
        }
      }
    }
    if (changed) {
      try { await persistSeries(biliRadioState.radioSeries); }
      catch (error) { biliRadioState.radioError = `系列已补全，但保存未确认：${message(error)}`; }
    }
  },

  async selectFolder(id: number | string): Promise<void> {
    const targetId = Number(id);
    if (!biliRadioState.radioFolders.some((folder) => Number(folder.id) === targetId)) return;
    if (targetId === biliRadioState.radioActiveFolderId && biliRadioState.radioVideos.length > 0) {
      return;
    }

    const currentRequest = ++requestId;
    biliRadioState.radioActiveFolderId = targetId;
    saveRadioFolderId(targetId);
    biliRadioState.radioLoading = true;
    biliRadioState.radioError = "";
    try {
      const videos = new Map<string, RadioTrack>();
      const maxPages = 15;
      for (let page = 1; page <= maxPages; page++) {
        const result = await bilibiliService.getFolderVideos(targetId, page, 40);
        if (currentRequest !== requestId) return;
        for (const raw of result.medias || []) {
          if (raw.bvid) videos.set(raw.bvid, normalizeTrack({ ...raw, author: raw.upper?.name }));
        }
        const folderCount = biliRadioState.radioFolders.find((folder) => Number(folder.id) === targetId)?.count || 0;
        if (!result.medias?.length || videos.size >= Math.max(result.total, folderCount)) break;
      }
      biliRadioState.radioVideos = [...videos.values()];
    } catch (error) {
      if (currentRequest === requestId) biliRadioState.radioError = message(error);
    } finally {
      if (currentRequest === requestId) biliRadioState.radioLoading = false;
    }
  },

  add(track: RadioTrack): void {
    if (!track.bvid) return;
    if (biliRadioState.radioQueue.some((item) => item.bvid === track.bvid)) {
      notificationController.fetch("哔哩哔哩电台", `「${track.title || track.bvid}」已在播放队列中`);
      return;
    }
    biliRadioState.radioQueue.push(normalizeTrack(track));
  },
  addToDefaultSeries(track: RadioTrack): Promise<boolean> {
    const operation = defaultSeriesWrites.then(async () => {
      if (!track.bvid) throw new Error('视频缺少 B 站编号');
      const saved = await readSavedSeries();
      const series = normalizeSavedSeries(saved ?? []);
      let target = series.find(item => item.id === DEFAULT_SERIES_ID || item.name === '默认系列');
      if (!target) {
        target = { id: DEFAULT_SERIES_ID, name: '默认系列', count: 0, items: [] };
        series.push(target);
      }
      if (target.items.some(item => item.bvid === track.bvid)) return false;
      target.items.push(normalizeTrack(track));
      target.count = target.items.length;
      await persistSeries(series);
      biliRadioState.radioSeries = series;
      initialized = true;
      return true;
    });
    defaultSeriesWrites = operation.then(() => {}, () => {});
    return operation;
  },
  remove(index: number): void {
    if (Number.isInteger(index) && index >= 0 && index < biliRadioState.radioQueue.length) {
      biliRadioState.radioQueue.splice(index, 1);
    }
  },
  clear(): void { biliRadioState.radioQueue = []; },
  play(shuffle = false, startIndex = 0): void {
    const activeName = biliRadioState.radioSeriesName?.trim() || undefined;
    playBiliRadioQueue(startIndex, shuffle, shuffle && activeName ? `${activeName} · 随机` : activeName);
  },
  playAt(index: number): void {
    if (!biliRadioState.radioQueue.length) return;
    const safeIdx = Math.max(0, Math.min(biliRadioState.radioQueue.length - 1, Number(index) || 0));
    const activeName = biliRadioState.radioSeriesName?.trim() || undefined;
    playBiliRadioQueue(safeIdx, false, activeName);
  },
  async loadSeries(id: string): Promise<void> {
    const series = biliRadioState.radioSeries.find((item) => item.id === id);
    if (!series) return;
    if (!series.items.length && series.id !== DEFAULT_SERIES_ID) {
      // 智能自愈：若系列为空，尝试从同名收藏夹中快速补全
      const matchingFolder = biliRadioState.radioFolders.find(
        (f) => f.title.trim().toLowerCase() === series.name.trim().toLowerCase()
      );
      if (matchingFolder) {
        notificationController.fetch("哔哩哔哩电台", `正在从「${matchingFolder.title}」收藏夹自动补齐系列曲目…`);
        try {
          const result = await bilibiliService.getFolderVideos(matchingFolder.id, 1, 40);
          const tracks = (result.medias || []).map((raw: any) => normalizeTrack({ ...raw, author: raw.upper?.name }));
          if (tracks.length) {
            series.items = tracks;
            series.count = tracks.length;
            await persistSeries(biliRadioState.radioSeries);
          }
        } catch (error) {
          biliRadioState.radioError = `读取或保存补全系列失败：${message(error)}`;
          notificationController.fetch("哔哩哔哩电台", biliRadioState.radioError);
        }
      }
    }
    if (!series.items.length) {
      biliRadioState.radioSeriesName = series.name;
      notificationController.fetch("哔哩哔哩电台", `系列「${series.name}」暂无可播放曲目，请从左侧添加后保存`);
      return;
    }
    biliRadioState.radioQueue = series.items.map(normalizeTrack);
    biliRadioState.radioSeriesName = series.name;
    notificationController.fetch("哔哩哔哩电台", `已载入系列「${series.name}」（共 ${series.count} 首）`);
  },
  async playSeries(id: string, startIndex = 0): Promise<void> {
    await this.loadSeries(id);
    const series = biliRadioState.radioSeries.find((item) => item.id === id);
    if (!series?.items.length) return;
    playBiliRadioQueue(startIndex, false, series.name);
  },
  async deleteSeries(id: string): Promise<void> {
    await this.ensureSeriesLoaded();
    const target = biliRadioState.radioSeries.find((item) => item.id === id);
    if (!target) return;
    const targetName = target.name || "系列";
    const next = biliRadioState.radioSeries.filter((item) => item.id !== id);
    try {
      await persistSeries(next, { allowEmpty: true });
      biliRadioState.radioSeries = next;
      if (biliRadioState.radioSeriesName?.trim() === target.name) {
        biliRadioState.radioSeriesName = "";
      }
      notificationController.fetch("哔哩哔哩电台", `已删除歌单「${targetName}」`);
    } catch (error) {
      biliRadioState.radioError = `删除歌单失败：${message(error)}`;
      notificationController.fetch("哔哩哔哩电台", `删除歌单失败：${message(error)}`);
    }
  },
  isLiked(bvid: string): boolean {
    if (!bvid) return false;
    const liked = biliRadioState.radioSeries.find(s => s.id === LIKED_SERIES_ID || s.name === LIKED_SERIES_NAME);
    return Boolean(liked?.items.some(item => item.bvid === bvid));
  },
  async toggleLike(track: RadioTrack): Promise<boolean> {
    if (!track.bvid) return false;
    await this.ensureSeriesLoaded();
    const current = [...biliRadioState.radioSeries];
    let idx = current.findIndex(s => s.id === LIKED_SERIES_ID || s.name === LIKED_SERIES_NAME);
    if (idx === -1) {
      current.unshift({ id: LIKED_SERIES_ID, name: LIKED_SERIES_NAME, count: 0, items: [] });
      idx = 0;
    }
    const target = { ...current[idx], items: [...current[idx].items] };
    const existingIdx = target.items.findIndex(item => item.bvid === track.bvid);
    let nowLiked = false;
    if (existingIdx >= 0) {
      target.items.splice(existingIdx, 1);
      nowLiked = false;
    } else {
      target.items.unshift(normalizeTrack(track));
      nowLiked = true;
    }
    target.count = target.items.length;
    current[idx] = target;
    try {
      await persistSeries(current);
      biliRadioState.radioSeries = current;
      notificationController.fetch("哔哩哔哩电台", nowLiked ? `♥ 已添加到「${LIKED_SERIES_NAME}」` : `已从「${LIKED_SERIES_NAME}」移除`);
      return nowLiked;
    } catch (error) {
      biliRadioState.radioError = `喜欢操作失败：${message(error)}`;
      notificationController.fetch("哔哩哔哩电台", `喜欢操作失败：${message(error)}`);
      return !nowLiked;
    }
  },
  openLikedSeries(): void {
    const liked = biliRadioState.radioSeries.find(s => s.id === LIKED_SERIES_ID || s.name === LIKED_SERIES_NAME);
    if (!liked || !liked.items.length) {
      notificationController.fetch("哔哩哔哩电台", "还没有喜欢的曲目，点击视频旁的 ♡ 即可收藏");
      return;
    }
    biliRadioState.radioQueue = liked.items.map(item => ({ ...item }));
    biliRadioState.radioSeriesName = liked.name;
    notificationController.fetch("哔哩哔哩电台", `已载入「${liked.name}」（共 ${liked.items.length} 首）`);
  },
  async renameSeries(id: string, newName: string): Promise<void> {
    const title = newName.trim();
    if (!title) return;
    const target = biliRadioState.radioSeries.find((item) => item.id === id);
    if (!target) return;
    const oldName = target.name;
    const next = biliRadioState.radioSeries.map((item) => {
      if (item.id === id) {
        return { ...item, name: title };
      }
      return item;
    });
    try {
      await persistSeries(next);
      biliRadioState.radioSeries = next;
      if (biliRadioState.radioSeriesName === oldName) {
        biliRadioState.radioSeriesName = title;
      }
      notificationController.fetch("哔哩哔哩电台", `✓ 系列已重命名为「${title}」`);
    } catch (error) {
      biliRadioState.radioError = `重命名系列失败：${message(error)}`;
      notificationController.fetch("哔哩哔哩电台", `重命名系列失败：${message(error)}`);
    }
  },
  async save(name: string): Promise<void> {
    if (!biliRadioState.radioQueue.length) {
      notificationController.fetch("哔哩哔哩电台", "播放队列为空，请先从左侧添加视频");
      return;
    }

    const title = (name || biliRadioState.radioSeriesName || "").trim();
    if (!title) {
      biliRadioState.radioError = "保存失败：系列名称不能为空，请输入系列名称";
      notificationController.fetch("哔哩哔哩电台", "保存失败：请先输入系列名称后再保存");
      return;
    }

    const items = biliRadioState.radioQueue.map((item) => ({ ...item }));
    const existingIndex = biliRadioState.radioSeries.findIndex((item) => item.name === title);
    let next = [...biliRadioState.radioSeries];

    if (existingIndex >= 0) {
      const existing = next[existingIndex];
      next[existingIndex] = {
        ...existing,
        count: items.length,
        items
      };
    } else {
      next.push({
        id: `series_${Date.now()}`,
        name: title,
        count: items.length,
        items
      });
    }

    try {
      await persistSeries(next);
      biliRadioState.radioSeries = next;
      biliRadioState.radioSeriesName = title;
      notificationController.fetch(
        "哔哩哔哩电台",
        existingIndex >= 0 ? `✓ 已更新歌单「${title}」（共 ${items.length} 首）` : `★ 已保存歌单「${title}」（共 ${items.length} 首）`
      );
    } catch (error) {
      const errText = message(error);
      biliRadioState.radioError = `保存系列失败：${errText}`;
      notificationController.fetch("哔哩哔哩电台", `保存系列失败：${errText}`);
    }
  }
};

if (typeof window !== "undefined") {
  window.addEventListener("logicweaver:sync-restored", () => {
    void (async () => {
      try {
        biliRadioState.radioSeries = normalizeSavedSeries((await readSavedSeries()) ?? []);
      } catch (e) {
        console.warn("[BiliRadio] 云同步恢复系列重载失败", e);
      }
    })();
  });
}
