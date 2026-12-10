import type { BiliRcmdState, BiliRecentVideo } from "./channel-types";
import type { BiliOrganizerView } from "./bili-favorites-store";
import { formatBiliDuration, formatBiliCompactNumber } from "./channel-format";
import { ReadSessionSlot } from "../core/read-session";
import { toHttpsUrl } from "../core/url-utils";

interface RecommendationDependencies {
  api: <T>(url: string, signal: AbortSignal) => Promise<T>;
  publish: (snapshot: Partial<BiliOrganizerView>) => void;
  scrollToStart: () => void;
}

/** One owner per channel facade. Only explicit user requests start reads. */
export class BiliRecommendations {
  public readonly state: BiliRcmdState = {
    videos: [], page: 1, pageSize: 24, freshIdx: 1,
    loading: false, pendingScroll: false
  };
  private active = false;
  private readonly readSlot = new ReadSessionSlot();
  private pages = new Map<number, { videos: BiliRecentVideo[]; nextFreshIdx: number; pageSize: number }>();

  constructor(private readonly dependencies: RecommendationDependencies) {}

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) this.cancel();
  }

  private cancel(): void {
    this.readSlot.cancel();
    this.state.loading = false;
    this.state.pendingScroll = false;
  }

  public loadRecommendations(reset = false): Promise<void> {
    if (reset) this.pages.clear();
    return this.load(reset ? 1 : this.state.page, reset ? 1 : this.state.freshIdx, false);
  }

  public refresh(): Promise<void> {
    // Latest refresh replaces the old read; counters advance only on success.
    return this.load(this.state.page + 1, this.state.freshIdx + 1, false);
  }

  public goToPage(value: number): Promise<void> {
    // No queued clicks and no mutation of committed pagination while busy.
    if (this.state.loading || !Number.isFinite(value)) return Promise.resolve();
    const page = Math.max(1, Math.floor(value));
    const cached = this.pages.get(page);
    if (cached && cached.pageSize === this.state.pageSize && this.active) {
      Object.assign(this.state, { videos: cached.videos, page, freshIdx: cached.nextFreshIdx, pendingScroll: true });
      this.publishRecommendationSnapshot();
      return Promise.resolve();
    }
    return this.load(page, this.state.freshIdx, true);
  }

  private async load(page: number, freshIdx: number, scroll: boolean): Promise<void> {
    if (!this.active) return;
    const session = this.readSlot.begin({
      timeoutMs: 15000,
      isCurrent: () => this.active,
      onStop: (reason) => {
        if (reason === "timeout") {
          this.state.loading = false;
          this.state.pendingScroll = false;
          if (this.active) {
            this.dependencies.publish({ specialLoading: false, specialError: "推荐加载超时，请手动重试" });
          }
        }
      }
    });
    const signal = session.signal;
    this.state.loading = true;
    this.dependencies.publish({ specialLoading: true, specialError: "" });

    try {
      const targetCount = this.state.pageSize || 24;
      let allItems: any[] = [];
      let curFreshIdx = freshIdx;
      for (let round = 0; round < 3 && allItems.length < targetCount; round++) {
        const params = new URLSearchParams({ ps: String(targetCount), fresh_idx: String(curFreshIdx), fresh_type: "3" });
        let items: any[] = [];
        let primaryError: unknown;
        try {
          const result = await this.dependencies.api<any>(`https://api.bilibili.com/x/web-interface/index/top/feed/rcmd?${params}`, signal);
          if (!Array.isArray(result?.item)) throw new Error("推荐接口返回格式异常");
          items = result.item;
        } catch (error) {
          if (signal.aborted) throw error;
          primaryError = error;
        }
        if (!session.current()) return;
        signal.throwIfAborted();
        if (!items.length && !allItems.length) {
          const popular = await this.dependencies.api<any>(`https://api.bilibili.com/x/web-interface/popular?ps=${targetCount}&pn=${page}`, signal);
          if (!Array.isArray(popular?.list)) throw new Error("热门接口返回格式异常");
          items = popular.list;
        }
        if (!session.current()) return;
        signal.throwIfAborted();
        if (!items.length) {
          if (primaryError) throw primaryError;
          break;
        }
        allItems = allItems.concat(items);
        curFreshIdx++;
      }

      const videos: BiliRecentVideo[] = allItems.slice(0, targetCount).map(it => ({
        bvid: it.bvid || (it.aid ? `av${it.aid}` : ""),
        aid: it.aid || it.id,
        title: it.title || "未命名推荐视频",
        cover: toHttpsUrl(it.pic),
        duration: Number(it.duration || 0),
        play: Number(it.stat?.view || 0),
        upper: it.owner?.name || it.author || "UP主",
        upMid: String(it.owner?.mid || it.mid || ""),
        pubTs: it.pubdate || 0,
        pubTimeDesc: it.pubdate ? new Date(it.pubdate * 1000).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) : "推荐"
      }));
      if (!session.current()) return;
      signal.throwIfAborted();
      this.pages.set(page, { videos, nextFreshIdx: curFreshIdx, pageSize: targetCount });
      Object.assign(this.state, { videos, page, freshIdx: curFreshIdx, pendingScroll: scroll });
      this.publishRecommendationSnapshot();
    } catch (error) {
      if (!session.current()) return;
      this.dependencies.publish({ specialLoading: false, specialError: error instanceof Error ? error.message : "推荐加载失败" });
    } finally {
      if (session.finish()) {
        this.state.loading = false;
        this.state.pendingScroll = false;
        this.dependencies.publish({ specialLoading: false });
      }
    }
  }

  public publishRecommendationSnapshot(): void {
    if (!this.active) return;
    const specialVideos = this.state.videos.map(video => ({
      id: String(video.bvid || video.aid || ""), aid: String(video.aid || ""), bvid: String(video.bvid || ""),
      title: String(video.title || "未命名推荐视频"), cover: toHttpsUrl(video.cover),
      url: video.bvid ? `https://www.bilibili.com/video/${video.bvid}` : "#",
      duration: formatBiliDuration(video.duration), playCount: formatBiliCompactNumber(video.play),
      author: String(video.upper || "UP主"), authorMid: String(video.upMid || ""), authorFace: "",
      favoriteDate: String(video.pubTimeDesc || "推荐"), selected: false, writable: false
    }));
    this.dependencies.publish({
      specialLoading: false, specialError: "", specialTitle: "个性推荐",
      specialSubtitle: "根据您的喜好与全站热门为您推荐",
      specialBadge: `第 ${this.state.page} 批`, specialPage: this.state.page, specialVideos
    });
    if (this.state.pendingScroll) {
      this.state.pendingScroll = false;
      this.dependencies.scrollToStart();
    }
  }
}
