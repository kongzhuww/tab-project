/**
 * BilibiliService — 现代化 B站数据与媒体流纯数据服务 (Pure TypeScript, Zero DOM)
 * 封装 B站用户状态、自建/合集/追番/稍后再看资源路由、收藏夹树拓扑、视频移动/取消收藏及剧场字幕
 */

import { CancellableWriteQueue } from "../sdk/collections";
import {
  DEFAULT_FOLDER_READ_COOLDOWN_MS,
  FolderCooldownTracker,
  formatFavMoveResource,
  normalizeFavResourceItem,
  normalizeToViewItem,
  parseFavDealResource,
  type BiliFavResourceInput
} from "../bilibili/bili-api-guards";
import {
  fetchBiliAudioStream,
  fetchBiliPlayStream,
  resolveBiliPlayStream,
  type BiliPlaybackDeps,
  type BiliPlayStreamReady,
  type BiliPlayStreamResult,
  type BiliSubtitleCue,
  type BiliSubtitleDetailResult,
  type BiliSubtitleOptions,
  type BiliVideoPage
} from "./bilibili-playback";
import {
  biliMd5,
  WBI_MIXIN_TAB,
  calculateWbiSign,
  parseSrtToPlainText,
  extractSubtitlesFromText,
  getBiliQualityShortLabel,
  getBiliQualityFullLabel
} from "../bilibili/wbi-and-subtitles";
import {
  BilibiliFavoritesTreeManager,
  type BiliFavTreeNode,
  type BiliOrganizerFolderView
} from "../bilibili/favorites-tree-manager";
import {
  parseBiliCommentsPayload,
  parseBiliSubRepliesPayload,
  parseBiliDanmakuXml,
  parseSingleBiliReply,
  type BiliCommentItem,
  type BiliDanmakuItem
} from "../bilibili/comment-and-danmaku-parser";
import { parseCommentEmotePackages, type CommentEmotePackage } from "../bilibili/comment-emotes";

export {
  biliMd5,
  WBI_MIXIN_TAB,
  calculateWbiSign,
  parseSrtToPlainText,
  extractSubtitlesFromText,
  getBiliQualityShortLabel,
  getBiliQualityFullLabel,
  BilibiliFavoritesTreeManager
};
export type {
  BiliCommentItem,
  BiliDanmakuItem,
  BiliFavTreeNode,
  BiliOrganizerFolderView,
  BiliSubtitleCue,
  BiliVideoPage,
  BiliPlayStreamResult,
  BiliSubtitleDetailResult
};

declare const chrome: any;

export interface BiliUserNav {
  isLogin: boolean;
  mid: number;
  uname: string;
  face: string;
  level: number;
}

export interface BiliFolderData {
  id: number | string;
  fid?: number | string;
  mid?: number;
  title: string;
  media_count: number;
  cur_page?: number;
  isCollected?: boolean;
  isSeason?: boolean;
  isOther?: boolean;
  otherType?: string;
  icon?: string;
  cover?: string;
  upper?: {
    mid: number;
    name: string;
    face?: string;
  };
}

export interface BiliVideoData {
  id: number | string;
  aid?: number | string;
  cid?: number | string;
  epId?: number | string;
  seasonId?: number | string;
  type: number;
  resourceType?: number;
  isBangumi?: boolean;
  title: string;
  cover: string;
  intro?: string;
  page?: number;
  duration: number;
  upper?: {
    mid: number;
    name: string;
    face?: string;
  };
  cnt_info?: {
    collect?: number;
    play?: number;
    danmaku?: number;
  };
  link?: string;
  bvid: string;
  fav_time?: number;
}

const BILI_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export class BilibiliService {
  private static instance: BilibiliService;
  private currentUser: BiliUserNav | null = null;
  private readonly writeQueue = new CancellableWriteQueue();
  private wbiKeysCache: { ik: string; sk: string; expire: number } | null = null;
  private readonly folderCooldown = new FolderCooldownTracker();
  public readonly treeManager = BilibiliFavoritesTreeManager.getInstance();

  private constructor() {}

  public static getInstance(): BilibiliService {
    if (!BilibiliService.instance) {
      BilibiliService.instance = new BilibiliService();
    }
    return BilibiliService.instance;
  }

  /**
   * 底层 B站 API 请求器 (携带凭据与跨域支持)
   */
  public async api<T = any>(url: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(url, {
      ...init,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(init.headers || {})
      }
    });

    if (!res.ok) {
      throw Object.assign(new Error(`Bilibili API 请求失败 [${res.status}]: ${res.statusText}`), { status: res.status });
    }

    const json = await res.json();
    if (json.code !== 0 && json.code !== undefined) {
      throw Object.assign(new Error(json.message || json.msg || `Bilibili 接口返回错误码 ${json.code}`), { code: json.code });
    }

    return json.data !== undefined ? json.data : json;
  }

  /**
   * 从 Chrome Cookies 或 document.cookie 中提取 bili_jct (CSRF)
   */
  public async getBiliJct(): Promise<string> {
    if (typeof chrome !== "undefined" && chrome.cookies?.get) {
      try {
        for (const u of ["https://bilibili.com", "https://www.bilibili.com", "https://api.bilibili.com"]) {
          const c = await chrome.cookies.get({ url: u, name: "bili_jct" });
          if (c?.value) return c.value;
        }
      } catch {}
    }
    if (typeof document !== "undefined") {
      const match = document.cookie.match(/(?:^|;\s*)bili_jct=([^;]+)/);
      if (match) return decodeURIComponent(match[1]);
    }
    return "";
  }

  /**
   * 写入限频队列 (默认 650ms 保护间隔；支持在排队等待阶段通过 AbortSignal 取消)
   */
  public enqueueWrite<T>(
    taskFn: () => Promise<T>,
    minInterval = 650,
    options?: { signal?: AbortSignal; onCancelled?: () => T }
  ): Promise<T> {
    return this.writeQueue.enqueue(taskFn, minInterval, options);
  }

  public getFolderReadCooldownRemaining(
    folderId: string | number,
    cooldownMs = DEFAULT_FOLDER_READ_COOLDOWN_MS
  ): number {
    return this.folderCooldown.getRemainingMs(folderId, cooldownMs);
  }

  public async waitForFolderReadCooldown(
    folderId: string | number,
    cooldownMs = DEFAULT_FOLDER_READ_COOLDOWN_MS
  ): Promise<number> {
    return this.folderCooldown.waitIfNeeded(folderId, cooldownMs);
  }

  public resetFolderReadCooldowns(): void {
    this.folderCooldown.reset();
  }

  public formatBiliApiError(code: number, message?: string): string {
    if (code === 11007 || code === -412) return "操作过于频繁，请稍候再试";
    if (code === -101) return "账号未登录或登录态已失效";
    if (code === 11002) return "视频已存在于目标收藏夹";
    if (code === 11003) return "收藏夹不存在或已被删除";
    return message || `B站接口返回错误码 ${code}`;
  }

  /**
   * 获取当前登录用户信息
   */
  public async getUserNav(): Promise<BiliUserNav> {
    const data = await this.api<any>("https://api.bilibili.com/x/web-interface/nav");
    this.currentUser = {
      isLogin: Boolean(data?.isLogin),
      mid: Number(data?.mid || 0),
      uname: String(data?.uname || ""),
      face: String(data?.face || ""),
      level: Number(data?.level_info?.current_level || 0)
    };
    return this.currentUser;
  }

  public getCachedUser(): BiliUserNav | null {
    return this.currentUser;
  }

  /**
   * 获取用户创建的所有收藏夹
   */
  public async getCreatedFolders(upMid?: number): Promise<BiliFolderData[]> {
    let mid = upMid;
    if (!mid) {
      if (!this.currentUser) await this.getUserNav();
      mid = this.currentUser?.mid;
    }
    if (!mid) throw new Error("无法获取 B 站用户 MID，请先登录");

    const data = await this.api<any>(
      `https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=${mid}&type=0`
    );
    return data?.list || [];
  }

  /**
   * 获取用户订阅/收藏的公开收藏夹及合集
   */
  public async getCollectedFolders(pn = 1, ps = 50, upMid?: number): Promise<{ count: number; list: BiliFolderData[] }> {
    let mid = upMid;
    if (!mid) {
      if (!this.currentUser) await this.getUserNav();
      mid = this.currentUser?.mid;
    }
    const data = await this.api<any>(
      `https://api.bilibili.com/x/v3/fav/folder/collected/list?pn=${pn}&ps=${ps}&up_mid=${mid || ""}&platform=web`
    );
    const rawCollected = data?.list || [];
    const list: BiliFolderData[] = rawCollected.map((c: any) => ({
      id: c.id,
      fid: c.fid || c.id,
      title: c.title,
      media_count: Number(c.media_count || 0),
      cover: (c.cover || "").replace(/^http:/, "https:"),
      upper: c.upper || { name: c.owner?.name || "UP主", mid: c.mid },
      isCollected: true,
      isSeason: c.type === 21 || Boolean(c.season),
      type: c.type
    }));
    return {
      count: Number(data?.count || list.length),
      list
    };
  }

  /**
   * 获取系统虚拟收藏夹 (稍后再看、我的追番、播放历史)
   */
  public getOtherFolders(): BiliFolderData[] {
    return [
      {
        id: "__history__",
        fid: "__history__",
        title: "播放历史",
        media_count: 0,
        icon: "📜",
        isOther: true,
        otherType: "history"
      },
      {
        id: "__toview__",
        fid: "__toview__",
        title: "稍后再看",
        media_count: 0,
        icon: "⏱️",
        isOther: true,
        otherType: "toview"
      },
      {
        id: "__bangumi__",
        fid: "__bangumi__",
        title: "我的追番",
        media_count: 0,
        icon: "🎬",
        isOther: true,
        otherType: "bangumi"
      }
    ];
  }

  /**
   * 读取用户最近观看的历史记录
   */
  public async getWatchHistory(pn = 1, ps = 24): Promise<{ medias: BiliVideoData[]; total: number }> {
    const data = await this.api<any>(`https://api.bilibili.com/x/v2/history?pn=${pn}&ps=${ps}`);
    const rawList = Array.isArray(data) ? data : (data?.list || []);
    const medias: BiliVideoData[] = rawList.map((item: any) => ({
      id: item.aid || item.history?.oid || item.id,
      type: 2,
      title: item.title || item.tag_name || "视频记录",
      cover: (item.pic || "").replace(/^http:/, "https:"),
      duration: item.duration || 0,
      upper: item.owner ? { mid: item.owner.mid, name: item.owner.name, face: item.owner.face } : (item.author ? { mid: item.mid || 0, name: item.author, face: "" } : undefined),
      cnt_info: {
        play: item.stat?.view || 0,
        danmaku: item.stat?.danmaku || 0,
        collect: item.stat?.favorite || 0
      },
      bvid: item.bvid || item.history?.bvid || "",
      fav_time: item.view_at || item.progress
    }));
    return { medias, total: Number(data?.total || medias.length) };
  }

  /**
   * 读取稍后再看列表
   */
  public async getToViewVideos(): Promise<{ medias: BiliVideoData[]; total: number }> {
    const data = await this.api<any>("https://api.bilibili.com/x/v2/history/toview");
    const rawList = data?.list || [];
    const medias: BiliVideoData[] = rawList.map((item: any) => normalizeToViewItem(item));
    return { medias, total: Number(data?.count || medias.length) };
  }

  /**
   * 读取我的追番列表
   */
  public async getBangumiFollows(pn = 1, ps = 24, upMid?: number): Promise<{ medias: BiliVideoData[]; total: number }> {
    let targetMid = upMid;
    if (!targetMid) {
      if (!this.currentUser) await this.getUserNav();
      targetMid = this.currentUser?.mid;
    }
    const data = await this.api<any>(
      `https://api.bilibili.com/x/space/bangumi/follow/list?type=1&follow_status=0&pn=${pn}&ps=${ps}&vmid=${targetMid || ""}`
    );
    const rawList = data?.list || [];
    const medias: BiliVideoData[] = rawList.map((item: any) => ({
      id: item.season_id,
      type: 21,
      title: item.title,
      cover: (item.cover || "").replace(/^http:/, "https:"),
      duration: 0,
      upper: { mid: 0, name: item.season_type_name || "番剧", face: "" },
      cnt_info: {
        play: item.stat?.view || 0,
        danmaku: item.stat?.danmaku || 0,
        collect: item.stat?.follow || 0
      },
      link: item.url,
      bvid: item.new_ep?.bvid || "",
      intro: item.evaluate
    }));
    return { medias, total: Number(data?.total || medias.length) };
  }

  /**
   * 读取合集/系列视频
   */
  public async getSeasonVideos(seasonId: string | number, pn = 1, ps = 24): Promise<{ medias: BiliVideoData[]; total: number }> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/space/fav/season/list?season_id=${seasonId}&pn=${pn}&ps=${ps}&platform=web`
    );
    const rawList = data?.medias || [];
    return {
      medias: rawList,
      total: Number(data?.info?.media_count || rawList.length)
    };
  }

  /**
   * 统一分页获取视频资源列表 (自动适配自建/合集/稍后再看/追番)
   */
  public async getFolderVideos(
    mediaId: number | string,
    pn = 1,
    ps = 20,
    order = "mtime",
    keyword = ""
  ): Promise<{ info: any; medias: BiliVideoData[]; hasMore: boolean; total: number }> {
    const idStr = String(mediaId);

    if (idStr === "__history__") {
      const res = await this.getWatchHistory(pn, ps);
      let list = res.medias;
      if (keyword.trim()) {
        const q = keyword.toLowerCase();
        list = list.filter((v) => v.title.toLowerCase().includes(q) || (v.upper?.name && v.upper.name.toLowerCase().includes(q)));
      }
      return {
        info: { title: "播放历史", media_count: res.total },
        medias: list,
        hasMore: pn * ps < res.total,
        total: res.total
      };
    }

    if (idStr === "__toview__") {
      const res = await this.getToViewVideos();
      let list = res.medias;
      if (keyword.trim()) {
        const q = keyword.toLowerCase();
        list = list.filter((v) => v.title.toLowerCase().includes(q) || (v.upper?.name && v.upper.name.toLowerCase().includes(q)));
      }
      return {
        info: { title: "稍后再看", media_count: res.total },
        medias: list.slice((pn - 1) * ps, pn * ps),
        hasMore: pn * ps < list.length,
        total: list.length
      };
    }

    if (idStr === "__bangumi__") {
      const res = await this.getBangumiFollows(pn, ps);
      return {
        info: { title: "我的追番", media_count: res.total },
        medias: res.medias,
        hasMore: pn * ps < res.total,
        total: res.total
      };
    }

    if (idStr.startsWith("season:")) {
      const seasonId = idStr.replace("season:", "");
      const res = await this.getSeasonVideos(seasonId, pn, ps);
      return {
        info: { title: "合集内容", media_count: res.total },
        medias: res.medias,
        hasMore: pn * ps < res.total,
        total: res.total
      };
    }

    // 默认 B站 收藏夹接口
    let url = `https://api.bilibili.com/x/v3/fav/resource/list?media_id=${mediaId}&pn=${pn}&ps=${ps}&order=${order}&platform=web`;
    if (keyword.trim()) {
      url += `&keyword=${encodeURIComponent(keyword.trim())}`;
    }
    const data = await this.api<any>(url);
    const rawMedias: any[] = Array.isArray(data?.medias) ? data.medias : [];
    const medias: BiliVideoData[] = rawMedias.map((item: any) => normalizeFavResourceItem(item));
    const hasMore = Boolean(data?.has_more);
    const total = Number(data?.info?.media_count || medias.length);

    return {
      info: data?.info,
      medias,
      hasMore,
      total
    };
  }

  /**
   * 在 B站 创建新的收藏夹
   */
  public async createRemoteFolder(title: string, privacy = 0): Promise<{ ok: boolean; folder?: any; reason?: string }> {
    const csrf = await this.getBiliJct();
    if (!csrf) return { ok: false, reason: "没有取得 B站 CSRF 登录凭据，请先重新登录 B站" };

    try {
      const body = new URLSearchParams({ title, intro: "", privacy: String(privacy === 0 ? 0 : 1), csrf });
      const response = await fetch("https://api.bilibili.com/x/v3/fav/folder/add", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: body.toString()
      });
      const payload = await response.json().catch(() => ({}));
      if (payload?.code === 0 && payload.data) return { ok: true, folder: payload.data };
      return { ok: false, reason: payload?.message || `B站接口 ${payload?.code ?? response.status}` };
    } catch (error: any) {
      return { ok: false, reason: error?.message || "创建 B站收藏夹失败" };
    }
  }

  /**
   * 移动视频至其他收藏夹 (单项或批量)
   */
  public async moveVideo(
    srcId: string | number,
    tarId: string | number,
    aid: BiliFavResourceInput | BiliFavResourceInput[],
    mid?: number
  ): Promise<{ ok: boolean; code?: number; reason?: string }> {
    return this.enqueueWrite(async () => {
      const csrf = await this.getBiliJct();
      if (!csrf) return { ok: false, reason: "取不到 csrf（bili_jct）" };
      try {
        const resStr = Array.isArray(aid)
          ? aid.map((item) => formatFavMoveResource(item)).join(",")
          : formatFavMoveResource(aid);
        const body = new URLSearchParams({
          src_media_id: String(srcId),
          tar_media_id: String(tarId),
          mid: String(mid || this.currentUser?.mid || ""),
          resources: resStr,
          platform: "web",
          csrf
        });
        const r = await fetch("https://api.bilibili.com/x/v3/fav/resource/move", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          body: body.toString()
        });
        const j = await r.json();
        if (j.code === 0) {
          this.folderCooldown.markMutated([srcId, tarId]);
          return { ok: true };
        }
        return { ok: false, code: j.code, reason: this.formatBiliApiError(j.code, j.message) };
      } catch (e: any) {
        return { ok: false, reason: e.message || "移动视频失败" };
      }
    });
  }

  /**
   * 从收藏夹删除视频 (取消收藏)
   */
  public async deleteVideo(
    fid: string | number,
    aid: BiliFavResourceInput,
    maxRetries = 2,
    options?: { signal?: AbortSignal; onDispatch?: () => void }
  ): Promise<{ ok: boolean; code?: number; reason?: string; cancelled?: boolean }> {
    const resource = parseFavDealResource(aid);
    return this.enqueueWrite(
      async () => {
        let attempt = 0;
        while (true) {
          if (attempt === 0 && options?.signal?.aborted) {
            return { ok: false, cancelled: true };
          }
          attempt++;
          const csrf = await this.getBiliJct();
          if (attempt === 1 && options?.signal?.aborted) {
            return { ok: false, cancelled: true };
          }
          if (!csrf) return { ok: false, reason: "取不到 csrf（bili_jct）" };
          try {
            const body = new URLSearchParams({
              csrf,
              rid: resource.rid,
              type: resource.type,
              add_media_ids: "",
              del_media_ids: String(fid),
              platform: "web"
            });
            if (attempt === 1) {
              if (options?.signal?.aborted) {
                return { ok: false, cancelled: true };
              }
              options?.onDispatch?.();
            }
            const r = await fetch("https://api.bilibili.com/x/v3/fav/resource/deal", {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Accept: "application/json"
              },
              body: body.toString()
            });
            const j = await r.json();
            if (j.code === 0) {
              this.folderCooldown.markMutated([fid]);
              return { ok: true };
            }
            const isFreq = j.code === 11007 || j.code === -412 || /频繁|稍后|频率/.test(j.message || "");
            if (isFreq && attempt <= maxRetries) {
              await new Promise((resolve) => setTimeout(resolve, 850 * attempt));
              continue;
            }
            return { ok: false, code: j.code, reason: this.formatBiliApiError(j.code, j.message) };
          } catch (e: any) {
            if (attempt <= maxRetries) {
              await new Promise((resolve) => setTimeout(resolve, 600));
              continue;
            }
            return { ok: false, reason: e.message };
          }
        }
      },
      650,
      {
        signal: options?.signal,
        onCancelled: () => ({ ok: false, cancelled: true })
      }
    );
  }

  /**
   * 添加视频到收藏夹
   */
  public async addVideoToFavorite(
    tarId: string | number,
    aid: BiliFavResourceInput
  ): Promise<{ ok: boolean; code?: number; reason?: string }> {
    const resource = parseFavDealResource(aid);
    return this.enqueueWrite(async () => {
      const csrf = await this.getBiliJct();
      if (!csrf) return { ok: false, reason: "取不到 csrf（bili_jct）" };
      try {
        const body = new URLSearchParams({
          rid: resource.rid,
          type: resource.type,
          add_media_ids: String(tarId),
          del_media_ids: "",
          platform: "web",
          csrf
        });
        const r = await fetch("https://api.bilibili.com/x/v3/fav/resource/deal", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          body: body.toString()
        });
        const j = await r.json();
        if (j.code === 0) {
          this.folderCooldown.markMutated([tarId]);
          return { ok: true };
        }
        return { ok: false, code: j.code, reason: this.formatBiliApiError(j.code, j.message) };
      } catch (e: any) {
        return { ok: false, reason: e.message };
      }
    });
  }

  /**
   * 获取视频详情与分P信息
   */
  public async getVideoView(bvid: string, signal?: AbortSignal): Promise<any> {
    return this.api<any>(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, { signal });
  }

  /**
   * 获取视频播放流与音频流地址
   */
  public async getPlayUrl(bvid: string, cid: number | string): Promise<any> {
    return this.api<any>(
      `https://api.bilibili.com/x/player/wbi/playurl?bvid=${encodeURIComponent(bvid)}&cid=${cid}&qn=64&fnval=1`
    );
  }

  /**
   * 获取视频外挂字幕或 AI 智能字幕列表
   */
  public async getVideoSubtitles(bvid: string, cid: number | string): Promise<any[]> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/player/v2?bvid=${encodeURIComponent(bvid)}&cid=${cid}`
    );
    return data?.subtitle?.subtitles || [];
  }

  /**
   * 获取并缓存 Wbi 签名密钥
   */
  public async getWbiKeys(signal?: AbortSignal): Promise<{ ik: string; sk: string }> {
    signal?.throwIfAborted();
    const now = Date.now();
    if (this.wbiKeysCache && this.wbiKeysCache.expire > now) {
      return { ik: this.wbiKeysCache.ik, sk: this.wbiKeysCache.sk };
    }
    const nav = await this.api<any>("https://api.bilibili.com/x/web-interface/nav", { signal });
    signal?.throwIfAborted();
    const ik = nav?.wbi_img?.img_url?.split("/").pop()?.split(".")[0] || "";
    const sk = nav?.wbi_img?.sub_url?.split("/").pop()?.split(".")[0] || "";
    if (!ik || !sk) {
      throw new Error("无法获取 B 站 WBI 鉴权密钥");
    }
    this.wbiKeysCache = { ik, sk, expire: now + 3600 * 1000 };
    return { ik, sk };
  }

  private playbackDeps(): BiliPlaybackDeps {
    return {
      api: (url, options) => this.api(url, options),
      getWbiKeys: (signal) => this.getWbiKeys(signal),
      resetWbiKeysCache: () => { this.wbiKeysCache = null; }
    };
  }

  /**
   * 获取指定清晰度的视频/音频直链播放流 (支持逐级清晰度自动降阶重试与 WBI 签名直链备用获取)
   */
  public async fetchPlayStream(
    bvid: string,
    cid: number | string,
    preferredQn = 64,
    parentSignal?: AbortSignal
  ): Promise<{ sources: string[]; quality: number; acceptQuality: number[]; acceptDescription: string[] }> {
    return fetchBiliPlayStream(this.playbackDeps(), bvid, cid, preferredQn, parentSignal);
  }

  /**
   * 获取音频流：优先提取 DASH 纯音频流 (M4A，体积仅 ~3MB，彻底消除视频冗余与限速)，若无纯音频则降级至 360P 流畅视频流 (极小体积保底)
   */
  public async fetchAudioStream(
    bvid: string,
    cid: number | string,
    parentSignal?: AbortSignal
  ): Promise<{ sources: string[]; isPureAudio: boolean }> {
    return fetchBiliAudioStream(this.playbackDeps(), bvid, cid, parentSignal);
  }

  /**
   * 现代化多源视频流与分P信息自洽解析
   */
  public async resolvePlayStream(
    video: {
      bvid?: string;
      aid?: string | number;
      cid?: number | string;
      title?: string;
      cover?: string;
      cachedSourceUrl?: string;
      preferredQuality?: number;
      owner?: string;
      author?: string;
      face?: string;
      ownerFace?: string;
      desc?: string;
      views?: number;
      danmaku?: number;
      likes?: number;
    },
    preferredPage = 1,
    parentSignal?: AbortSignal,
    onStreamReady?: (stream: BiliPlayStreamReady) => void
  ): Promise<BiliPlayStreamResult> {
    return resolveBiliPlayStream(this.playbackDeps(), video, preferredPage, parentSignal, onStreamReady);
  }

  /**
   * 纯数据拉取并深度解析视频字幕轨道 (支持 WBI 签名鉴权与多语言挑选)
   */
  public async fetchVideoSubtitleDetails(
    bvid: string,
    targetCid?: number | string,
    signal?: AbortSignal,
    options?: BiliSubtitleOptions
  ): Promise<BiliSubtitleDetailResult> {
    const { fetchBiliVideoSubtitleDetails } = await import("./bilibili-subtitles");
    signal?.throwIfAborted();
    return fetchBiliVideoSubtitleDetails(this.playbackDeps(), bvid, targetCid, signal, options);
  }

  /**
   * 拉取并解析 B站 JSON 格式字幕流为标准化 Cue 列表
   */
  public async fetchSubtitleCues(subtitleUrl: string): Promise<BiliSubtitleCue[]> {
    const { fetchBiliSubtitleCues } = await import("./bilibili-subtitles");
    return fetchBiliSubtitleCues(subtitleUrl);
  }

  /**
   * 分页获取视频评论区列表
   */
  public async getVideoComments(
    aid: number | string,
    pn = 1,
    ps = 20,
    sort = 2,
    signal?: AbortSignal
  ): Promise<{ comments: BiliCommentItem[]; total: number; hasMore: boolean }> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/v2/reply?type=1&oid=${aid}&pn=${pn}&ps=${ps}&sort=${sort}`,
      { signal }
    );
    return parseBiliCommentsPayload(data, pn, ps);
  }

  /**
   * 分页获取某条根评论下的子回复（楼中楼）
   */
  public async getSubReplies(
    aid: number | string,
    rootRpid: number | string,
    pn = 1,
    ps = 10,
    signal?: AbortSignal
  ): Promise<{ replies: BiliCommentItem[]; total: number; hasMore: boolean }> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/v2/reply/reply?type=1&oid=${aid}&root=${rootRpid}&pn=${pn}&ps=${ps}`,
      { signal }
    );
    return parseBiliSubRepliesPayload(data, pn, ps);
  }

  private emotePackagesPromise: Promise<CommentEmotePackage[]> | null = null;

  /**
   * 获取 B站评论区可用表情包分栏列表（合并内存缓存与在途去重，每次返回独立副本）
   */
  public async getCommentEmotePackages(): Promise<CommentEmotePackage[]> {
    if (!this.emotePackagesPromise) {
      this.emotePackagesPromise = (async () => {
        try {
          const res = await fetch("https://api.bilibili.com/x/emote/user/panel/web?business=reply", {
            credentials: "include"
          });
          const json = await res.json();
          if (json?.code === 0 && Array.isArray(json?.data?.packages)) {
            return parseCommentEmotePackages(json.data.packages);
          }
        } catch {
          // 忽略网络错误，清空 Promise 以便后续重试
        }
        return [];
      })();
    }
    const current = this.emotePackagesPromise;
    const packages = await current;
    if (!packages.length && this.emotePackagesPromise === current) {
      this.emotePackagesPromise = null;
    }
    // 每个调用方拿独立包与条目副本，防止组件 @error="em.failed = true" 污染共享缓存
    return packages.map((pack) => ({
      ...pack,
      emote: pack.emote.map((item) => ({ ...item }))
    }));
  }

  /**
   * 点赞或点踩视频评论
   */
  public async reactToVideoComment(
    aid: number | string,
    rpid: number | string,
    kind: "like" | "hate",
    active: boolean
  ): Promise<{ ok: boolean; reason?: string }> {
    if (!aid || !rpid) {
      return { ok: false, reason: "缺少评论标识" };
    }
    const csrf = await this.getBiliJct();
    if (!csrf) {
      return { ok: false, reason: "未检测到 B站 登录态，请先登录 bilibili.com" };
    }

    const endpoint =
      kind === "like"
        ? "https://api.bilibili.com/x/v2/reply/action"
        : "https://api.bilibili.com/x/v2/reply/hate";
    const body = new URLSearchParams({
      oid: String(aid),
      type: "1",
      rpid: String(rpid),
      action: active ? "1" : "0",
      csrf,
      csrf_token: csrf
    });

    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json"
        },
        body: body.toString()
      });
      const json = await resp.json();
      if (json?.code === 0) {
        return { ok: true };
      }
      return { ok: false, reason: this.formatBiliApiError(Number(json?.code), json?.message) };
    } catch (err: any) {
      return { ok: false, reason: err?.message || "网络异常，操作失败" };
    }
  }

  /**
   * 发表视频评论或楼中楼回复
   */
  public async postVideoComment(params: {
    aid: number | string;
    message: string;
    root?: number | string;
    parent?: number | string;
  }): Promise<{ ok: boolean; reply?: BiliCommentItem; reason?: string }> {
    const trimmed = String(params.message || "").trim();
    if (!trimmed) {
      return { ok: false, reason: "请输入回复内容" };
    }
    if (!params.aid) {
      return { ok: false, reason: "未能识别视频 ID，无法发表评论" };
    }
    const csrf = await this.getBiliJct();
    if (!csrf) {
      return { ok: false, reason: "未检测到 B站 登录态，请先登录 bilibili.com" };
    }

    const body = new URLSearchParams({
      oid: String(params.aid),
      type: "1",
      message: trimmed,
      plat: "1",
      csrf,
      csrf_token: csrf
    });
    if (params.root) body.set("root", String(params.root));
    if (params.parent) body.set("parent", String(params.parent));

    try {
      const resp = await fetch("https://api.bilibili.com/x/v2/reply/add", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json"
        },
        body: body.toString()
      });
      const json = await resp.json();
      if (json?.code === 0) {
        const rawReply = json?.data?.reply;
        return {
          ok: true,
          reply: rawReply ? parseSingleBiliReply(rawReply, false, "我") : undefined
        };
      }
      return { ok: false, reason: this.formatBiliApiError(Number(json?.code), json?.message) };
    } catch (err: any) {
      return { ok: false, reason: err?.message || "网络异常，发送失败" };
    }
  }

  /**
   * 获取视频全量弹幕 XML 并解析为结构化列表
   */
  public async getVideoDanmaku(cid: number | string): Promise<BiliDanmakuItem[]> {
    if (!cid) return [];
    try {
      // 优先从 comment.bilibili.com 请求 XML 格式弹幕，免鉴权且包含完整分段
      const urls = [
        `https://comment.bilibili.com/${cid}.xml`,
        `https://api.bilibili.com/x/v1/dm/list.so?oid=${cid}`
      ];
      let xmlText = "";
      for (const url of urls) {
        try {
          const resp = await fetch(url);
          if (resp.ok) {
            xmlText = await resp.text();
            if (xmlText && xmlText.includes("<d p=")) break;
          }
        } catch (_) {}
      }
      if (!xmlText) return [];

      return parseBiliDanmakuXml(xmlText);
    } catch (err) {
      console.warn("[BiliService] 弹幕解析失败:", err);
      return [];
    }
  }

  /**
   * 格式化毫秒或秒为 mm:ss
   */
  public formatDuration(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }
}

export const bilibiliService = BilibiliService.getInstance();
export const bilibiliFavoritesManager = BilibiliFavoritesTreeManager.getInstance();
