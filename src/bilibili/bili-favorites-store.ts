import { reactive } from "vue";
import { biliTheaterController } from "./theater-store";
import { biliMiniPlayerController } from "./mini-player-store";
import { biliRadioController } from "./radio-store";
import { subtitleModalController } from "./subtitle-modal-store";
import {
  bilibiliService,
  type BiliFolderData,
  type BiliVideoData,
  type BiliFavTreeNode,
  type BiliOrganizerFolderView
} from "../services/bilibili.service";
import type { BiliFavResourceRef } from "./bili-api-guards";
import { appDialog } from "../core/app-dialog.store";
import { PrefetchBuffer, ShortTtlTombstoneMap, runOptimisticUndoableRemoval } from "../sdk/collections";
import { computeViewportGridLayout } from "../sdk/ui/useViewportGridPageSize";
import { notifyBili as notifyToast } from "./bili-notify";
import { t } from "../i18n";

export interface BiliVideoItem {
  bvid: string;
  title: string;
  cover: string;
  author: string;
  playCount: string;
  duration: string;
  url: string;
}

export interface BiliFolderItem {
  id: string;
  title: string;
  count: number;
  isCustom?: boolean;
}

export interface BiliTreeNode {
  id: string;
  name: string;
  type: "folder" | "fav";
  count?: number;
  depth?: number;
  collapsed?: boolean;
  children?: BiliTreeNode[];
}

export { type BiliOrganizerFolderView };

export interface BiliOrganizerVideoView {
  id: string;
  aid: string;
  cid?: string | number;
  epId?: string;
  resourceType?: number;
  isBangumi?: boolean;
  bvid: string;
  title: string;
  cover: string;
  url: string;
  duration: string;
  playCount: string;
  author: string;
  authorMid: string;
  authorFace: string;
  favoriteDate: string;
  intro?: string;
  selected: boolean;
  writable: boolean;
}

export interface BiliCachedVideoView {
  id: string;
  bvid: string;
  aid: string;
  title: string;
  cover: string;
  fileName: string;
  directoryId?: string;
  sizeText: string;
  cachedDate: string;
}

export interface BiliFollowingGroupView {
  id: string;
  name: string;
  count: number;
  active: boolean;
  child: boolean;
}

export interface BiliFollowingMemberView {
  id: string;
  name: string;
  face: string;
  sign: string;
  active: boolean;
}

export interface BiliSubscriptionChannelView {
  id: string;
  name: string;
  active: boolean;
}

export interface BiliSubscriptionVideoView {
  bvid: string;
  title: string;
  duration: string;
  active: boolean;
}

export interface BiliSubscriptionChapterView {
  title: string;
  from: number;
  to: number;
  fromText: string;
  toText: string;
  paragraphs: string[];
  paragraphCues?: BiliSubscriptionCueView[][];
  cues?: BiliSubscriptionCueView[];
}

export interface BiliSubscriptionCueView {
  index: number;
  from: number;
  to: number;
  timeText: string;
  content: string;
}

export interface BiliOrganizerView {
  mode: "organizer" | "cache" | "recommendations" | "following" | "subscription" | "radio";
  loading: boolean;
  error: string;
  folderTitle: string;
  folderSubtitle: string;
  folderCover: string;
  heroTrackTitle: string;
  heroLyricText: string;
  heroLyricStatus: string;
  folders: BiliOrganizerFolderView[];
  videos: BiliOrganizerVideoView[];
  sort: "fav_time" | "view" | "pubtime";
  query: string;
  page: number;
  pageSize: number;
  loadedFolderId: string;
  totalPages: number;
  totalItems: number;
  batchMode: boolean;
  selectedCount: number;
  isTargetPickMode?: boolean;
  movingVideoId?: string;
  cacheLoading: boolean;
  cachedVideos: BiliCachedVideoView[];
  specialLoading: boolean;
  specialError: string;
  specialTitle: string;
  specialSubtitle: string;
  specialBadge: string;
  specialPage: number;
  specialVideos: BiliOrganizerVideoView[];
  followingGroups: BiliFollowingGroupView[];
  followingMembers: BiliFollowingMemberView[];
  followingHasMore: boolean;
  subscriptionLoading: boolean;
  subscriptionError: string;
  subscriptionTitle: string;
  subscriptionSubtitle: string;
  subscriptionScriptMode: "newspaper" | "lyrics";
  subscriptionChannels: BiliSubscriptionChannelView[];
  subscriptionVideos: BiliSubscriptionVideoView[];
  subscriptionChapters: BiliSubscriptionChapterView[];
  subscriptionCues: BiliSubscriptionCueView[];
  subscriptionDescription: string[];
  showFullDescInRightPanel: boolean;
  subscriptionCurrent: {
    bvid: string;
    aid: string;
    title: string;
    author: string;
    cover: string;
    description: string;
    playCount: string;
    danmakuCount: string;
    duration: string;
  } | null;
}

export interface BiliFavoritesState {
  mounted: boolean;
  currentTab: "organizer" | "sub-video" | "radio";
  searchQuery: string;
  sortMode: "recent" | "play" | "pub";
  folders: BiliFolderItem[];
  treeNodes: BiliTreeNode[];
  collapsedGroups: string[];
  activeFolderId: string;
  videos: BiliVideoItem[];
  radioQueue: Array<{ bvid: string; title: string; author: string; cover?: string; duration?: number }>;
  radioFolders: Array<{ id: number; title: string; count: number }>;
  radioVideos: BiliFavoritesState["radioQueue"];
  radioActiveFolderId: number;
  radioError: string;
  radioLoading: boolean;
  radioSeries: Array<{ id: string; name: string; count: number; items: BiliFavoritesState["radioQueue"] }>;
  radioSeriesName: string;
  isLoading: boolean;
  organizer: BiliOrganizerView;
}

export const biliFavoritesState = reactive<BiliFavoritesState>({
  mounted: false,
  currentTab: "organizer",
  searchQuery: "",
  sortMode: "recent",
  folders: [],
  treeNodes: [],
  collapsedGroups: [],
  activeFolderId: "",
  videos: [],
  radioQueue: [],
  radioFolders: [],
  radioVideos: [],
  radioActiveFolderId: 0,
  radioError: "",
  radioLoading: false,
  radioSeries: [],
  radioSeriesName: "",
  isLoading: false,
  organizer: {
    mode: "organizer",
    loading: false,
    error: "",
    folderTitle: "收藏夹",
    folderSubtitle: "选择左侧收藏夹以浏览内容",
    folderCover: "",
    heroTrackTitle: "暂无播放视频",
    heroLyricText: t("bili.hero.defaultLyric"),
    heroLyricStatus: "支持 B站 收藏夹与订阅视频",
    folders: [],
    videos: [],
    sort: "fav_time",
    query: "",
    page: 1,
    pageSize: 21,
    loadedFolderId: "",
    totalPages: 1,
    totalItems: 0,
    batchMode: false,
    selectedCount: 0,
    isTargetPickMode: false,
    movingVideoId: "",
    cacheLoading: false,
    cachedVideos: [],
    specialLoading: false,
    specialError: "",
    specialTitle: "",
    specialSubtitle: "",
    specialBadge: "",
    specialPage: 1,
    specialVideos: [],
    followingGroups: [],
    followingMembers: [],
    followingHasMore: false,
    subscriptionLoading: false,
    subscriptionError: "",
    subscriptionTitle: "订阅视频",
    subscriptionSubtitle: "AI 逐字字幕稿 · 点击台词即刻跳转播放",
    subscriptionScriptMode: "lyrics",
    subscriptionChannels: [],
    subscriptionVideos: [],
    subscriptionChapters: [],
    subscriptionCues: [],
    subscriptionDescription: [],
    showFullDescInRightPanel: false,
    subscriptionCurrent: null
  }
});

export type BiliFavoritesAction =
  | "switch-tab"
  | "select-folder"
  | "play-video"
  | "open-up-manager"
  | "sort-change"
  | "search"
  | "radio-play"
  | "radio-shuffle"
  | "radio-add"
  | "radio-remove"
  | "radio-clear"
  | "radio-save"
  | "toggle-tree-group"
  | "toggle-folder-group"
  | "move-folder-node"
  | "create-bili-folder"
  | "create-local-group"
  | "open-sub-video"
  | "open-cache"
  | "open-following"
  | "open-recommendations"
  | "open-radio"
  | "radio-refresh"
  | "radio-select-folder"
  | "radio-load-series"
  | "radio-play-series"
  | "radio-delete-series"
  | "radio-rename-series"
  | "radio-share-series"
  | "radio-new-series"
  | "radio-play-index"
  | "manage-up-groups"
  | "organizer-refresh"
  | "subscription-toggle-desc-panel"
  | "organizer-hero-seek"
  | "organizer-sort"
  | "organizer-search"
  | "organizer-page"
  | "organizer-batch-toggle"
  | "organizer-batch-select"
  | "organizer-batch-all"
  | "organizer-batch-move"
  | "organizer-batch-cache"
  | "organizer-batch-unfavorite"
  | "organizer-play-video"
  | "organizer-video-action"
  | "organizer-open"
  | "cache-play"
  | "cache-open-web"
  | "cache-delete"
  | "recommendations-refresh"
  | "recommendations-page"
  | "special-play-page"
  | "special-play-video"
  | "special-video-action"
  | "following-refresh"
  | "following-group"
  | "following-member"
  | "following-page"
  | "following-manage-groups"
  | "following-preview-member"
  | "subscription-channel"
  | "subscription-video"
  | "subscription-add-channel"
  | "subscription-load-more"
  | "subscription-copy-script"
  | "subscription-refresh"
  | "subscription-script-mode"
  | "subscription-seek"
  | "subscription-copy-description"
  | "subscription-open-player"
  | "undo-delete"
  | "organizer-cancel-move-target"
  | "organizer-folder-drop";

export type BiliFavoritesActionHandler = (action: BiliFavoritesAction, payload?: any) => void;

const actionHandlers = new Set<BiliFavoritesActionHandler>();

let cachedRawFolders: BiliFolderData[] = [];
let currentTree: BiliFavTreeNode = { id: "root", type: "folder", children: [] };
let cachedCollapsedGroups = new Set<string>();

export function resolveBiliVideoFullUrl(video: any): string {
  if (!video) return "https://www.bilibili.com";

  // 1. 如果已包含合法的完整 http/https 链接
  if (typeof video.url === "string" && /^https?:\/\//i.test(video.url.trim())) {
    return video.url.trim();
  }
  if (typeof video.link === "string" && /^https?:\/\//i.test(video.link.trim())) {
    return video.link.trim();
  }

  // 2. 提取 BV 号
  let bvid = "";
  if (typeof video.bvid === "string" && video.bvid.startsWith("BV")) {
    bvid = video.bvid;
  } else if (typeof video.id === "string" && video.id.startsWith("BV")) {
    bvid = video.id;
  } else if (typeof video.url === "string" && video.url.includes("BV")) {
    const match = video.url.match(/BV[a-zA-Z0-9]+/);
    if (match) bvid = match[0];
  }

  if (bvid) {
    return `https://www.bilibili.com/video/${bvid}`;
  }

  // 3. 提取 AV 号 (aid / id)
  const rawId = String(video.aid || video.id || "");
  const numId = rawId.replace(/\D/g, "");
  if (numId) {
    return `https://www.bilibili.com/video/av${numId}`;
  }

  return "https://www.bilibili.com";
}

function mapBiliVideoToView(item: BiliVideoData): BiliOrganizerVideoView {
  const durSec = item.duration || 0;
  const m = Math.floor(durSec / 60);
  const s = String(durSec % 60).padStart(2, "0");
  const durStr = `${m}:${s}`;
  const playCount = item.cnt_info?.play
    ? item.cnt_info.play > 10000
      ? `${(item.cnt_info.play / 10000).toFixed(1)}万`
      : String(item.cnt_info.play)
    : "0";

  const videoUrl = item.isBangumi && item.link
    ? item.link
    : (item.bvid
      ? `https://www.bilibili.com/video/${item.bvid}`
      : (item.aid || item.id ? `https://www.bilibili.com/video/av${item.aid || item.id}` : (item.link || "#")));

  return {
    id: String(item.id || item.bvid),
    aid: String(item.aid || item.id || ""),
    cid: item.cid || undefined,
    epId: item.epId ? String(item.epId) : undefined,
    resourceType: item.resourceType ?? (item.type === 24 || item.type === 42 ? 42 : 2),
    isBangumi: Boolean(item.isBangumi || item.type === 24),
    bvid: item.bvid,
    title: item.title,
    cover: item.cover,
    url: videoUrl,
    duration: durStr,
    playCount,
    author: item.upper?.name || "UP主",
    authorMid: String(item.upper?.mid || ""),
    authorFace: item.upper?.face || "",
    favoriteDate: item.fav_time ? new Date(item.fav_time * 1000).toLocaleDateString() : "",
    intro: item.intro || "",
    selected: false,
    writable: true
  };
}

let organizerPageSize = 21;
let folderRequest = 0;

const PREFETCH_DELAY_MS = 120;
const TOMBSTONE_TTL_MS = 12_000;
const ORDER_MAP: Record<string, string> = {
  fav_time: "mtime",
  view: "click",
  pubtime: "pubtime"
};

const nextPageBuffer = new PrefetchBuffer<BiliOrganizerVideoView>();

let prefetchTimer: ReturnType<typeof setTimeout> | null = null;
const recentlyRemoved = new ShortTtlTombstoneMap(TOMBSTONE_TTL_MS);
const pendingDeletes = new Map<string, boolean>();

function makeBufferKey(
  folderId: string | number,
  pageSize: number,
  sort: "fav_time" | "view" | "pubtime",
  query: string
): string {
  return `${String(folderId)}|${pageSize}|${sort}|${query}`;
}

function currentBufferKey(): string {
  const org = biliFavoritesState.organizer;
  return makeBufferKey(org.loadedFolderId, org.pageSize, org.sort, org.query);
}

function videoIdentityKeys(video: Pick<BiliOrganizerVideoView, "id" | "aid">): string[] {
  const keys: string[] = [];
  if (video.id) keys.push(String(video.id));
  if (video.aid && String(video.aid) !== String(video.id)) keys.push(String(video.aid));
  return keys;
}

function hasVideoInList(list: readonly BiliOrganizerVideoView[], target: Pick<BiliOrganizerVideoView, "id" | "aid">): boolean {
  const targetKeys = videoIdentityKeys(target);
  if (!targetKeys.length) return false;
  return list.some((item) => {
    const itemId = String(item.id);
    const itemAid = String(item.aid || "");
    return targetKeys.some((k) => k === itemId || (itemAid !== "" && k === itemAid));
  });
}

function addTombstone(folderId: string | number, video: Pick<BiliOrganizerVideoView, "id" | "aid">): void {
  recentlyRemoved.mark(folderId, videoIdentityKeys(video));
}

function removeTombstone(folderId: string | number, video: Pick<BiliOrganizerVideoView, "id" | "aid">): void {
  recentlyRemoved.unmark(folderId, videoIdentityKeys(video));
}

function isTombstoned(folderId: string | number, video: Pick<BiliOrganizerVideoView, "id" | "aid">): boolean {
  return recentlyRemoved.has(folderId, videoIdentityKeys(video));
}

function cancelScheduledPrefetch(): void {
  if (prefetchTimer !== null) {
    clearTimeout(prefetchTimer);
    prefetchTimer = null;
  }
}

function resetNextPageBuffer(): void {
  cancelScheduledPrefetch();
  nextPageBuffer.reset();
}

function bufferLowWatermark(pageSize: number): number {
  return Math.max(1, Math.min(6, Math.floor(pageSize / 2)));
}

function adjustFolderCount(folderId: string | number, delta: number): void {
  if (!delta) return;
  const fid = String(folderId);
  const raw = cachedRawFolders.find((f) => String(f.id || f.fid) === fid);
  if (raw && typeof raw.media_count === "number") {
    raw.media_count = Math.max(0, raw.media_count + delta);
  }
  const view = biliFavoritesState.organizer.folders.find((f) => !f.group && String(f.id) === fid);
  if (view && typeof view.count === "number") {
    view.count = Math.max(0, view.count + delta);
  }
}

async function replenishNextPageBuffer(): Promise<void> {
  const org = biliFavoritesState.organizer;
  const fid = org.loadedFolderId;
  const size = org.pageSize;
  const sort = org.sort;
  const query = org.query;
  if (!fid || !nextPageBuffer.hasMore || nextPageBuffer.fetching) return;

  const expectedKey = makeBufferKey(fid, size, sort, query);
  if (nextPageBuffer.key !== expectedKey || nextPageBuffer.basePage !== org.page) return;
  if (org.videos.length >= size && nextPageBuffer.items.length >= size) return;

  const generation = nextPageBuffer.generation;
  const order = ORDER_MAP[sort] || "mtime";
  nextPageBuffer.fetching = true;
  let addedAny = false;

  try {
    const neededIndex = (org.page - 1) * size + org.videos.length + nextPageBuffer.items.length;
    let targetPage = Math.max(1, Math.floor(neededIndex / size) + 1);

    for (let hop = 0; hop < 2; hop++) {
      const res = await bilibiliService.getFolderVideos(fid, targetPage, size, order, query);
      if (
        generation !== nextPageBuffer.generation ||
        nextPageBuffer.key !== expectedKey ||
        org.loadedFolderId !== fid ||
        org.pageSize !== size
      ) {
        return;
      }

      const mapped = res.medias.map(mapBiliVideoToView);
      const fresh: BiliOrganizerVideoView[] = [];
      for (const item of mapped) {
        if (isTombstoned(fid, item)) continue;
        if (hasVideoInList(org.videos, item)) continue;
        if (hasVideoInList(nextPageBuffer.items, item)) continue;
        if (hasVideoInList(fresh, item)) continue;
        fresh.push(item);
      }

      nextPageBuffer.hasMore = Boolean(res.hasMore && res.medias.length > 0);

      if (fresh.length > 0) {
        addedAny = true;
        // 若当前页在预取完成前就已经出现空位，立刻优先补满当前页
        while (org.videos.length < size && fresh.length > 0) {
          org.videos.push(fresh.shift()!);
        }
        if (fresh.length > 0) {
          nextPageBuffer.items.push(...fresh);
        }
        break;
      }

      if (nextPageBuffer.hasMore) {
        targetPage++;
      } else {
        break;
      }
    }
  } catch {
    // 后台静默预取失败不打扰当前浏览
  } finally {
    if (generation === nextPageBuffer.generation) {
      nextPageBuffer.fetching = false;
    }
  }

  if (
    addedAny &&
    generation === nextPageBuffer.generation &&
    nextPageBuffer.hasMore &&
    (org.videos.length < size || nextPageBuffer.items.length <= bufferLowWatermark(size))
  ) {
    scheduleNextPagePrefetch(PREFETCH_DELAY_MS);
  }
}

function scheduleNextPagePrefetch(delayMs = PREFETCH_DELAY_MS): void {
  cancelScheduledPrefetch();
  if (!nextPageBuffer.hasMore || nextPageBuffer.fetching) return;
  prefetchTimer = setTimeout(() => {
    prefetchTimer = null;
    void replenishNextPageBuffer();
  }, delayMs);
  (prefetchTimer as any)?.unref?.();
}

export function favoriteGridColumns(width: number, minimumWidth: number): number {
  return computeViewportGridLayout(width, 0, {
    minCardWidth: minimumWidth,
    gapX: 14,
    minCols: 1,
    maxCols: 7,
    defaultCols: 7,
    defaultRows: 3
  }).columns;
}

function organizerLoadError(error: { status?: number; code?: number; message?: string } | undefined, fallback: string): string {
  if (error?.status === 412 || error?.code === -412) return "B 站暂时加载失败，请稍后再试。";
  return error?.message || fallback;
}

function toFavResourceRef(video: Pick<BiliOrganizerVideoView, "id" | "aid" | "resourceType" | "isBangumi">): BiliFavResourceRef {
  return {
    aid: video.aid || video.id,
    id: video.id,
    type: video.isBangumi ? 24 : 2,
    resourceType: video.resourceType
  };
}

interface OptimisticRemovalRecord {
  fid: string;
  viewKey: string;
  page: number;
  video: BiliOrganizerVideoView;
  originalIndex: number;
  rolledBack: boolean;
}

function optimisticRemoveAndBackfill(
  folderId: string | number,
  targets: readonly BiliOrganizerVideoView[]
): OptimisticRemovalRecord[] {
  const org = biliFavoritesState.organizer;
  const fid = String(folderId);
  if (!targets.length) return [];

  const sameLoadedFolder =
    String(biliFavoritesState.activeFolderId) === fid && org.loadedFolderId === fid;
  const viewKey = currentBufferKey();
  const page = org.page;
  const records: OptimisticRemovalRecord[] = [];

  for (const target of targets) {
    addTombstone(fid, target);
    const idx = sameLoadedFolder
      ? org.videos.findIndex(
          (v) => String(v.id) === String(target.id) || (target.aid && String(v.aid) === String(target.aid))
        )
      : -1;
    records.push({
      fid,
      viewKey,
      page,
      video: idx >= 0 ? org.videos[idx] : target,
      originalIndex: idx,
      rolledBack: false
    });
  }

  if (!sameLoadedFolder) {
    adjustFolderCount(fid, -targets.length);
    return records;
  }

  const removedIds = new Set<string>();
  for (const target of targets) {
    for (const k of videoIdentityKeys(target)) removedIds.add(k);
  }
  const before = org.videos.length;
  org.videos = org.videos.filter(
    (v) => !removedIds.has(String(v.id)) && (!v.aid || !removedIds.has(String(v.aid)))
  );
  const delta = before - org.videos.length;
  if (delta > 0) {
    org.totalItems = Math.max(0, org.totalItems - delta);
    org.totalPages = Math.max(1, Math.ceil(org.totalItems / Math.max(1, org.pageSize)));
    org.folderSubtitle = `共 ${org.totalItems} 个内容`;
    org.selectedCount = org.videos.filter((v) => v.selected).length;
    adjustFolderCount(fid, -delta);
  }

  // 立刻从预取缓冲池队头补位，0ms 填满末尾空位
  if (nextPageBuffer.key === viewKey && nextPageBuffer.basePage === page && org.videos.length < org.pageSize) {
    const promoted = nextPageBuffer.take(
      org.pageSize - org.videos.length,
      (candidate) => !isTombstoned(fid, candidate) && !hasVideoInList(org.videos, candidate)
    );
    org.videos.push(...promoted);
  }

  // 若当前页删空且前面还有页，自动回退上一页；否则检查是否需要后台静默补货
  if (org.videos.length === 0 && org.page > 1) {
    void loadFolderVideos(fid, Math.min(org.page - 1, org.totalPages), org.sort, org.query, { force: true });
  } else if (
    nextPageBuffer.key === viewKey &&
    nextPageBuffer.basePage === page &&
    nextPageBuffer.hasMore &&
    (org.videos.length < org.pageSize || nextPageBuffer.items.length <= bufferLowWatermark(org.pageSize))
  ) {
    cancelScheduledPrefetch();
    void replenishNextPageBuffer();
  }

  return records;
}

function rollbackOptimisticRemoval(record: OptimisticRemovalRecord): void {
  if (record.rolledBack) return;
  record.rolledBack = true;
  removeTombstone(record.fid, record.video);
  adjustFolderCount(record.fid, 1);

  const org = biliFavoritesState.organizer;
  const stillSameFolder =
    String(biliFavoritesState.activeFolderId) === record.fid && org.loadedFolderId === record.fid;
  if (!stillSameFolder) return;

  org.totalItems += 1;
  org.totalPages = Math.max(1, Math.ceil(org.totalItems / Math.max(1, org.pageSize)));
  org.folderSubtitle = `共 ${org.totalItems} 个内容`;

  if (currentBufferKey() !== record.viewKey) return;

  if (org.page === record.page) {
    if (!hasVideoInList(org.videos, record.video)) {
      const insertAt = record.originalIndex >= 0
        ? Math.min(record.originalIndex, org.videos.length)
        : 0;
      const restored: BiliOrganizerVideoView = { ...record.video, selected: false };
      org.videos.splice(insertAt, 0, restored);
      while (org.videos.length > org.pageSize) {
        const overflow = org.videos.pop()!;
        if (nextPageBuffer.key === record.viewKey && nextPageBuffer.basePage === org.page) {
          if (!hasVideoInList(nextPageBuffer.items, overflow)) {
            nextPageBuffer.items.unshift(overflow);
          }
        }
      }
    }
    org.selectedCount = org.videos.filter((v) => v.selected).length;
  } else if (org.page === record.page - 1 && nextPageBuffer.key === record.viewKey && nextPageBuffer.basePage === org.page) {
    if (!hasVideoInList(nextPageBuffer.items, record.video)) {
      nextPageBuffer.items.unshift({ ...record.video, selected: false });
    }
  }
}

export async function loadFolderVideos(
  folderId: string | number,
  page = 1,
  sort: "fav_time" | "view" | "pubtime" = "fav_time",
  query = "",
  options?: { force?: boolean; skipPrefetch?: boolean }
): Promise<void> {
  const org = biliFavoritesState.organizer;
  const fid = String(folderId);
  const size = organizerPageSize;
  const viewKey = makeBufferKey(fid, size, sort, query);

  // 点击“下一页”命中预取缓冲池：0ms 秒切，不置 loading
  if (
    !options?.force &&
    org.loadedFolderId === fid &&
    org.pageSize === size &&
    org.sort === sort &&
    org.query === query &&
    page === org.page + 1 &&
    nextPageBuffer.key === viewKey &&
    nextPageBuffer.basePage === org.page &&
    nextPageBuffer.items.length > 0
  ) {
    cancelScheduledPrefetch();
    ++folderRequest;
    const nextItems = nextPageBuffer.items.splice(0, size);
    org.videos = nextItems;
    org.selectedCount = 0;
    org.page = page;
    org.error = "";
    org.loading = false;
    org.totalPages = Math.max(1, Math.ceil(org.totalItems / Math.max(1, size)));
    nextPageBuffer.basePage = page;
    if (!options?.skipPrefetch && nextPageBuffer.hasMore) {
      if (org.videos.length < size) {
        void replenishNextPageBuffer();
      } else if (nextPageBuffer.items.length < size) {
        scheduleNextPagePrefetch(PREFETCH_DELAY_MS);
      }
    }
    return;
  }

  resetNextPageBuffer();
  org.loading = true;
  org.error = "";

  const order = ORDER_MAP[sort] || "mtime";
  const request = ++folderRequest;

  try {
    const res = await bilibiliService.getFolderVideos(folderId, page, size, order, query);
    if (request !== folderRequest) return;
    const mapped = res.medias.map(mapBiliVideoToView);
    const filtered = mapped.filter((item) => !isTombstoned(fid, item));
    const droppedByTombstone = mapped.length - filtered.length;
    const effectiveTotal = Math.max(filtered.length, res.total - droppedByTombstone);

    org.videos = filtered;
    org.selectedCount = 0;
    org.loadedFolderId = fid;
    org.page = page;
    org.pageSize = size;
    org.totalItems = effectiveTotal;
    org.totalPages = Math.max(1, Math.ceil(effectiveTotal / size));
    org.sort = sort;
    org.query = query;

    const matchedFolder = cachedRawFolders.find((f) => String(f.id || f.fid) === fid);
    org.folderTitle = matchedFolder?.title || res.info?.title || "收藏夹";
    org.folderSubtitle = `共 ${effectiveTotal} 个内容`;

    nextPageBuffer.key = viewKey;
    nextPageBuffer.basePage = page;
    nextPageBuffer.items = [];
    nextPageBuffer.hasMore = Boolean(res.hasMore || page * size < effectiveTotal);
    nextPageBuffer.fetching = false;

    if (!options?.skipPrefetch && nextPageBuffer.hasMore) {
      scheduleNextPagePrefetch(PREFETCH_DELAY_MS);
    }
  } catch (err: any) {
    if (request === folderRequest) org.error = organizerLoadError(err, "加载视频列表失败");
  } finally {
    if (request === folderRequest) org.loading = false;
  }
}

export async function loadOrganizer(forceReload = false): Promise<void> {
  const org = biliFavoritesState.organizer;
  org.loading = true;
  org.error = "";

  try {
    const user = await bilibiliService.getUserNav();
    if (!user.isLogin) {
      org.error = "未登录 B站";
      org.folderSubtitle = "未登录 B站，请先登录";
      org.loading = false;
      return;
    }

    const [created, collectedRes] = await Promise.all([
      bilibiliService.getCreatedFolders(user.mid),
      bilibiliService.getCollectedFolders(1, 50, user.mid).catch(() => ({ count: 0, list: [] }))
    ]);
    const collected = collectedRes.list || [];
    const others = bilibiliService.getOtherFolders();

    cachedRawFolders = [...created, ...collected, ...others];

    const tree = await bilibiliService.treeManager.loadTree();
    const changed = bilibiliService.treeManager.syncTreeWithFolders(tree, created);
    if (changed || forceReload) {
      await bilibiliService.treeManager.saveTree(tree);
    }
    currentTree = tree;

    cachedCollapsedGroups = await bilibiliService.treeManager.loadCollapsedGroups();
    biliFavoritesState.collapsedGroups = Array.from(cachedCollapsedGroups);

    // 默认高亮文件夹选择（优先恢复上次选中的收藏夹）
    let activeId = biliFavoritesState.activeFolderId;
    if (!activeId) {
      try {
        if (typeof localStorage !== "undefined") {
          activeId = localStorage.getItem("bili_organizer_active_folder_id") || "";
        }
      } catch {}
    }
    if (!activeId || !cachedRawFolders.some((f) => String(f.id || f.fid) === String(activeId))) {
      const defaultFolder = created.find((f) => /默认/.test(f.title)) || created[0] || cachedRawFolders[0];
      activeId = defaultFolder ? String(defaultFolder.id || defaultFolder.fid) : "";
    }
    biliFavoritesState.activeFolderId = activeId;

    org.folders = bilibiliService.treeManager.flattenTree(
      currentTree,
      cachedRawFolders,
      cachedCollapsedGroups,
      activeId
    );

    if (activeId) {
      await loadFolderVideos(activeId, 1, org.sort, org.query, { force: forceReload });
    } else {
      org.folderSubtitle = "暂无可用收藏夹";
    }
  } catch (err: any) {
    org.error = organizerLoadError(err, "读取 B 站收藏夹失败");
  } finally {
    org.loading = false;
  }
}

export const biliFavoritesController = {
  get active() {
    return biliFavoritesState.mounted;
  },
  get state() {
    return biliFavoritesState;
  },
  updateState(partial: Partial<BiliFavoritesState>) {
    Object.assign(biliFavoritesState, partial);
  },
  updateOrganizer(partial: Partial<BiliOrganizerView>) {
    Object.assign(biliFavoritesState.organizer, partial);
  },
  setMounted(mounted: boolean) {
    biliFavoritesState.mounted = mounted;
    if (mounted) {
      void loadOrganizer();
    }
  },
  loadOrganizer,
  loadFolderVideos,
  prefetchNextPage: replenishNextPageBuffer,
  setOrganizerColumns(columns: number) {
    organizerPageSize = columns * 3;
    const { organizer: org, activeFolderId } = biliFavoritesState;
    if (org.loading || org.error || !activeFolderId || org.loadedFolderId !== activeFolderId || org.pageSize === organizerPageSize) return;
    const firstIndex = (org.page - 1) * org.pageSize;
    void loadFolderVideos(activeFolderId, Math.floor(firstIndex / organizerPageSize) + 1, org.sort, org.query);
  },

  switchTab(tab: BiliFavoritesState["currentTab"]) {
    biliFavoritesState.currentTab = tab;
    this.dispatch("switch-tab", tab);
  },

  async selectFolder(id: string | number) {
    const idStr = String(id);
    const org = biliFavoritesState.organizer;

    // 目标选择模式处理 (移动单个视频或批量移动)
    if (org.isTargetPickMode) {
      const targetFolder = cachedRawFolders.find((f) => String(f.id || f.fid) === idStr);
      if (!targetFolder || targetFolder.isCollected || targetFolder.isOther) {
        notifyToast("无法移动到该分类，请选择您自建的有效收藏夹", { isError: true });
        return;
      }
      if (idStr === biliFavoritesState.activeFolderId) {
        notifyToast("所选视频已在当前收藏夹中，请选择其他收藏夹", { isError: true });
        return;
      }

      org.isTargetPickMode = false;
      const movingId = org.movingVideoId;
      org.movingVideoId = "";

      if (movingId) {
        // 单个移动（0ms 乐观移出 + 缓冲池补位，失败自动回滚）
        const srcFid = biliFavoritesState.activeFolderId;
        const movingVideo = org.videos.find((v) => v.id === movingId || v.aid === movingId);
        const moveRef = movingVideo ? toFavResourceRef(movingVideo) : movingId;
        const [record] = movingVideo ? optimisticRemoveAndBackfill(srcFid, [movingVideo]) : [];
        notifyToast(`已移动至「${targetFolder.title}」`);
        const res = await bilibiliService.moveVideo(srcFid, idStr, moveRef);
        if (res.ok) {
          adjustFolderCount(idStr, 1);
        } else {
          if (record) rollbackOptimisticRemoval(record);
          notifyToast(`移动失败：${res.reason || "未知错误"}`, { isError: true });
        }
      } else if (org.batchMode) {
        // 批量移动（0ms 乐观移出 + 缓冲池补位，失败自动回滚）
        const srcFid = biliFavoritesState.activeFolderId;
        const selected = org.videos.filter((v) => v.selected);
        if (!selected.length) return;
        const moveRefs = selected.map((v) => toFavResourceRef(v));
        org.videos.forEach((v) => (v.selected = false));
        org.selectedCount = 0;
        const records = optimisticRemoveAndBackfill(srcFid, selected);
        notifyToast(`已将 ${moveRefs.length} 个视频移动至「${targetFolder.title}」`);
        const res = await bilibiliService.moveVideo(srcFid, idStr, moveRefs);
        if (res.ok) {
          adjustFolderCount(idStr, moveRefs.length);
        } else {
          for (let i = records.length - 1; i >= 0; i--) {
            rollbackOptimisticRemoval(records[i]);
          }
          notifyToast(`批量移动失败：${res.reason || "未知错误"}`, { isError: true });
        }
      }
      return;
    }

    biliFavoritesState.activeFolderId = idStr;
    try {
      if (typeof localStorage !== "undefined" && idStr) {
        localStorage.setItem("bili_organizer_active_folder_id", idStr);
      }
    } catch {}
    org.folders.forEach((f) => {
      f.selected = f.id === idStr;
    });
    org.mode = "organizer";
    await loadFolderVideos(idStr, 1, org.sort, "");
  },

  async toggleFolderGroup(groupId: string) {
    const id = String(groupId);
    if (cachedCollapsedGroups.has(id)) {
      cachedCollapsedGroups.delete(id);
    } else {
      cachedCollapsedGroups.add(id);
    }
    biliFavoritesState.collapsedGroups = Array.from(cachedCollapsedGroups);
    await bilibiliService.treeManager.saveCollapsedGroups(cachedCollapsedGroups);
    biliFavoritesState.organizer.folders = bilibiliService.treeManager.flattenTree(
      currentTree,
      cachedRawFolders,
      cachedCollapsedGroups,
      biliFavoritesState.activeFolderId
    );
  },

  async moveFolderNode(sourceId: string, targetId: string, mode: "before" | "after" | "into") {
    const ok = bilibiliService.treeManager.moveNode(currentTree, sourceId, targetId, mode);
    if (ok) {
      await bilibiliService.treeManager.saveTree(currentTree);
      biliFavoritesState.organizer.folders = bilibiliService.treeManager.flattenTree(
        currentTree,
        cachedRawFolders,
        cachedCollapsedGroups,
        biliFavoritesState.activeFolderId
      );
      notifyToast("已更新收藏夹排序");
    }
  },

  async openCreateDialog(kind: "bili" | "plugin") {
    const g = globalThis as any;
    const dialogController = g.LogicWeaverBiliOrganizerDialogs;
    if (dialogController?.openCreate) {
      dialogController.openCreate(kind, async ({ name, privacy }: { name: string; privacy: number }) => {
        dialogController.updateCreate({ status: kind === "bili" ? "正在连接 B站…" : "正在建立本地分组…", error: false });
        if (kind === "bili") {
          const res = await bilibiliService.createRemoteFolder(name, Number(privacy || 0));
          if (!res.ok) {
            dialogController.updateCreate({ status: res.reason || "创建失败", error: true });
            return;
          }
          dialogController.closeCreate();
          await loadOrganizer(true);
          notifyToast(`已成功创建 B站收藏夹「${name}」`);
        } else {
          const group = bilibiliService.treeManager.createGroupNode(name);
          currentTree.children = currentTree.children || [];
          currentTree.children.push(group);
          await bilibiliService.treeManager.saveTree(currentTree);
          dialogController.closeCreate();
          biliFavoritesState.organizer.folders = bilibiliService.treeManager.flattenTree(
            currentTree,
            cachedRawFolders,
            cachedCollapsedGroups,
            biliFavoritesState.activeFolderId
          );
          notifyToast(`已建立本地分组「${name}」`);
        }
      });
    } else {
      const name = (await appDialog.prompt({
        title: kind === "bili" ? "新建 B站收藏夹" : "新建本地分组",
        message: kind === "bili" ? "请输入新 B站收藏夹名称：" : "请输入新本地分组名称：",
        placeholder: "名称…"
      }))?.trim();
      if (!name) return;
      if (kind === "bili") {
        const res = await bilibiliService.createRemoteFolder(name);
        if (res.ok) {
          await loadOrganizer(true);
          notifyToast(`已成功创建「${name}」`);
        } else {
          notifyToast(`创建失败：${res.reason}`, { isError: true });
        }
      } else {
        const group = bilibiliService.treeManager.createGroupNode(name);
        currentTree.children = currentTree.children || [];
        currentTree.children.push(group);
        await bilibiliService.treeManager.saveTree(currentTree);
        biliFavoritesState.organizer.folders = bilibiliService.treeManager.flattenTree(
          currentTree,
          cachedRawFolders,
          cachedCollapsedGroups,
          biliFavoritesState.activeFolderId
        );
        notifyToast(`已建立本地分组「${name}」`);
      }
    }
  },

  async handleVideoAction(target: any, action: string) {
    const org = biliFavoritesState.organizer;
    let video: any = null;

    if (target && typeof target === "object" && (target.bvid || target.aid || target.id)) {
      video = target;
    } else {
      const id = String(target || "");
      video = org.videos.find((v) => String(v.id) === id || String(v.bvid) === id || String(v.aid) === id)
        || org.specialVideos.find((v) => String(v.id) === id || String(v.bvid) === id || String(v.aid) === id)
        || org.cachedVideos.find((v) => String(v.id) === id || String(v.bvid) === id || String(v.aid) === id);

      if (!video && (id.startsWith("BV") || /^\d+$/.test(id))) {
        video = {
          id,
          bvid: id.startsWith("BV") ? id : "",
          aid: /^\d+$/.test(id) ? id : "",
          title: id,
          url: `https://www.bilibili.com/video/${id}`
        };
      }
    }
    if (!video) return;

    const bvid = video.bvid || (String(video.id || "").startsWith("BV") ? video.id : "");
    const aid = video.aid || video.id;
    const fullVideoUrl = resolveBiliVideoFullUrl(video);
    const targetUrl = fullVideoUrl || video.url;
    const g = globalThis as any;

    if (action === "play") {
      // 唤起精致原生的 B站迷你播放器 (BiliMiniPlayer)
      if (bvid || video.aid) {
        biliMiniPlayerController.openVideo({
          bvid,
          aid: String(aid || ""),
          cid: video.cid,
          title: video.title || bvid,
          author: video.author ? `${video.author}` : "",
          url: targetUrl,
          cover: video.cover
        });
      } else if (targetUrl) {
        if (typeof chrome !== "undefined" && chrome?.tabs?.create) {
          chrome.tabs.create({ url: targetUrl, active: true });
        } else {
          window.open(targetUrl, "_blank");
        }
      }
    } else if (action === "open") {
      // 准确跳转到 B站视频真实网页，绝不触发极速搜索
      if (typeof chrome !== "undefined" && chrome?.tabs?.create) {
        chrome.tabs.create({ url: fullVideoUrl, active: true });
      } else {
        window.open(fullVideoUrl, "_blank");
      }
    } else if (action === "copy-link") {
      try {
        await navigator.clipboard.writeText(fullVideoUrl);
        notifyToast(`已复制视频链接: ${fullVideoUrl}`);
      } catch {
        notifyToast("复制链接失败", { isError: true });
      }
    } else if (action === "move") {
      if (org.isTargetPickMode && (org.movingVideoId === video.id || org.movingVideoId === video.aid)) {
        org.isTargetPickMode = false;
        org.movingVideoId = "";
        notifyToast("已取消选择目标收藏夹");
      } else {
        org.isTargetPickMode = true;
        org.movingVideoId = video.id;
        notifyToast(`请点击左侧收藏夹，将《${video.title}》移动过去（按 Esc 取消）`, {
          title: "选择目标收藏夹",
          subtitle: `点击左侧目标以移动《${video.title}》`
        });
      }
    } else if (action === "delete") {
      const resourceRef = toFavResourceRef(video);
      const fid = biliFavoritesState.activeFolderId;
      if (!fid) return;
      const pendingKey = `${fid}:${String(video.id || video.aid)}`;
      if (pendingDeletes.has(pendingKey)) return;
      pendingDeletes.set(pendingKey, true);

      try {
        await runOptimisticUndoableRemoval({
          applyOptimistic: () => {
            const [record] = optimisticRemoveAndBackfill(fid, [video]);
            return {
              rollback: () => {
                if (record) rollbackOptimisticRemoval(record);
              }
            };
          },
          executeWrite: ({ signal, markDispatched }) =>
            bilibiliService.deleteVideo(fid, resourceRef, 2, {
              signal,
              onDispatch: markDispatched
            }),
          classifyWrite: (res) => {
            if (res.cancelled) return "cancelled";
            return res.ok ? "confirmed" : "rejected";
          },
          executeRestore: () => bilibiliService.addVideoToFavorite(fid, resourceRef),
          classifyRestore: (res) => Boolean(res.ok),
          notifyUndo: (onUndo) => {
            notifyToast(`已取消收藏《${video.title}》`, {
              title: "已取消收藏",
              actionLabel: "撤销还原",
              onClick: onUndo
            });
          },
          onWaitingRestore: () => {
            notifyToast(`正在还原《${video.title}》…`);
          },
          onLocalUndoSuccess: () => {
            notifyToast(`已撤销取消收藏《${video.title}》`);
          },
          onRemoteRestoreSuccess: () => {
            notifyToast(`已还原《${video.title}》`);
          },
          onRemoteRestoreError: (res) => {
            notifyToast(`还原失败：${res.reason || "未知错误"}`, { isError: true });
          },
          onWriteRejected: (res) => {
            notifyToast(`取消收藏失败：${res.reason || "未知错误"}`, { isError: true });
          }
        });
      } finally {
        pendingDeletes.delete(pendingKey);
      }
    } else if (action === "subtitle") {
      const realBvid = bvid || (String(video.id || "").startsWith("BV") ? video.id : "");
      if (realBvid || video.aid) {
        void subtitleModalController.open({
          bvid: realBvid || String(video.aid || video.id || ""),
          cid: video.cid,
          title: video.title || realBvid
        });
      } else {
        notifyToast("该视频暂无字幕信息", { isError: true });
      }
    } else if (action === "create-task") {
      const { biliVideoTaskController } = await import("./video-task-store");
      biliVideoTaskController.open({
        bvid: video.bvid || (String(video.id || "").startsWith("BV") ? video.id : ""),
        aid: video.aid || video.id,
        title: video.title || "",
        cover: video.cover,
        author: video.author,
        authorMid: video.authorMid,
        playCount: video.playCount,
        duration: video.duration,
        url: targetUrl
      });
    } else if (action === "cache") {
      const { cacheBiliVideo } = await import("./cache.service");
      await cacheBiliVideo({ bvid: video.bvid, aid: video.aid, title: video.title, cover: video.cover });
    } else if (action === "add-to-favorite" || action === "collect-inbox") {
      if (!cachedRawFolders.length) {
        await loadOrganizer(false);
      }
      const firstSidebarFolder = org.folders.find((f) => f.kind === "created" && !f.group);
      const firstRawFolder =
        (firstSidebarFolder
          ? cachedRawFolders.find((f) => String(f.id || f.fid) === String(firstSidebarFolder.id))
          : undefined) ||
        cachedRawFolders.find((f) => !f.isCollected && !f.isOther) ||
        cachedRawFolders[0];
      if (!firstRawFolder) {
        notifyToast("未找到可用的收藏夹，请先登录或创建一个收藏夹", { isError: true });
        return;
      }
      const targetRef = toFavResourceRef(video);
      notifyToast(`正在将《${video.title}》添加到收藏夹「${firstRawFolder.title}」…`);
      const res = await bilibiliService.addVideoToFavorite(firstRawFolder.id, targetRef);
      if (res.ok) {
        notifyToast(`✓ 已添加到收藏夹「${firstRawFolder.title}」`);
      } else {
        notifyToast(`添加失败：${res.reason || "未知错误"}`, { isError: true });
      }
    }
  },

  onAction(handler: BiliFavoritesActionHandler): () => void {
    actionHandlers.add(handler);
    return () => {
      actionHandlers.delete(handler);
    };
  },

  dispatch(action: BiliFavoritesAction, payload?: any) {
    const org = biliFavoritesState.organizer;

    // 内部 TypeScript 直连派发
    switch (action) {
      case "select-folder":
        void this.selectFolder(payload?.id ?? payload);
        break;
      case "toggle-folder-group":
        void this.toggleFolderGroup(payload?.id ?? payload);
        break;
      case "move-folder-node":
        if (payload?.sourceId && payload?.targetId) {
          void this.moveFolderNode(payload.sourceId, payload.targetId, payload.mode || "before");
        }
        break;
      case "create-bili-folder":
        void this.openCreateDialog("bili");
        break;
      case "create-local-group":
        void this.openCreateDialog("plugin");
        break;
      case "organizer-refresh":
        void loadOrganizer(true);
        break;
      case "subscription-toggle-desc-panel":
        org.showFullDescInRightPanel = !org.showFullDescInRightPanel;
        break;
      case "organizer-open":
        org.mode = "organizer";
        org.isTargetPickMode = false;
        org.movingVideoId = "";
        org.batchMode = false;
        if (!org.folders.length) void loadOrganizer();
        break;
      case "open-radio":
        org.mode = "radio";
        org.isTargetPickMode = false;
        org.movingVideoId = "";
        org.batchMode = false;
        void biliRadioController.init();
        break;
      case "radio-refresh":
        void biliRadioController.refresh();
        break;
      case "radio-select-folder":
        void biliRadioController.selectFolder(Number(payload));
        break;
      case "radio-add":
        biliRadioController.add(payload);
        break;
      case "radio-remove":
        biliRadioController.remove(Number(payload?.index));
        break;
      case "radio-clear":
        biliRadioController.clear();
        break;
      case "radio-save":
        void biliRadioController.save(String(payload?.name || ""));
        break;
      case "radio-load-series":
        void biliRadioController.loadSeries(String(payload?.id ?? payload));
        break;
      case "radio-play-series":
        if (typeof payload === "object" && payload !== null) {
          void biliRadioController.playSeries(String(payload.id || ""), Number(payload.startIndex || 0));
        } else {
          void biliRadioController.playSeries(String(payload));
        }
        break;
      case "radio-delete-series":
        void biliRadioController.deleteSeries(String(payload));
        break;
      case "radio-rename-series": {
        const p = payload as { id: string; name: string };
        if (p?.id && p?.name) {
          void biliRadioController.renameSeries(p.id, p.name);
        }
        break;
      }
      case "radio-play-index":
        biliRadioController.playAt(Number(payload));
        break;
      case "radio-play":
        biliRadioController.play(false, typeof payload === "number" ? payload : 0);
        break;
      case "radio-shuffle":
        biliRadioController.play(true);
        break;
      case "organizer-sort":
        if (["fav_time", "view", "pubtime"].includes(payload)) {
          void loadFolderVideos(biliFavoritesState.activeFolderId, 1, payload, org.query);
        }
        break;
      case "organizer-search":
        void loadFolderVideos(biliFavoritesState.activeFolderId, 1, org.sort, String(payload || "").trim());
        break;
      case "organizer-page": {
        const p = Number(payload);
        if (Number.isFinite(p) && p >= 1) {
          void loadFolderVideos(biliFavoritesState.activeFolderId, p, org.sort, org.query);
        }
        break;
      }
      case "organizer-batch-toggle":
        org.batchMode = !org.batchMode;
        if (!org.batchMode) {
          org.videos.forEach((v) => (v.selected = false));
          org.selectedCount = 0;
        }
        break;
      case "organizer-batch-select": {
        const vid = String(payload || "");
        const v = org.videos.find((item) => item.id === vid || item.bvid === vid);
        if (v) {
          v.selected = !v.selected;
          org.selectedCount = org.videos.filter((item) => item.selected).length;
        }
        break;
      }
      case "organizer-batch-all": {
        const allSel = org.videos.length > 0 && org.videos.every((item) => item.selected);
        org.videos.forEach((item) => (item.selected = !allSel));
        org.selectedCount = allSel ? 0 : org.videos.length;
        break;
      }
      case "organizer-batch-move": {
        const count = org.videos.filter((v) => v.selected).length;
        if (!count) {
          notifyToast("请先选择要移动的视频", { isError: true });
          return;
        }
        org.isTargetPickMode = true;
        notifyToast(`请点击左侧目标收藏夹，将 ${count} 个视频移动过去`);
        break;
      }
      case "organizer-batch-unfavorite": {
        const selected = org.videos.filter((v) => v.selected);
        if (!selected.length) {
          notifyToast("请先选择要取消收藏的视频", { isError: true });
          return;
        }
        void (async () => {
          const ok = await appDialog.confirm({
            title: "批量取消收藏",
            message: `确定从当前收藏夹移除选中的 ${selected.length} 个视频吗？`,
            danger: true
          });
          if (ok) {
            const fid = biliFavoritesState.activeFolderId;
            org.batchMode = false;
            org.selectedCount = 0;
            const records = optimisticRemoveAndBackfill(fid, selected);
            notifyToast(`正在后台移除 ${selected.length} 个视频…`);
            let success = 0;
            const failedRecords: OptimisticRemovalRecord[] = [];
            for (let i = 0; i < selected.length; i++) {
              const video = selected[i];
              const r = await bilibiliService.deleteVideo(fid, toFavResourceRef(video));
              if (r.ok) {
                success++;
              } else if (records[i]) {
                failedRecords.push(records[i]);
              }
            }
            for (let i = failedRecords.length - 1; i >= 0; i--) {
              rollbackOptimisticRemoval(failedRecords[i]);
            }
            notifyToast(
              failedRecords.length
                ? `已移除 ${success}/${selected.length} 个视频，失败项已恢复`
                : `已移除 ${success}/${selected.length} 个视频`,
              { isError: failedRecords.length > 0 }
            );
          }
        })();
        break;
      }
      case "organizer-play-video":
        if (org.batchMode) {
          const vid = String(payload?.id || payload?.bvid || payload || "");
          const v = org.videos.find((item) => item.id === vid || item.bvid === vid);
          if (v) {
            v.selected = !v.selected;
            org.selectedCount = org.videos.filter((item) => item.selected).length;
          }
          break;
        }
        void this.handleVideoAction(payload, "play");
        break;
      case "special-play-video": {
        void this.handleVideoAction(payload, "play");
        break;
      }
      case "organizer-video-action":
      case "special-video-action":
        if (payload?.action) {
          void this.handleVideoAction(payload.video || payload.id, payload.action);
        }
        break;
      case "organizer-cancel-move-target":
        org.isTargetPickMode = false;
        org.movingVideoId = "";
        notifyToast("已取消选择目标收藏夹");
        break;
      case "open-up-manager":
      case "manage-up-groups": {
        const g = globalThis as any;
        if (typeof g.openBiliUpGroupManagerDialog === "function") {
          g.openBiliUpGroupManagerDialog();
        } else if (g.LogicWeaverBiliUpGroupManager?.open) {
          g.LogicWeaverBiliUpGroupManager.open();
        }
        break;
      }
      default:
        break;
    }

    // 广播通知注册的监听器 (如电台、订阅面板等外部组件)
    for (const handler of actionHandlers) {
      try {
        handler(action, payload);
      } catch (err) {
        console.error(`[BiliFavorites] Action error:`, err);
      }
    }
  }
};

export const initBiliFavoritesService = loadOrganizer;

if (typeof window !== "undefined") {
  (window as any).LogicWeaverBiliFavorites = biliFavoritesController;
}
