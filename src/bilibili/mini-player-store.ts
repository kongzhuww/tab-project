import { reactive, ref } from "vue";
import { registerMachineForDiagnostics } from "../core/state-machine";
import { biliOverlayState } from "./overlay-state";
import { afterMediaPlaybackStarts, PlaybackSession } from "./playback-request";
import { notifyBili } from "./bili-notify";
import { openCommentReplyDialog, toggleCommentReaction } from "./comment-actions";
import { biliCommentReplyController } from "./comment-reply-store";
import { setReadOnlyUiBilibili } from "../readonly/ui-context";
import {
  bilibiliService,
  getBiliQualityShortLabel,
  type BiliVideoPage,
  type BiliDanmakuItem
} from "../services/bilibili.service";
import {
  MiniPlayerMachine,
  type MiniPlayerPhase,
  type MiniPlayerDrawer,
  type MiniPlayerMachineState
} from "./mini-player-machine";

export {
  MiniPlayerMachine,
  type MiniPlayerPhase,
  type MiniPlayerDrawer,
  type MiniPlayerMachineState
};

export interface BiliMiniPlayerComment {
  id: string | number;
  mid?: string | number;
  uname: string;
  avatar: string;
  message: string;
  timeStr: string;
  likeCount: number;
  likeAction?: number;
  actionBusy?: boolean;
  replyCount?: number;
  emotes?: Record<string, string>;
  mentions?: Record<string, string>;
  pictures: string[];
  isUp?: boolean;
  isTop?: boolean;
  replies?: Array<{
    id: string | number;
    userName: string;
    message: string;
    timeStr?: string;
    likeCount?: number;
    likeAction?: number;
    actionBusy?: boolean;
    pictures: string[];
    emotes?: Record<string, string>;
    mentions?: Record<string, string>;
  }>;
  subRepliesExpanded?: boolean;
  subRepliesLoading?: boolean;
  subRepliesHasMore?: boolean;
  subRepliesPage?: number;
}

export interface BiliMiniPlayerState {
  id: string;
  isOpen: boolean;
  collapsed: boolean;
  isLoading: boolean;
  errorMsg: string;

  // 视频基础元数据
  bvid: string;
  aid: string;
  cid: number | string;
  title: string;
  cover: string;
  author: string;
  authorMid: string | number;
  authorFace: string;
  pubdate: string;
  description: string;

  // 播放流及控制
  videoSrc: string;
  sourceUrls: string[];
  iframeSrc: string;
  useIframe: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  currentQuality: number;
  qualities: Array<{ qn: number; desc: string }>;
  qualityMenuOpen: boolean;
  speedMenuOpen: boolean;

  // 选集 (多P)
  pages: BiliVideoPage[];
  currentPageIndex: number;
  episodesOpen: boolean;

  // 简介抽屉
  descOpen: boolean;

  // 评论抽屉
  commentsOpen: boolean;
  commentsSort: number; // 2: 最热, 0: 最新 (匹配 B站评论接口)
  commentsPage: number;
  comments: BiliMiniPlayerComment[];
  totalComments: number;
  commentsLoading: boolean;
  hasMoreComments: boolean;

  // 弹幕数据与飞屏开关
  danmakuEnabled: boolean; // 弹幕飞屏开关
  danmakuList: BiliDanmakuItem[];
  danmakuLoading: boolean;

  // 窗口坐标与尺寸
  x: number;
  y: number;
  baseWidth: number; // 0 = responsive default; drawers add their own width
  height: number; // 0 = default height
  zIndex: number;
}

function createDefaultState(id = ""): BiliMiniPlayerState {
  return {
    id,
    isOpen: false,
    collapsed: false,
    isLoading: false,
    errorMsg: "",

    bvid: "",
    aid: "",
    cid: "",
    title: "",
    cover: "",
    author: "",
    authorMid: "",
    authorFace: "",
    pubdate: "",
    description: "",

    videoSrc: "",
    sourceUrls: [],
    iframeSrc: "",
    useIframe: false,
    isPlaying: false,
    isMuted: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1.0,
    currentQuality: 64,
    qualities: [
      { qn: 80, desc: "1080P 高清" },
      { qn: 64, desc: "720P 高清" },
      { qn: 32, desc: "480P 清晰" },
      { qn: 16, desc: "360P 流畅" }
    ],
    qualityMenuOpen: false,
    speedMenuOpen: false,

    pages: [],
    currentPageIndex: 0,
    episodesOpen: false,

    descOpen: false,

    commentsOpen: false,
    commentsSort: 2,
    commentsPage: 1,
    comments: [],
    totalComments: 0,
    commentsLoading: false,
    hasMoreComments: false,

    danmakuEnabled: true,
    danmakuList: [],
    danmakuLoading: false,

    x: typeof window !== "undefined" ? Math.max(16, window.innerWidth - 420) : 100,
    y: typeof window !== "undefined" ? Math.max(76, window.innerHeight - 300) : 100,
    baseWidth: 0,
    height: 0,
    zIndex: 10000
  };
}

interface SessionRuntime {
  id: string;
  state: BiliMiniPlayerState;
  machine: MiniPlayerMachine;
  playbackSession: PlaybackSession;
  cachedObjectUrl: string;
}

/**
 * 所有已打开的迷你播放器会话（支持多视频同时打开、独立控制、并行播放）
 */
export const biliMiniPlayerSessions = reactive<BiliMiniPlayerState[]>([]);

/** 当前聚焦/最前端的迷你播放器会话 ID */
export const biliActiveMiniPlayerId = ref<string>("");

/** 向后兼容的单一激活态视图（始终镜像当前激活视频；全部关闭时重置为默认空态） */
export const biliMiniPlayerState = reactive<BiliMiniPlayerState>(createDefaultState());

export const miniPlayerMachine = new MiniPlayerMachine();
registerMachineForDiagnostics("biliMiniPlayer", miniPlayerMachine);

const runtimes = new Map<string, SessionRuntime>();
let sessionSeq = 0;
let globalZIndex = 10000;

function syncOverlayMiniPlayerOpen(): void {
  biliOverlayState.miniPlayerOpen = biliMiniPlayerSessions.length > 0 || biliMiniPlayerState.isOpen;
}

function applyMachineSnapshotToState(target: BiliMiniPlayerState, s: MiniPlayerMachineState): void {
  target.isOpen = s.phase !== "closed";
  target.isLoading = s.phase === "loading";
  target.isPlaying = s.phase === "playing";
  target.errorMsg = s.error;
  target.collapsed = s.isCollapsed;
  target.episodesOpen = s.openDrawers.has("episodes");
  target.descOpen = s.openDrawers.has("desc");
  target.commentsOpen = s.openDrawers.has("comments");
  target.qualityMenuOpen = s.qualityMenuOpen;
  target.speedMenuOpen = s.speedMenuOpen;
  syncOverlayMiniPlayerOpen();
}

function syncLegacyActiveProxy(): void {
  const active = runtimes.get(biliActiveMiniPlayerId.value)
    || (biliMiniPlayerSessions.length > 0 ? runtimes.get(biliMiniPlayerSessions[biliMiniPlayerSessions.length - 1].id) : undefined);
  if (!active) {
    Object.assign(biliMiniPlayerState, createDefaultState());
    syncOverlayMiniPlayerOpen();
    return;
  }
  Object.assign(biliMiniPlayerState, active.state);
  syncOverlayMiniPlayerOpen();
}

function resolveRuntime(sessionId?: string): SessionRuntime | undefined {
  if (sessionId) {
    return runtimes.get(sessionId);
  }
  if (biliActiveMiniPlayerId.value) {
    const active = runtimes.get(biliActiveMiniPlayerId.value);
    if (active) return active;
  }
  const first = biliMiniPlayerSessions[0];
  return first ? runtimes.get(first.id) : undefined;
}

function findRuntimeByVideo(bvid: string, aid: string): SessionRuntime | undefined {
  for (const session of biliMiniPlayerSessions) {
    if ((bvid && session.bvid === bvid) || (aid && session.aid === aid)) {
      return runtimes.get(session.id);
    }
  }
  return undefined;
}

function makeSessionId(bvid: string, aid: string): string {
  const base = bvid || (aid ? `av${aid}` : `v_${++sessionSeq}`);
  if (!runtimes.has(base)) return base;
  return `${base}_${++sessionSeq}`;
}

function computeNextWindowPosition(existingUncollapsedCount: number): { x: number; y: number } {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const defaultW = vw <= 900 ? 340 : 380;
  const defaultH = 254;
  const baseX = Math.max(20, Math.floor((vw - defaultW) / 2));
  const baseY = Math.max(60, Math.min(100, Math.floor((vh - defaultH) / 3)));

  if (existingUncollapsedCount <= 0) {
    return { x: baseX, y: baseY };
  }

  // Cascade additional floating windows slightly offset so simultaneous players stay visible
  const stepX = 36;
  const stepY = 30;
  const sideStep = Math.ceil(existingUncollapsedCount / 2);
  const direction = existingUncollapsedCount % 2 === 1 ? 1 : -1;
  const maxX = Math.max(20, vw - defaultW - 20);
  const maxY = Math.max(60, vh - defaultH - 24);
  const x = Math.min(maxX, Math.max(20, baseX + direction * sideStep * stepX));
  const y = Math.min(maxY, Math.max(60, baseY + (existingUncollapsedCount % 5) * stepY));
  return { x, y };
}

function createRuntime(bvid: string, aid: string): SessionRuntime {
  const id = makeSessionId(bvid, aid);
  const state = reactive<BiliMiniPlayerState>(createDefaultState(id));
  const machine = new MiniPlayerMachine(false);
  const runtime: SessionRuntime = {
    id,
    state,
    machine,
    playbackSession: new PlaybackSession(),
    cachedObjectUrl: ""
  };

  machine.subscribe((s) => {
    applyMachineSnapshotToState(runtime.state, s);
    if (biliActiveMiniPlayerId.value === runtime.id) {
      syncLegacyActiveProxy();
    }
  });

  runtimes.set(id, runtime);
  biliMiniPlayerSessions.push(state);
  syncOverlayMiniPlayerOpen();
  return runtime;
}

function releaseRuntimeCachedObjectUrl(runtime: SessionRuntime): void {
  if (runtime.cachedObjectUrl) {
    try {
      URL.revokeObjectURL(runtime.cachedObjectUrl);
    } catch {}
    runtime.cachedObjectUrl = "";
  }
}

function notifyToast(text: string, isError = false, sessionState?: BiliMiniPlayerState) {
  const targetState = sessionState || biliMiniPlayerState;
  notifyBili(text, 3200, {
    isError,
    target: { type: "bili-video", bvid: targetState.bvid, aid: targetState.aid }
  });
}

function isBiliStreamExpired(url?: string): boolean {
  if (!url || url.startsWith("blob:")) return false;
  try {
    const deadline = Number(new URL(url).searchParams.get("deadline") || 0);
    return Number.isFinite(deadline) && deadline > 0 && Date.now() / 1000 >= deadline - 120;
  } catch {
    return false;
  }
}

export const BILI_MINI_PLAYER_RESTORE_KEY = "lw_bili_mini_player_sessions_v1";

interface PersistedMiniPlayerSession {
  bvid: string;
  aid: string;
  cid: number | string;
  title: string;
  cover: string;
  author: string;
  authorFace: string;
  currentTime: number;
  playbackRate: number;
  currentQuality: number;
  isMuted: boolean;
  collapsed: boolean;
  x: number;
  y: number;
  baseWidth: number;
  height: number;
  currentPageIndex: number;
  useIframe: boolean;
}

let lastPersistAt = 0;
let unloadBound = false;
let hasRestoredSessions = false;

function buildPersistedSessions(): PersistedMiniPlayerSession[] {
  return biliMiniPlayerSessions
    .filter((s) => s.isOpen && (s.bvid || s.aid))
    .map((s) => ({
      bvid: s.bvid,
      aid: s.aid,
      cid: s.cid,
      title: s.title,
      cover: s.cover,
      author: s.author,
      authorFace: s.authorFace,
      currentTime: Number.isFinite(s.currentTime) ? Math.max(0, s.currentTime) : 0,
      playbackRate: Number.isFinite(s.playbackRate) ? s.playbackRate : 1,
      currentQuality: Number(s.currentQuality || 64),
      isMuted: Boolean(s.isMuted),
      collapsed: Boolean(s.collapsed),
      x: Math.round(s.x || 0),
      y: Math.round(s.y || 0),
      baseWidth: Math.round(s.baseWidth || 0),
      height: Math.round(s.height || 0),
      currentPageIndex: Math.max(0, s.currentPageIndex || 0),
      useIframe: Boolean(s.useIframe),
    }));
}

function persistSessions(force = false): void {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return;
  const now = Date.now();
  if (!force && now - lastPersistAt < 900) return;
  lastPersistAt = now;
  try {
    const list = buildPersistedSessions();
    if (!list.length) {
      localStorage.removeItem(BILI_MINI_PLAYER_RESTORE_KEY);
    } else {
      localStorage.setItem(BILI_MINI_PLAYER_RESTORE_KEY, JSON.stringify(list));
    }
  } catch {}
}

function ensureUnloadListeners(): void {
  if (unloadBound || typeof window === "undefined") return;
  const flush = () => persistSessions(true);
  window.addEventListener("pagehide", flush);
  window.addEventListener("beforeunload", flush);
  unloadBound = true;
}

export const biliMiniPlayerController = {
  get state() {
    return resolveRuntime()?.state || biliMiniPlayerState;
  },

  get sessions() {
    return biliMiniPlayerSessions;
  },

  get activeId() {
    return biliActiveMiniPlayerId.value;
  },

  get machine() {
    return resolveRuntime()?.machine || miniPlayerMachine;
  },

  getSession(sessionId?: string): BiliMiniPlayerState | undefined {
    return resolveRuntime(sessionId)?.state;
  },

  forSession(sessionId: string) {
    return {
      play: () => this.play(sessionId),
      pause: () => this.pause(sessionId),
      bringToFront: () => this.bringToFront(sessionId),
      toggleCollapse: (collapsed?: boolean) => this.toggleCollapse(collapsed, sessionId),
      toggleMute: (muted?: boolean) => this.toggleMute(sessionId, muted),
      close: () => this.close(sessionId),
      toggleEpisodes: (open?: boolean) => this.toggleEpisodes(open, sessionId),
      toggleDesc: (open?: boolean) => this.toggleDesc(open, sessionId),
      toggleComments: (open?: boolean) => this.toggleComments(open, sessionId),
      toggleDanmakuEnabled: (enabled?: boolean) => this.toggleDanmakuEnabled(enabled, sessionId),
      setPlaybackRate: (rate: number) => this.setPlaybackRate(rate, sessionId),
      switchEpisode: (index: number) => this.switchEpisode(index, sessionId),
      switchQuality: (qn: number) => this.switchQuality(qn, sessionId),
      loadDanmaku: (force = false) => this.loadDanmaku(force, sessionId),
      copyDescription: () => this.copyDescription(sessionId),
      loadComments: (reset = false) => this.loadComments(reset, sessionId),
      setCommentsSort: (sort: number) => this.setCommentsSort(sort, sessionId),
      expandSubReplies: (rootRpid: string | number) => this.expandSubReplies(rootRpid, sessionId),
      collapseSubReplies: (rootRpid: string | number) => this.collapseSubReplies(rootRpid, sessionId),
      loadMoreComments: () => this.loadMoreComments(sessionId),
      openCommentComposer: (anchorEl?: HTMLElement | null) =>
        this.openCommentComposer(anchorEl, sessionId),
      reactComment: (rootRpid: string | number, kind: "like" | "hate", subRpid?: string | number) =>
        this.reactComment(rootRpid, kind, subRpid, sessionId),
      replyToComment: (rootRpid: string | number, subRpid?: string | number, anchorEl?: HTMLElement | null) =>
        this.replyToComment(rootRpid, subRpid, anchorEl, sessionId),
      retryCurrentVideo: () => this.retryCurrentVideo(sessionId),
      togglePlayerMode: () => this.togglePlayerMode(sessionId)
    };
  },

  play(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.machine.send({ type: "PLAY" });
  },

  pause(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.machine.send({ type: "PAUSE" });
  },

  bringToFront(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    if (biliActiveMiniPlayerId.value === rt.id && rt.state.zIndex === globalZIndex) return;
    biliActiveMiniPlayerId.value = rt.id;
    rt.state.zIndex = ++globalZIndex;
    syncLegacyActiveProxy();
  },

  /**
   * 同步当前时间到全局镜像，供跨组件字幕弹窗等读取
   */
  syncCurrentTime(sessionId: string, time: number, duration?: number) {
    const rt = runtimes.get(sessionId);
    if (!rt) return;
    rt.state.currentTime = time;
    if (duration !== undefined) {
      rt.state.duration = duration;
    }
    if (biliActiveMiniPlayerId.value === sessionId) {
      biliMiniPlayerState.currentTime = time;
      if (duration !== undefined) {
        biliMiniPlayerState.duration = duration;
      }
    }
    persistSessions(false);
  },

  /**
   * 打开并播放指定视频（支持同时打开多个视频标签并行播放，不替换已打开的其他视频）
   */
  async openVideo(videoPayload: {
    bvid?: string;
    aid?: string | number;
    mid?: string | number;
    title?: string;
    cover?: string;
    author?: string;
    authorFace?: string;
    cid?: number | string;
    url?: string;
    cachedSourceUrl?: string;
    initialTime?: number;
    restoreMeta?: Partial<PersistedMiniPlayerSession>;
  }) {
    ensureUnloadListeners();
    const bvid = videoPayload.bvid || "";
    const aid = videoPayload.aid ? String(videoPayload.aid) : "";
    if (!bvid && !aid) {
      notifyToast("无法播放：缺少视频标识 (BV/AV号)", true);
      return;
    }

    // 若同一视频已经处于打开状态且流未过期，直接唤醒并聚焦到最前端
    let rt = findRuntimeByVideo(bvid, aid);
    if (rt) {
      const hasFreshSource = Boolean((rt.state.videoSrc && !isBiliStreamExpired(rt.state.videoSrc)) || rt.state.iframeSrc);
      if (rt.state.isOpen && !videoPayload.cachedSourceUrl && hasFreshSource && !rt.state.errorMsg) {
        this.bringToFront(rt.id);
        rt.machine.send({ type: "TOGGLE_COLLAPSE", collapsed: false });
        return;
      }
    } else {
      const existingUncollapsedCount = biliMiniPlayerSessions.filter((s) => s.isOpen && !s.collapsed).length;
      rt = createRuntime(bvid, aid);
      const pos = computeNextWindowPosition(existingUncollapsedCount);
      rt.state.x = pos.x;
      rt.state.y = pos.y;
    }

    this.bringToFront(rt.id);

    const signal = rt.playbackSession.start();
    // 仅释放当前会话旧的 Object URL，不影响其它正在播放的视频
    releaseRuntimeCachedObjectUrl(rt);
    rt.machine.send({ type: "OPEN_START" });

    const s = rt.state;
    s.bvid = bvid;
    s.aid = aid;
    s.cid = videoPayload.cid || "";
    s.title = videoPayload.title || bvid || "加载中…";
    s.cover = videoPayload.cover || "";
    s.author = videoPayload.author || "";
    s.authorMid = videoPayload.mid ? String(videoPayload.mid) : "";
    s.authorFace = videoPayload.authorFace || "";
    s.videoSrc = "";
    s.sourceUrls = [];
    s.iframeSrc = "";
    s.useIframe = Boolean(videoPayload.restoreMeta?.useIframe);
    s.currentTime = Number.isFinite(videoPayload.initialTime) && (videoPayload.initialTime || 0) > 0
      ? Number(videoPayload.initialTime)
      : 0;
    if (videoPayload.restoreMeta) {
      const m = videoPayload.restoreMeta;
      if (typeof m.playbackRate === "number" && Number.isFinite(m.playbackRate) && m.playbackRate > 0) {
        s.playbackRate = m.playbackRate;
      }
      if (typeof m.currentQuality === "number" && m.currentQuality > 0) {
        s.currentQuality = m.currentQuality;
      }
      if (typeof m.isMuted === "boolean") s.isMuted = m.isMuted;
      if (typeof m.collapsed === "boolean") s.collapsed = m.collapsed;
      if (typeof m.x === "number" && m.x > 0) s.x = m.x;
      if (typeof m.y === "number" && m.y > 0) s.y = m.y;
      if (typeof m.baseWidth === "number" && m.baseWidth >= 320) s.baseWidth = m.baseWidth;
      if (typeof m.height === "number" && m.height >= 200) s.height = m.height;
    }
    s.pages = [];
    s.currentPageIndex = Math.max(0, videoPayload.restoreMeta?.currentPageIndex || 0);
    persistSessions(true);
    s.comments = [];
    s.commentsPage = 1;
    s.hasMoreComments = false;
    s.totalComments = 0;
    s.danmakuList = [];
    s.danmakuLoading = false;
    syncLegacyActiveProxy();

    if (videoPayload.cachedSourceUrl) {
      rt.cachedObjectUrl = videoPayload.cachedSourceUrl;
      s.videoSrc = rt.cachedObjectUrl;
      rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: true });
      return;
    }

    try {
      const applyEarlyStream = (partial: {
        sources: string[];
        cid: number | string;
        quality: number;
        acceptQuality: number[];
        acceptDescription: string[];
      }) => {
        if (signal.aborted || !partial.sources.length || s.videoSrc) return;
        s.sourceUrls = partial.sources;
        s.videoSrc = partial.sources[0];
        if (partial.cid) s.cid = partial.cid;
        if (partial.acceptQuality?.length) {
          s.qualities = partial.acceptQuality.map((qn, idx) => ({
            qn,
            desc: partial.acceptDescription?.[idx] || getBiliQualityShortLabel(qn)
          }));
        }
        if (partial.quality) s.currentQuality = partial.quality;
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: true });
      };

      const resolveOnce = () => bilibiliService.resolvePlayStream({
        bvid,
        aid,
        cid: videoPayload.cid,
        title: videoPayload.title,
        cover: videoPayload.cover,
        preferredQuality: s.currentQuality
      }, 1, signal, applyEarlyStream);

      let streamResult: Awaited<ReturnType<typeof bilibiliService.resolvePlayStream>>;
      try {
        streamResult = await resolveOnce();
      } catch (firstErr: any) {
        signal.throwIfAborted();
        const isTransient = firstErr?.name === "TimeoutError" || firstErr instanceof TypeError;
        if (!isTransient) throw firstErr;
        streamResult = await resolveOnce();
      }
      signal.throwIfAborted();

      s.title = streamResult.title || videoPayload.title || bvid;
      s.cover = streamResult.poster || videoPayload.cover || "";
      s.author = streamResult.owner || videoPayload.author || "UP主";
      s.authorFace = streamResult.ownerFace || videoPayload.authorFace || "";
      if (streamResult.ownerMid) {
        s.authorMid = String(streamResult.ownerMid);
      }
      s.aid = streamResult.aid ? String(streamResult.aid) : aid;
      s.bvid = streamResult.bvid || bvid;
      s.cid = streamResult.cid || "";
      s.description = streamResult.desc || "";
      s.pubdate = streamResult.pubdate
        ? new Date(streamResult.pubdate * 1000).toLocaleString()
        : "";

      s.pages = streamResult.pages || [];
      s.currentPageIndex = Math.max(0, streamResult.currentPage - 1);
      if (s.bvid) setReadOnlyUiBilibili({ bvid: s.bvid, part: s.currentPageIndex + 1, title: s.title });

      if (streamResult.acceptQuality?.length) {
        s.qualities = streamResult.acceptQuality.map((qn, idx) => ({
          qn,
          desc: streamResult.acceptDescription?.[idx] || getBiliQualityShortLabel(qn)
        }));
      }
      s.currentQuality = streamResult.currentQuality || 64;

      if (streamResult.sources && streamResult.sources.length) {
        if (s.videoSrc !== streamResult.sources[0]) {
          s.sourceUrls = streamResult.sources;
          s.videoSrc = streamResult.sources[0];
        }
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: true });
        afterMediaPlaybackStarts(
          () => (typeof document !== "undefined"
            ? (document.querySelector(`.bili-mini-player[data-session-id="${rt.id}"] video`) as HTMLVideoElement | null)
            : null),
          () => {
            if (signal.aborted) return;
            if (s.danmakuEnabled) {
              void this.loadDanmaku(false, rt.id);
            }
            if (s.commentsOpen && !s.comments.length) {
              void this.loadComments(true, rt.id);
            }
          },
          { signal, fallbackMs: 1200 }
        );
      } else {
        throw new Error("未能获取到直链源");
      }
    } catch (err: any) {
      if (signal.aborted) return;
      const errMsg = err?.message || "未能获取到视频播放流";
      rt.machine.send({ type: "ERROR", message: errMsg });
      notifyToast(`视频加载未完成：${errMsg}`, true, s);
    } finally {
      if (!signal.aborted && rt.machine.isLoading) {
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: false });
      }
      if (biliActiveMiniPlayerId.value === rt.id) {
        syncLegacyActiveProxy();
      }
    }
  },

  /**
   * 重新拉取指定视频
   */
  async retryCurrentVideo(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (s.bvid || s.aid) {
      await this.openVideo({
        bvid: s.bvid,
        aid: s.aid,
        cid: s.cid,
        title: s.title,
        cover: s.cover,
        author: s.author,
        authorFace: s.authorFace
      });
    }
  },

  /**
   * 切换原生 HTML5 与官方 iframe 模式
   */
  togglePlayerMode(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (!s.videoSrc && !s.useIframe) {
      notifyToast("当前视频未获取到原生流，保持内嵌模式", false, s);
      return;
    }
    s.useIframe = !s.useIframe;
    if (s.useIframe && !s.iframeSrc) {
      s.iframeSrc = `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(s.bvid)}&autoplay=1&danmaku=0&high_quality=1`;
    }
    if (biliActiveMiniPlayerId.value === rt.id) {
      syncLegacyActiveProxy();
    }
    notifyToast(s.useIframe ? "已切换至官方嵌入播放模式" : "已切换至原生播放模式", false, s);
  },

  /**
   * 切换选集（分P）
   */
  async switchEpisode(index: number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (index < 0 || index >= s.pages.length) return;
    const targetPage = s.pages[index];
    if (!targetPage) return;

    s.currentPageIndex = index;
    s.cid = targetPage.cid;
    s.videoSrc = "";
    s.sourceUrls = [];
    rt.machine.send({ type: "RELOAD_START" });
    s.danmakuList = [];
    s.danmakuLoading = false;

    const signal = rt.playbackSession.start();
    try {
      const streamInfo = await bilibiliService.fetchPlayStream(
        s.bvid,
        targetPage.cid,
        s.currentQuality,
        signal
      );
      signal.throwIfAborted();
      if (streamInfo.sources?.length) {
        s.sourceUrls = streamInfo.sources;
        s.videoSrc = streamInfo.sources[0];
        s.currentTime = 0;
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: true });
        if (s.danmakuEnabled) {
          afterMediaPlaybackStarts(
            () => (typeof document !== "undefined"
              ? (document.querySelector(`.bili-mini-player[data-session-id="${rt.id}"] video`) as HTMLVideoElement | null)
              : null),
            () => {
              if (!signal.aborted && s.danmakuEnabled) {
                void this.loadDanmaku(false, rt.id);
              }
            },
            { signal, fallbackMs: 1200 }
          );
        }
      } else {
        throw new Error("获取分P视频流失败");
      }
    } catch (err: any) {
      if (signal.aborted) return;
      const errMsg = err?.message || "切换选集失败";
      rt.machine.send({ type: "ERROR", message: errMsg });
      notifyToast(`分P切换失败：${errMsg}`, true, s);
    } finally {
      if (!signal.aborted && rt.machine.isLoading) {
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: false });
      }
    }
  },

  /**
   * 切换清晰度
   */
  async switchQuality(qn: number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    rt.machine.send({ type: "SET_QUALITY_MENU", open: false });
    if (qn === s.currentQuality) return;

    rt.machine.send({ type: "RELOAD_START" });
    const curTime = s.currentTime;

    const signal = rt.playbackSession.start();
    try {
      const streamInfo = await bilibiliService.fetchPlayStream(
        s.bvid,
        s.cid,
        qn,
        signal
      );
      signal.throwIfAborted();
      if (streamInfo.sources?.length) {
        s.sourceUrls = streamInfo.sources;
        s.videoSrc = streamInfo.sources[0];
        s.currentQuality = streamInfo.quality;
        s.currentTime = curTime;
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: true });
        notifyToast(`已切换清晰度为 ${getBiliQualityShortLabel(qn)}`, false, s);
      }
    } catch (err: any) {
      if (signal.aborted) return;
      notifyToast(`清晰度切换失败：${err?.message || "网络异常"}`, true, s);
    } finally {
      if (!signal.aborted && rt.machine.isLoading) {
        rt.machine.send({ type: "STREAM_RESOLVED", isPlaying: false });
      }
    }
  },

  /**
   * 切换倍速
   */
  setPlaybackRate(rate: number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.state.playbackRate = rate;
    rt.machine.send({ type: "SET_SPEED_MENU", open: false });
  },

  /**
   * 折叠 / 展开
   */
  toggleCollapse(collapsed?: boolean, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.machine.send({ type: "TOGGLE_COLLAPSE", collapsed });
    persistSessions(true);
  },

  toggleMute(sessionId?: string, muted?: boolean) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.state.isMuted = typeof muted === "boolean" ? muted : !rt.state.isMuted;
    persistSessions(true);
  },

  /**
   * 关闭指定播放器（不传 sessionId 时关闭当前激活视频；其余正在播放的视频保持不受影响）
   */
  close(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) {
      syncLegacyActiveProxy();
      return;
    }
    rt.playbackSession.cancel();
    releaseRuntimeCachedObjectUrl(rt);
    rt.state.sourceUrls = [];
    rt.state.videoSrc = "";
    rt.machine.send({ type: "CLOSE" });

    runtimes.delete(rt.id);
    const idx = biliMiniPlayerSessions.findIndex((item) => item.id === rt.id);
    if (idx !== -1) {
      biliMiniPlayerSessions.splice(idx, 1);
    }

    if (biliActiveMiniPlayerId.value === rt.id || !runtimes.has(biliActiveMiniPlayerId.value)) {
      let nextActive: BiliMiniPlayerState | undefined;
      for (const candidate of biliMiniPlayerSessions) {
        if (!nextActive || candidate.zIndex > nextActive.zIndex) {
          nextActive = candidate;
        }
      }
      biliActiveMiniPlayerId.value = nextActive?.id || "";
    }
    syncLegacyActiveProxy();
    const activeRt = runtimes.get(biliActiveMiniPlayerId.value);
    if (activeRt?.state.bvid) {
      setReadOnlyUiBilibili({ bvid: activeRt.state.bvid, part: activeRt.state.currentPageIndex + 1, title: activeRt.state.title });
    } else {
      setReadOnlyUiBilibili(null);
    }
    persistSessions(true);
  },

  /**
   * 刷新后自动恢复之前打开的 B 站视频小窗与播放位置
   */
  restoreSessions() {
    if (hasRestoredSessions || typeof window === "undefined" || typeof localStorage === "undefined") return;
    hasRestoredSessions = true;
    ensureUnloadListeners();
    try {
      const raw = localStorage.getItem(BILI_MINI_PLAYER_RESTORE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || !list.length) return;
      for (const item of list as PersistedMiniPlayerSession[]) {
        if (!item || (!item.bvid && !item.aid)) continue;
        void this.openVideo({
          bvid: item.bvid,
          aid: item.aid,
          cid: item.cid,
          title: item.title,
          cover: item.cover,
          author: item.author,
          authorFace: item.authorFace,
          initialTime: item.currentTime,
          restoreMeta: item,
        });
      }
    } catch {}
  },

  /**
   * 关闭所有正在播放的迷你播放器
   */
  closeAll() {
    for (const id of Array.from(runtimes.keys())) {
      this.close(id);
    }
  },

  /**
   * 切换选集抽屉
   */
  toggleEpisodes(open?: boolean, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.machine.send({ type: "TOGGLE_DRAWER", drawer: "episodes", open });
  },

  /**
   * 切换简介抽屉
   */
  toggleDesc(open?: boolean, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    rt.machine.send({ type: "TOGGLE_DRAWER", drawer: "desc", open });
  },

  /**
   * 切换评论抽屉
   */
  toggleComments(open?: boolean, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const next = open !== undefined ? open : !rt.machine.isDrawerOpen("comments");
    rt.machine.send({ type: "TOGGLE_DRAWER", drawer: "comments", open: next });
    if (next && (!rt.state.comments.length || rt.state.commentsLoading)) {
      void this.loadComments(true, rt.id);
    }
  },

  /**
   * 切换弹幕飞屏开关（B站原版体验：点击就开，再点击就关）
   */
  toggleDanmakuEnabled(enabled?: boolean, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    const next = enabled !== undefined ? enabled : !s.danmakuEnabled;
    s.danmakuEnabled = next;
    notifyToast(next ? "已开启弹幕" : "已关闭弹幕", false, s);
    if (next && (!s.danmakuList.length || s.danmakuLoading)) {
      void this.loadDanmaku(false, rt.id);
    }
  },

  /**
   * 加载视频弹幕
   */
  async loadDanmaku(force = false, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (s.danmakuList.length > 0 && !force) return;
    s.danmakuLoading = true;
    try {
      let cid = s.cid;
      if (!cid && s.bvid) {
        const view = await bilibiliService.getVideoView(s.bvid);
        if (view?.cid) {
          cid = view.cid;
          s.cid = cid;
        }
      }
      if (!cid) {
        s.danmakuLoading = false;
        notifyToast("未能获取到当前视频的 cid，暂无法拉取弹幕", true, s);
        return;
      }

      const list = await bilibiliService.getVideoDanmaku(cid);
      s.danmakuList = list;
    } catch (err: any) {
      console.warn("[MiniPlayer] 获取弹幕失败:", err);
    } finally {
      s.danmakuLoading = false;
    }
  },

  /**
   * 复制简介
   */
  async copyDescription(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    const lines = [
      `标题：${s.title}`,
      s.author ? `UP主：${s.author}` : "",
      s.pubdate ? `发布时间：${s.pubdate}` : "",
      s.bvid ? `链接：https://www.bilibili.com/video/${s.bvid}` : "",
      "",
      s.description || "暂无简介"
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      notifyToast("已复制视频简介到剪贴板", false, s);
    } catch {
      notifyToast("复制简介失败", true, s);
    }
  },

  /**
   * 加载视频评论
   */
  async loadComments(reset = false, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (reset) {
      s.commentsPage = 1;
      s.comments = [];
    }
    s.commentsLoading = true;

    try {
      let aid = s.aid;
      if (!aid && s.bvid) {
        const view = await bilibiliService.getVideoView(s.bvid);
        if (view?.aid) {
          aid = String(view.aid);
          s.aid = aid;
        }
      }
      if (!aid) {
        s.commentsLoading = false;
        return;
      }

      const res = await bilibiliService.getVideoComments(
        aid,
        s.commentsPage,
        20,
        s.commentsSort
      );

      const mapped: BiliMiniPlayerComment[] = (res.comments || []).map((c) => {
        const cMid = c.mid ? String(c.mid) : "";
        const cUname = String(c.uname || "").trim();
        const authorMid = s.authorMid ? String(s.authorMid) : "";
        const authorName = String(s.author || "").trim();
        const isUp = Boolean(
          (authorMid && cMid && authorMid === cMid) ||
          (authorName && cUname && authorName === cUname)
        );
        return {
          id: String(c.rpid),
          mid: cMid,
          uname: c.uname,
          avatar: c.avatar,
          message: c.message,
          timeStr: c.timeText,
          likeCount: c.like || 0,
          likeAction: c.action === 1 || c.action === 2 ? c.action : 0,
          replyCount: c.rcount || 0,
          emotes: c.emotes,
          mentions: c.mentions,
          pictures: c.pictures || [],
          isUp,
          isTop: Boolean(c.isTop),
          replies: (c.replies || []).map((r) => ({
            id: String(r.rpid),
            userName: r.uname,
            message: r.message,
            timeStr: r.timeText,
            likeCount: r.like || 0,
            likeAction: r.action === 1 || r.action === 2 ? r.action : 0,
            pictures: r.pictures || [],
            emotes: r.emotes,
            mentions: r.mentions
          }))
        };
      });

      if (reset) {
        s.comments = mapped;
      } else {
        s.comments = [...s.comments, ...mapped];
      }

      s.totalComments = res.total || s.comments.length;
      s.hasMoreComments = res.hasMore;
    } catch (err: any) {
      notifyToast(`评论加载失败：${err?.message || "网络异常"}`, true, s);
    } finally {
      s.commentsLoading = false;
    }
  },

  /**
   * 切换评论排序
   */
  setCommentsSort(sort: number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    if (rt.state.commentsSort === sort) return;
    rt.state.commentsSort = sort;
    void this.loadComments(true, rt.id);
  },

  /**
   * 原地展开或加载更多楼中楼子回复
   */
  async expandSubReplies(rootRpid: string | number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    const comment = s.comments.find((c) => String(c.id) === String(rootRpid));
    if (!comment || comment.subRepliesLoading) return;

    if (!comment.subRepliesPage) comment.subRepliesPage = 1;
    else comment.subRepliesPage++;

    comment.subRepliesLoading = true;
    comment.subRepliesExpanded = true;

    try {
      let aid = s.aid;
      if (!aid && s.bvid) {
        const view = await bilibiliService.getVideoView(s.bvid);
        if (view?.aid) {
          aid = String(view.aid);
          s.aid = aid;
        }
      }
      if (!aid) {
        comment.subRepliesLoading = false;
        return;
      }

      const res = await bilibiliService.getSubReplies(aid, rootRpid, comment.subRepliesPage, 10);
      const newReplies = (res.replies || []).map((r) => ({
        id: String(r.rpid),
        userName: r.uname,
        message: r.message,
        timeStr: r.timeText,
        likeCount: r.like || 0,
        likeAction: r.action === 1 || r.action === 2 ? r.action : 0,
        pictures: r.pictures || [],
        emotes: r.emotes,
        mentions: r.mentions
      }));

      const existingIds = new Set((comment.replies || []).map((r) => String(r.id)));
      const filtered = newReplies.filter((r) => !existingIds.has(String(r.id)));
      comment.replies = [...(comment.replies || []), ...filtered];
      comment.subRepliesHasMore = res.hasMore;
    } catch (err: any) {
      notifyToast(`子回复加载失败：${err?.message || "网络异常"}`, true, s);
    } finally {
      comment.subRepliesLoading = false;
    }
  },

  /**
   * 收起已展开的楼中楼子回复
   */
  collapseSubReplies(rootRpid: string | number, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const comment = rt.state.comments.find((c) => String(c.id) === String(rootRpid));
    if (comment) {
      comment.subRepliesExpanded = false;
    }
  },

  /**
   * 加载更多评论
   */
  loadMoreComments(sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    if (s.commentsLoading || !s.hasMoreComments) return;
    s.commentsPage++;
    void this.loadComments(false, rt.id);
  },

  async reactComment(
    rootRpid: string | number,
    kind: "like" | "hate",
    subRpid?: string | number,
    sessionId?: string
  ) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    const root = s.comments.find((c) => String(c.id) === String(rootRpid));
    if (!root) return;
    const target = subRpid !== undefined
      ? root.replies?.find((r) => String(r.id) === String(subRpid))
      : root;
    await toggleCommentReaction(target, s.aid, kind, (msg) => notifyToast(msg, true, s));
  },

  openCommentComposer(anchorEl?: HTMLElement | null, sessionId?: string) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    biliCommentReplyController.open({
      aid: s.aid,
      bvid: s.bvid,
      anchorEl,
      onSuccess: ({ reply, message }) => {
        const nextId = reply?.rpid ? String(reply.rpid) : `local_${Date.now()}`;
        if (!s.comments.some((item) => String(item.id) === nextId)) {
          const entry: BiliMiniPlayerComment = {
            id: nextId,
            uname: reply?.uname || biliCommentReplyController.state.userName || "我",
            avatar: reply?.avatar || biliCommentReplyController.state.userAvatar || "assets/default-avatar.svg",
            message: reply?.message || message,
            timeStr: reply?.timeText || "刚刚",
            likeCount: reply?.like || 0,
            likeAction: reply?.action || 0,
            replyCount: 0,
            emotes: reply?.emotes,
            mentions: reply?.mentions,
            pictures: reply?.pictures || [],
            replies: []
          };
          s.comments = [entry, ...s.comments];
        }
        s.totalComments = Math.max(0, Number(s.totalComments || 0)) + 1;
      }
    });
  },

  replyToComment(
    rootRpid: string | number,
    subRpid?: string | number,
    anchorEl?: HTMLElement | null,
    sessionId?: string
  ) {
    const rt = resolveRuntime(sessionId);
    if (!rt) return;
    const s = rt.state;
    const root = s.comments.find((c) => String(c.id) === String(rootRpid));
    if (!root) return;
    const sub = subRpid !== undefined
      ? root.replies?.find((r) => String(r.id) === String(subRpid))
      : undefined;
    openCommentReplyDialog({
      aid: s.aid,
      bvid: s.bvid,
      rootComment: root,
      rootUserName: root.uname,
      rootMessage: root.message,
      subReply: sub,
      anchorEl,
      includeSubPictures: true
    });
  }
};
