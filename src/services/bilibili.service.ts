/**
 * BilibiliService — 现代化 B站数据与媒体流纯数据服务 (Pure TypeScript, Zero DOM)
 * 封装 B站用户状态、自建/合集/追番/稍后再看资源路由、收藏夹树拓扑、视频移动/取消收藏及剧场字幕
 */

import { playbackDeadline } from "../bilibili/playback-request";
import {
  DEFAULT_FOLDER_READ_COOLDOWN_MS,
  FolderCooldownTracker,
  formatFavMoveResource,
  normalizeFavResourceItem,
  normalizeToViewItem,
  parseFavDealResource,
  validateSubtitleCuesTimeline,
  type BiliFavResourceInput
} from "../bilibili/bili-api-guards";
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
  type BiliCommentItem,
  type BiliDanmakuItem
} from "../bilibili/comment-and-danmaku-parser";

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
  BiliOrganizerFolderView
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

export interface BiliSubtitleCue {
  id?: number | string;
  from: number;
  to: number;
  content: string;
}

export interface BiliVideoPage {
  cid: number | string;
  page: number;
  part: string;
  duration: number;
}

export interface BiliPlayStreamResult {
  title: string;
  poster: string;
  sources: string[];
  aid: number | string | null;
  bvid: string;
  cid: number | string | null;
  owner: string;
  ownerFace: string;
  ownerMid: number | string | null;
  pubdate: number;
  desc: string;
  views: number;
  danmaku: number;
  likes: number;
  currentQuality: number;
  acceptQuality: number[];
  acceptDescription: string[];
  pages: BiliVideoPage[];
  currentPage: number;
  partTitle: string;
  cached?: boolean;
}

export interface BiliSubtitleDetailResult {
  ok: boolean;
  title?: string;
  bodyText?: string;
  headText?: string;
  lineCount?: number;
  cues: BiliSubtitleCue[];
  aid?: number | string;
  desc?: string;
  viewPoints?: any[];
  reason?: string;
}

const BILI_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export class BilibiliService {
  private static instance: BilibiliService;
  private currentUser: BiliUserNav | null = null;
  private writeQueue: Promise<any> = Promise.resolve();
  private lastWriteTime = 0;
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
   * 写入限频队列 (默认 650ms 保护间隔)
   */
  public async enqueueWrite<T>(taskFn: () => Promise<T>, minInterval = 650): Promise<T> {
    const next = async () => {
      const elapsed = Date.now() - this.lastWriteTime;
      if (elapsed < minInterval) {
        await new Promise((r) => setTimeout(r, minInterval - elapsed));
      }
      try {
        const res = await taskFn();
        this.lastWriteTime = Date.now();
        return res;
      } catch (err) {
        this.lastWriteTime = Date.now();
        throw err;
      }
    };
    const resPromise = this.writeQueue.then(next, next);
    this.writeQueue = resPromise.catch(() => {});
    return resPromise;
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
    maxRetries = 2
  ): Promise<{ ok: boolean; code?: number; reason?: string }> {
    const resource = parseFavDealResource(aid);
    return this.enqueueWrite(async () => {
      let attempt = 0;
      while (true) {
        attempt++;
        const csrf = await this.getBiliJct();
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
    });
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

  /**
   * 获取指定清晰度的视频/音频直链播放流 (支持逐级清晰度自动降阶重试与 WBI 签名直链备用获取)
   */
  public async fetchPlayStream(
    bvid: string,
    cid: number | string,
    preferredQn = 64,
    parentSignal?: AbortSignal
  ): Promise<{ sources: string[]; quality: number; acceptQuality: number[]; acceptDescription: string[] }> {
    const deadline = playbackDeadline(parentSignal, 18000);
    const signal = deadline.signal;
    const request = async (url: string) => {
      for (let round = 0; round < 2; round++) {
        signal.throwIfAborted();
        const attempt = playbackDeadline(signal, 6000);
        try {
          return await this.api<any>(url, { signal: attempt.signal });
        } catch (error: any) {
          signal.throwIfAborted();
          const transient = error?.name === "TimeoutError" || error instanceof TypeError;
          if (!transient || round === 1) {
            if ([-352, -403, -101, -111].includes(error?.code) || [403, 412].includes(error?.status)) {
              this.wbiKeysCache = null;
            }
            throw error;
          }
        } finally {
          attempt.dispose();
        }
      }
    };
    const shouldStop = (error: any) => {
      signal.throwIfAborted();
      if ([401, 403, 412, 429].includes(error?.status) || [-101, -111, -352, -412].includes(error?.code)) {
        this.wbiKeysCache = null;
        throw error;
      }
      if (error?.name === "AbortError") throw error;
    };
    try {
      signal.throwIfAborted();
      const qnQueue = Array.from(new Set([preferredQn, 64, 32, 16]));
      let lastData: any = null;
      let validSources: string[] = [];
      let resolvedQuality = preferredQn;

      const extractSources = (data: any): string[] => {
        if (!data) return [];
        const durl = Array.isArray(data.durl) ? data.durl : (Array.isArray(data.result?.durl) ? data.result.durl : []);
        const urls: string[] = [];
        // Later durl entries are sequential segments, not mirror URLs for the first segment.
        for (const item of durl.slice(0, 1)) {
          if (item?.url) urls.push(String(item.url));
          if (Array.isArray(item?.backup_url)) {
            for (const b of item.backup_url) {
              if (b) urls.push(String(b));
            }
          }
        }
        return Array.from(new Set(urls.filter(Boolean).map((u) => u.replace(/^http:/, "https:"))))
          .filter(u => { try { const url = new URL(u); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; } });
      };

      // 1. 常规接口尝试 (逐级清晰度重试，禁用 fourk 避免权限阻断)
      for (const qn of qnQueue) {
        try {
          const idParam = bvid ? `bvid=${encodeURIComponent(bvid)}` : "";
          const play = await request(
            `https://api.bilibili.com/x/player/playurl?${idParam}&cid=${cid}&qn=${qn}&fnval=1&fourk=0&platform=html5&high_quality=1`
          );
          const sources = extractSources(play);
          if (sources.length > 0) {
            lastData = play;
            validSources = sources;
            resolvedQuality = Number(play?.quality || qn);
            break;
          }
        } catch (error) {
          shouldStop(error);
          // 继续下一清晰度重试
        }
      }

      // 2. 如果常规 playurl 未能提取到直链，尝试使用 WBI 签名请求
      if (!validSources.length) {
        for (const qn of Array.from(new Set([preferredQn, 64, 32]))) {
          try {
            const signing = playbackDeadline(signal, 5000);
            let keys: { ik: string; sk: string };
            try { keys = await this.getWbiKeys(signing.signal); }
            finally { signing.dispose(); }
            const { ik, sk } = keys;
            const params: Record<string, any> = { cid, qn, fnval: 1, fourk: 0 };
            if (bvid) params.bvid = bvid;
            const { signedQuery } = calculateWbiSign(params, ik, sk);
            const wbiPlay = await request(
              `https://api.bilibili.com/x/player/wbi/playurl?${signedQuery}`
            );
            const sources = extractSources(wbiPlay);
            if (sources.length > 0) {
              lastData = wbiPlay;
              validSources = sources;
              resolvedQuality = Number(wbiPlay?.quality || qn);
              break;
            }
          } catch (error) {
            shouldStop(error);
            // 忽略并继续
          }
        }
      }

      if (!validSources.length) {
        throw new Error("未能获取到有效视频直链播放流");
      }

      return {
        sources: validSources,
        quality: resolvedQuality,
        acceptQuality: lastData?.accept_quality || [80, 64, 32, 16],
        acceptDescription: lastData?.accept_description || ["1080P 高清", "720P 高清", "480P 清晰", "360P 流畅"]
      };
    } finally { deadline.dispose(); }
  }

  /**
   * 获取音频流：优先提取 DASH 纯音频流 (M4A，体积仅 ~3MB，彻底消除视频冗余与限速)，若无纯音频则降级至 360P 流畅视频流 (极小体积保底)
   */
  public async fetchAudioStream(
    bvid: string,
    cid: number | string,
    parentSignal?: AbortSignal
  ): Promise<{ sources: string[]; isPureAudio: boolean }> {
    const deadline = playbackDeadline(parentSignal, 18000);
    const signal = deadline.signal;
    const request = async (url: string) => {
      for (let round = 0; round < 2; round++) {
        signal.throwIfAborted();
        const attempt = playbackDeadline(signal, 6000);
        try {
          return await this.api<any>(url, { signal: attempt.signal });
        } catch (error: any) {
          signal.throwIfAborted();
          const transient = error?.name === "TimeoutError" || error instanceof TypeError;
          if (!transient || round === 1) {
            if ([-352, -403, -101, -111].includes(error?.code) || [403, 412].includes(error?.status)) {
              this.wbiKeysCache = null;
            }
            throw error;
          }
        } finally {
          attempt.dispose();
        }
      }
    };
    const shouldStop = (error: any) => {
      signal.throwIfAborted();
      if ([401, 403, 412, 429].includes(error?.status) || [-101, -111, -352, -412].includes(error?.code)) {
        this.wbiKeysCache = null;
        throw error;
      }
      if (error?.name === "AbortError") throw error;
    };

    const extractDashAudio = (data: any): string[] => {
      const dash = data?.dash || data?.result?.dash;
      const audioList = Array.isArray(dash?.audio) ? dash.audio : [];
      if (!audioList.length) return [];
      const sorted = [...audioList].sort((a, b) => Number(b?.id || 0) - Number(a?.id || 0));
      const urls: string[] = [];
      for (const item of sorted) {
        if (item?.baseUrl) urls.push(String(item.baseUrl));
        if (item?.base_url) urls.push(String(item.base_url));
        if (Array.isArray(item?.backupUrl)) {
          for (const b of item.backupUrl) if (b) urls.push(String(b));
        }
        if (Array.isArray(item?.backup_url)) {
          for (const b of item.backup_url) if (b) urls.push(String(b));
        }
      }
      return Array.from(new Set(urls.filter(Boolean).map((u) => u.replace(/^http:/, "https:"))))
        .filter((u) => {
          try {
            const url = new URL(u);
            return url.protocol === "https:" && !url.username && !url.password;
          } catch { return false; }
        });
    };

    try {
      signal.throwIfAborted();
      // 1. 尝试常规 playurl 获取 DASH 纯音频 (fnval=16)
      try {
        const idParam = bvid ? `bvid=${encodeURIComponent(bvid)}` : "";
        const play = await request(
          `https://api.bilibili.com/x/player/playurl?${idParam}&cid=${cid}&qn=16&fnval=16&fourk=0&platform=html5`
        );
        const dashSources = extractDashAudio(play);
        if (dashSources.length > 0) {
          return { sources: dashSources, isPureAudio: true };
        }
      } catch (error) {
        shouldStop(error);
      }

      // 2. 尝试 WBI 签名请求 DASH 纯音频 (fnval=16)
      try {
        const signing = playbackDeadline(signal, 5000);
        let keys: { ik: string; sk: string };
        try { keys = await this.getWbiKeys(signing.signal); }
        finally { signing.dispose(); }
        const { ik, sk } = keys;
        const params: Record<string, any> = { cid, qn: 16, fnval: 16, fourk: 0 };
        if (bvid) params.bvid = bvid;
        const { signedQuery } = calculateWbiSign(params, ik, sk);
        const wbiPlay = await request(`https://api.bilibili.com/x/player/wbi/playurl?${signedQuery}`);
        const dashSources = extractDashAudio(wbiPlay);
        if (dashSources.length > 0) {
          return { sources: dashSources, isPureAudio: true };
        }
      } catch (error) {
        shouldStop(error);
      }

      // 3. 降级：DASH 纯音频不可用时，获取 360P / 480P MP4 视频流（~5-8MB 最小开销保底）
      const stream = await this.fetchPlayStream(bvid, cid, 16, signal);
      return { sources: stream.sources, isPureAudio: false };
    } finally {
      deadline.dispose();
    }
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
    parentSignal?: AbortSignal
  ): Promise<BiliPlayStreamResult> {
    if (video.cachedSourceUrl) {
      return {
        title: video.title || video.bvid || "本地缓存视频",
        poster: video.cover || "",
        sources: [video.cachedSourceUrl],
        aid: video.aid || null,
        bvid: video.bvid || "",
        cid: null,
        cached: true,
        owner: video.owner || video.author || "UP主",
        ownerFace: video.ownerFace || video.face || "",
        ownerMid: null,
        pubdate: 0,
        desc: video.desc || "本地缓存视频",
        views: video.views || 0,
        danmaku: video.danmaku || 0,
        likes: video.likes || 0,
        currentQuality: 0,
        acceptQuality: [],
        acceptDescription: [],
        pages: [],
        currentPage: 1,
        partTitle: ""
      };
    }

    // 规范化 BV/AV 标识：只有 "BV" 开头的才是有效 bvid，其余走 aid 路径
    const rawBvid = String(video.bvid || "").trim();
    const rawAid = String(video.aid || "").trim();
    const cleanBvid = rawBvid.startsWith("BV") ? rawBvid : "";
    const cleanAid = rawAid.replace(/^av/i, "") || (!rawBvid.startsWith("BV") ? rawBvid.replace(/^av/i, "") : "");
    const queryParam = cleanBvid ? `bvid=${encodeURIComponent(cleanBvid)}` : `aid=${encodeURIComponent(cleanAid)}`;
    const deadline = playbackDeadline(parentSignal, 20000);
    const signal = deadline.signal;
    try {
      signal.throwIfAborted();
      const early = video.cid && cleanBvid && preferredPage === 1
        ? this.fetchPlayStream(cleanBvid, video.cid, Number(video.preferredQuality || 64), signal)
            .then(value => ({ value, error: null }), error => ({ value: null, error }))
        : null;
      let data: any = null;
      try {
        const details = playbackDeadline(signal, 6000);
        try { data = await this.api<any>(`https://api.bilibili.com/x/web-interface/view?${queryParam}`, { signal: details.signal }); }
        finally { details.dispose(); }
      } catch {
        signal.throwIfAborted();
        // A supplied CID remains usable if optional metadata fails.
      }

      const resolvedBvid = data?.bvid || "";
      const bvid = resolvedBvid.startsWith("BV") ? resolvedBvid : (cleanBvid || "");
      const rawPages: any[] = Array.isArray(data?.pages) ? data.pages : [];
      const pages: BiliVideoPage[] = rawPages.map((p: any) => ({
        cid: p.cid,
        page: p.page,
        part: p.part || `第${p.page}集`,
        duration: p.duration || 0
      }));

      const targetPageIdx = pages.findIndex((p) => p.page === preferredPage);
      const activePageObj = targetPageIdx >= 0 ? pages[targetPageIdx] : (pages[0] || null);
      const activeCid = activePageObj?.cid || data?.cid || video.cid;
      if (!activeCid) {
        throw new Error("无法获取视频 CID 标识");
      }

      const initialQn = Number(video.preferredQuality || 64);
      const earlyResult = early && String(activeCid) === String(video.cid) ? await early : null;
      signal.throwIfAborted();
      const streamInfo = earlyResult && String(activeCid) === String(video.cid)
        ? earlyResult.value || (() => { throw earlyResult.error; })()
        : await this.fetchPlayStream(bvid, activeCid, initialQn, signal);

      return {
        title: data?.title || video.title || bvid,
        poster: String(data?.pic || video.cover || "").replace(/^http:/, "https:"),
        sources: streamInfo.sources,
        aid: data?.aid || video.aid || null,
        bvid,
        cid: activeCid || null,
        owner: data?.owner?.name || video.owner || video.author || "UP主",
        ownerFace: data?.owner?.face ? String(data.owner.face).replace(/^http:/, "https:") : (video.ownerFace || video.face || ""),
        ownerMid: data?.owner?.mid || null,
        pubdate: data?.pubdate || 0,
        desc: data?.desc || video.desc || "暂无简介",
        views: data?.stat?.view || video.views || 0,
        danmaku: data?.stat?.danmaku || video.danmaku || 0,
        likes: data?.stat?.like || video.likes || 0,
        currentQuality: streamInfo.quality,
        acceptQuality: streamInfo.acceptQuality,
        acceptDescription: streamInfo.acceptDescription,
        pages,
        currentPage: activePageObj?.page || 1,
        partTitle: activePageObj?.part || ""
      };
    } finally { deadline.dispose(); }
  }

  /**
   * 纯数据拉取并深度解析视频字幕轨道 (支持 WBI 签名鉴权与多语言挑选)
   */
  public async fetchVideoSubtitleDetails(
    bvid: string,
    targetCid?: number | string,
    signal?: AbortSignal
  ): Promise<BiliSubtitleDetailResult> {
    signal?.throwIfAborted();
    const view = await this.api<any>(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`, { signal });
    signal?.throwIfAborted();
    if (signal && !view?.cid) throw new Error("无法读取视频详情，请重试");
    if (!view?.cid) return { ok: false, reason: "视频不存在或未登录", cues: [] };
    const rawPages = Array.isArray(view?.pages) ? view.pages : [];
    const cid = targetCid || view.cid;
    const activePageObj = rawPages.find((p: any) => String(p.cid) === String(cid)) || rawPages[0] || null;
    const partTitle = targetCid && activePageObj?.part ? ` · P${activePageObj.page} ${activePageObj.part}` : "";
    const expectedDurationSec = Number(activePageObj?.duration || view?.duration || 0);

    const { ik, sk } = await this.getWbiKeys(signal);
    signal?.throwIfAborted();
    const { signedQuery } = calculateWbiSign({ bvid, cid }, ik, sk);
    const pj = await this.api<any>(`https://api.bilibili.com/x/player/wbi/v2?${signedQuery}`, { signal });
    signal?.throwIfAborted();
    if (signal && !Array.isArray(pj?.subtitle?.subtitles)) throw new Error("字幕轨道返回异常或当前账号无权读取");
    const subs: any[] = pj?.subtitle?.subtitles || [];
    if (!subs.length) {
      return { ok: false, reason: `该视频${partTitle ? "（" + partTitle.trim() + "）" : ""}没有可用字幕`, cues: [] };
    }

    const pick = subs.find((s: any) => /zh|中文|汉语|漢語/i.test((s.lan || "") + " " + (s.lan_doc || ""))) || subs[0];
    const rawUrl = pick.subtitle_url || "";
    const subUrl = rawUrl.startsWith("//") ? `https:${rawUrl}` : (rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);

    const subR = await fetch(subUrl, { signal, credentials: "include", headers: { Accept: "application/json" } });
    if (!subR.ok) throw new Error(`字幕获取失败: ${subR.status}`);
    const subBuf = await subR.arrayBuffer();
    signal?.throwIfAborted();
    let subJ: any;
    try {
      subJ = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(subBuf));
    } catch {
      try {
        subJ = JSON.parse(new TextDecoder("gb18030").decode(subBuf));
      } catch {
        subJ = JSON.parse(new TextDecoder("big5").decode(subBuf));
      }
    }

    if (signal && !Array.isArray(subJ?.body)) throw new Error("字幕正文格式异常");
    const body: any[] = subJ?.body || [];
    const cues: BiliSubtitleCue[] = body.map((item: any, idx: number) => ({
      id: `${item.from || 0}_${idx}`,
      from: Number(item.from || 0),
      to: Number(item.to || item.from || 0),
      content: String(item.content || "").trim()
    })).filter((c) => c.content);

    const timelineCheck = validateSubtitleCuesTimeline(cues, expectedDurationSec);
    if (!timelineCheck.valid) {
      return { ok: false, reason: timelineCheck.reason || "字幕时间轴异常，已拦截", cues: [] };
    }

    const fullTitle = (view.title || bvid) + partTitle;
    const meta: string[] = [];
    meta.push("标题：" + fullTitle);
    meta.push("字幕轨道：" + subs.map((s: any) => s.lan_doc || s.lan || "未知").join(" / ") + "（已选：" + (pick.lan_doc || pick.lan || "默认") + "）");
    if (view.owner?.name) meta.push("UP主：" + view.owner.name);
    if (view.pubdate) {
      const d = new Date(view.pubdate * 1000);
      meta.push(`发布时间：${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
    meta.push("链接：https://www.bilibili.com/video/" + bvid + (activePageObj?.page ? `?p=${activePageObj.page}` : ""));

    const bodyText = cues.map((c) => c.content).join("\r\n");
    const headText = meta.join("\r\n") + "\r\n\r\n———— 字幕正文 ————\r\n\r\n";

    return {
      ok: true,
      title: fullTitle,
      bodyText,
      headText,
      lineCount: cues.length,
      cues,
      aid: view.aid,
      desc: view.desc || "",
      viewPoints: Array.isArray(pj?.view_points) ? pj.view_points : []
    };
  }

  /**
   * 拉取并解析 B站 JSON 格式字幕流为标准化 Cue 列表
   */
  public async fetchSubtitleCues(subtitleUrl: string): Promise<BiliSubtitleCue[]> {
    if (!subtitleUrl) return [];
    const targetUrl = subtitleUrl.startsWith("//") ? `https:${subtitleUrl}` : subtitleUrl;
    const res = await fetch(targetUrl);
    if (!res.ok) throw new Error(`字幕获取失败: ${res.statusText}`);
    const json = await res.json();
    const body = json.body || [];
    return body.map((item: any) => ({
      from: Number(item.from || 0),
      to: Number(item.to || 0),
      content: String(item.content || "").trim()
    }));
  }

  /**
   * 分页获取视频评论区列表
   */
  public async getVideoComments(
    aid: number | string,
    pn = 1,
    ps = 20,
    sort = 2
  ): Promise<{ comments: BiliCommentItem[]; total: number; hasMore: boolean }> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/v2/reply?type=1&oid=${aid}&pn=${pn}&ps=${ps}&sort=${sort}`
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
    ps = 10
  ): Promise<{ replies: BiliCommentItem[]; total: number; hasMore: boolean }> {
    const data = await this.api<any>(
      `https://api.bilibili.com/x/v2/reply/reply?type=1&oid=${aid}&root=${rootRpid}&pn=${pn}&ps=${ps}`
    );
    return parseBiliSubRepliesPayload(data, pn, ps);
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
