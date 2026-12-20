declare const chrome: any;

import { onBiliMessageAction, updateBiliMessageMeta } from "../bilibili/overlay-state";
import { notificationController } from "../notifications/store";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys, writeExtensionStorage } from "../core/storage-repo";
import { toHttpsUrl } from "../core/url-utils";
import { pluginMarketController } from "../modules/market-store";
import { accountScopeDigest, workspaceRuntime } from "../core/workspace-runtime";
import { pageLifecycle } from "../core/page-lifecycle";
import { taskScheduler } from "../core/task-scheduler";

const BILI_PROFILE_TTL_MS = 5 * 60 * 1000;

export const BILI_PROFILE_CACHE_KEY = "biliProfileCacheV1";
export const BILI_LOCAL_KNOWN_KEY = "biliLocallyKnownMessageIdsV1";
export const BILI_MESSAGE_USER_CACHE_KEY = "biliMessageUserCacheV1";
export const GITHUB_UPDATE_KNOWN_KEY = "githubKnownReleaseVersionsV1";
export const CUSTOM_NEWTAB_AVATAR_KEY = "customNewtabAvatar";
export const BILI_TOAST_KNOWN_KEY = "biliToastKnownCountsV1";

export interface GitHubUpdateItem {
  repository: string;
  version: string;
  known?: boolean;
  [key: string]: any;
}

export interface GitHubUpdateSnapshot {
  updates: GitHubUpdateItem[];
  unread: number;
  tracked: number;
  lastRun: string;
  loading: boolean;
}

export interface BiliProfileData {
  mid: number | string;
  uname: string;
  face: string;
}

export interface BiliUnreadCounts {
  reply?: number;
  at?: number;
  like?: number;
  system?: number;
  private?: number;
}

export class ProfileService {
  private customAvatar: string = "";
  private profile: BiliProfileData | null = null;
  private unread: BiliUnreadCounts = {};
  private locallyKnownIds: Record<string, string[]> = {};
  private userCache: Record<string, any> = {};
  private activeKind: string = "reply";
  private messageRequestId: number = 0;
  private isBiliRefreshing: boolean = false;
  private biliToastKnownCounts: BiliUnreadCounts | null = null;

  private githubUpdates: GitHubUpdateItem[] = [];
  private githubResults: any[] = [];
  private githubLastRun: string = "";
  private githubTracked: number = 0;
  private githubLoading: boolean = false;
  private githubKnownVersions: Record<string, string> = {};
  private githubListeners = new Set<(snapshot: GitHubUpdateSnapshot) => void>();

  private initialized: boolean = false;

  // ---------- GitHub Star Release Updates ----------
  public getGitHubSnapshot(): GitHubUpdateSnapshot {
    const unreadCount = this.githubUpdates.filter(
      (item) => item.repository && item.version && this.githubKnownVersions[item.repository] !== item.version
    ).length;

    return {
      updates: this.githubUpdates.map((item) => ({
        ...item,
        known: this.githubKnownVersions[item.repository] === item.version
      })),
      unread: unreadCount,
      tracked: this.githubTracked,
      lastRun: this.githubLastRun,
      loading: this.githubLoading
    };
  }

  private notifyGitHubListeners(): void {
    const snapshot = this.getGitHubSnapshot();
    for (const listener of this.githubListeners) {
      try {
        listener(snapshot);
      } catch {}
    }
  }

  public subscribeGitHubUpdates(listener: (snapshot: GitHubUpdateSnapshot) => void): () => void {
    this.githubListeners.add(listener);
    listener(this.getGitHubSnapshot());
    return () => this.githubListeners.delete(listener);
  }

  public async acknowledgeGitHubUpdate(item: GitHubUpdateItem): Promise<void> {
    if (!item?.repository || !item?.version) return;
    this.githubKnownVersions[item.repository] = item.version;
    await writeExtensionStorage({ [GITHUB_UPDATE_KNOWN_KEY]: this.githubKnownVersions });
    this.notifyGitHubListeners();
  }

  public async loadGitHubUpdates(force = false): Promise<void> {
    if (this.githubLoading && !force) return;
    this.githubLoading = true;
    this.notifyGitHubListeners();
    try {
      this.githubUpdates = [];
      this.githubResults = [];
      this.githubLastRun = "";
      this.githubTracked = 0;
    } finally {
      this.githubLoading = false;
      this.notifyGitHubListeners();
    }
  }

  // ---------- B站用户资料与消息 ----------
  public getVisibleUnread(): BiliUnreadCounts {
    const visible: BiliUnreadCounts = {};
    let changed = false;
    const kinds: (keyof BiliUnreadCounts)[] = ["reply", "at", "like", "system", "private"];

    kinds.forEach((kind) => {
      const current = Math.max(0, Number(this.unread?.[kind] || 0));
      let knownIds = Array.isArray(this.locallyKnownIds?.[kind]) ? this.locallyKnownIds[kind] : [];
      if (current < knownIds.length) {
        knownIds = [];
        this.locallyKnownIds[kind] = [];
        changed = true;
      }
      visible[kind] = Math.max(0, current - knownIds.length);
    });

    if (changed) {
      void writeExtensionStorage({ [BILI_LOCAL_KNOWN_KEY]: this.locallyKnownIds }).catch(() => {});
    }
    return visible;
  }

  public markKnown(kind: string, id: string, talkerId?: string): void {
    if (!this.locallyKnownIds[kind]) this.locallyKnownIds[kind] = [];
    let updated = false;
    if (id && !this.locallyKnownIds[kind].includes(id)) {
      this.locallyKnownIds[kind].push(id);
      updated = true;
    }
    if (talkerId && !this.locallyKnownIds[kind].includes(talkerId)) {
      this.locallyKnownIds[kind].push(talkerId);
      updated = true;
    }
    if (updated) {
      void writeExtensionStorage({ [BILI_LOCAL_KNOWN_KEY]: this.locallyKnownIds }).catch(() => {});
    }
    this.applyBiliProfile(this.profile, this.unread);
  }

  public markAllKnown(kind: string, ids: string[] = []): void {
    if (!this.locallyKnownIds[kind]) this.locallyKnownIds[kind] = [];
    const set = new Set(this.locallyKnownIds[kind]);
    for (const id of ids) if (id) set.add(id);
    const current = Math.max(0, Number(this.unread?.[kind as keyof BiliUnreadCounts] || 0));
    if (set.size < current) {
      const diff = current - set.size;
      for (let i = 0; i < diff; i++) set.add(`__pad_${Date.now()}_${i}`);
    }
    this.locallyKnownIds[kind] = Array.from(set);
    void writeExtensionStorage({ [BILI_LOCAL_KNOWN_KEY]: this.locallyKnownIds }).catch(() => {});
    this.applyBiliProfile(this.profile, this.unread);
  }

  public applyBiliProfile(profile: BiliProfileData | null, unread: BiliUnreadCounts = {}): void {
    this.profile = profile || null;
    this.unread = unread || {};
    const fallback = "assets/bilibili.svg";
    const avatar = this.customAvatar || toHttpsUrl(profile?.face) || fallback;

    const visibleUnread = this.getVisibleUnread();


    updateBiliMessageMeta({
      userName: profile?.uname || "哔哩哔哩用户",
      userMid: profile?.mid ? String(profile.mid) : "",
      userAvatar: avatar,
      unreadCounts: {
        reply: Number(visibleUnread.reply || 0),
        at: Number(visibleUnread.at || 0),
        like: Number(visibleUnread.like || 0),
        system: Number(visibleUnread.system || 0),
        private: Number(visibleUnread.private || 0)
      }
    });
  }

  private biliSessionEpoch = 0;
  private currentBiliMid: string = "";

  public invalidateBiliAccountSession(): void {
    this.biliSessionEpoch += 1;
    workspaceRuntime.clearScope("bili:");
  }

  public async refreshBiliProfile(signal?: AbortSignal): Promise<void> {
    if (this.isBiliRefreshing) return;
    this.isBiliRefreshing = true;
    const startEpoch = this.biliSessionEpoch;
    const scope = accountScopeDigest(this.currentBiliMid || "bili-cookie");
    const taskKey = `bili:${scope}:${startEpoch}:profile-refresh`;
    try {
      const { result } = await workspaceRuntime.runCoordinatedTask(taskKey, async (sharedSignal) => {
        const navRes = await fetch("https://api.bilibili.com/x/web-interface/nav", { credentials: "include", signal: sharedSignal });
        const nav = await navRes.json();
        if (!nav?.data?.isLogin) throw new Error("未登录");

        const profile: BiliProfileData = {
          mid: nav.data.mid,
          uname: nav.data.uname,
          face: nav.data.face
        };

        const [legacyFeedRes, modernFeedRes, privateRes] = await Promise.allSettled([
          fetch("https://api.bilibili.com/x/msgfeed/unread?build=0&mobi_app=web", { credentials: "include", signal: sharedSignal }).then((r) => r.json()),
          fetch("https://api.vc.bilibili.com/x/im/web/msgfeed/unread", { credentials: "include", signal: sharedSignal }).then((r) => r.json()),
          fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/single_unread", { credentials: "include", signal: sharedSignal }).then((r) => r.json())
        ]);

        const legacyFeed = legacyFeedRes.status === "fulfilled" ? legacyFeedRes.value?.data || {} : {};
        const modernFeed = modernFeedRes.status === "fulfilled" ? modernFeedRes.value?.data || {} : {};
        const privateData = privateRes.status === "fulfilled" ? privateRes.value?.data || {} : {};
        const modernAt = Number(modernFeed.at || 0);
        const modernReply =
          modernFeed.reply != null
            ? Number(modernFeed.reply || 0)
            : Math.max(0, Number(modernFeed.recv_reply || 0) - modernAt);

        const unread: BiliUnreadCounts = {
          reply: Math.max(Number(legacyFeed.reply || 0), modernReply),
          at: Math.max(Number(legacyFeed.at || 0), modernAt),
          like: Math.max(
            Number(legacyFeed.like || legacyFeed.praise || 0),
            Number(modernFeed.like || modernFeed.recv_like || 0)
          ),
          system: Math.max(Number(legacyFeed.sys_msg || legacyFeed.system || 0), Number(modernFeed.sys_msg || 0)),
          private: Number(
            legacyFeed.chat ||
              modernFeed.chat ||
              Number(privateData.follow_unread || 0) +
                Number(privateData.unfollow_unread || 0) +
                Number(privateData.dustbin_push_msg || 0)
          )
        };
        if (this.biliSessionEpoch === startEpoch) {
          this.currentBiliMid = String(profile.mid || "");
          await writeExtensionStorage({ [BILI_PROFILE_CACHE_KEY]: { profile, unread, savedAt: Date.now() } });
        }
        return { profile, unread };
      }, {
        policy: "single-flight",
        signal,
        cooldownMs: 3000,
        shareResultAcrossTabs: true,
        broadcastDomain: "bilibili",
        fallbackOnCooldown: async () => {
          const cached = (await readExtensionStorage([BILI_PROFILE_CACHE_KEY]).catch(() => ({}))) as Record<string, any>;
          const entry = cached?.[BILI_PROFILE_CACHE_KEY];
          if (entry && typeof entry === "object" && entry.profile) {
            return { profile: entry.profile as BiliProfileData, unread: (entry.unread || {}) as BiliUnreadCounts };
          }
          throw new Error("cached bili profile missing");
        }
      });

      if (this.biliSessionEpoch !== startEpoch) return;
      this.applyBiliProfile(result.profile, result.unread);
      this.checkAndNotifyBiliInteractions(result.unread);
    } catch {
      this.applyBiliProfile(null, {});
    } finally {
      this.isBiliRefreshing = false;
    }
  }

  private checkAndNotifyBiliInteractions(currentUnread: BiliUnreadCounts): void {
    if (!currentUnread || typeof currentUnread !== "object") return;
    const current = {
      like: Number(currentUnread.like || 0),
      private: Number(currentUnread.private || 0),
      reply: Number(currentUnread.reply || 0),
      at: Number(currentUnread.at || 0),
      system: Number(currentUnread.system || 0)
    };

    if (this.biliToastKnownCounts === null) {
      this.biliToastKnownCounts = { ...current };
      void writeExtensionStorage({ [BILI_TOAST_KNOWN_KEY]: this.biliToastKnownCounts }).catch(() => {});
      return;
    }

    const diffPrivate = current.private - Number(this.biliToastKnownCounts.private || 0);
    const diffLike = current.like - Number(this.biliToastKnownCounts.like || 0);
    const diffReply = current.reply - Number(this.biliToastKnownCounts.reply || 0);
    const diffAt = current.at - Number(this.biliToastKnownCounts.at || 0);
    const diffSystem = current.system - Number(this.biliToastKnownCounts.system || 0);

    this.biliToastKnownCounts = { ...current };
    void writeExtensionStorage({ [BILI_TOAST_KNOWN_KEY]: this.biliToastKnownCounts }).catch(() => {});

    if (diffPrivate > 0) {
      notificationController.show({
        appType: "bili",
        appName: "哔哩哔哩",
        icon: "assets/bilibili.svg",
        title: diffPrivate > 1 ? `收到 ${diffPrivate} 条新私信` : "收到新的私信",
        subtitle: "B站私信消息",
        message: "有人给你发送了私信，点击查看对话",
        target: { type: "bili-messages" },
        actionLabel: "查看私信",
        showActions: true,
        onClick: () => {
          void import("../bilibili/message-panel-store")
            .then(({ biliMessagePanelController }) => biliMessagePanelController.openPanel())
            .catch((err) => console.error("[ProfileService] open BiliMessagePanel failed:", err));
        }
      });
    }

    if (diffReply > 0) {
      notificationController.show({
        appType: "bili",
        appName: "哔哩哔哩",
        icon: "assets/bilibili.svg",
        title: diffReply > 1 ? `收到 ${diffReply} 条新回复` : "收到新的评论回复",
        subtitle: "评论回复通知",
        message: "有人在评论区回复了你",
        target: { type: "bili-messages" },
        actionLabel: "查看回复",
        showActions: true,
        onClick: () => {
          void import("../bilibili/message-panel-store")
            .then(({ biliMessagePanelController }) => biliMessagePanelController.openPanel())
            .catch((err) => console.error("[ProfileService] open BiliMessagePanel failed:", err));
        }
      });
    }

    if (diffAt > 0) {
      notificationController.show({
        appType: "bili",
        appName: "哔哩哔哩",
        icon: "assets/bilibili.svg",
        title: diffAt > 1 ? `收到 ${diffAt} 次新提及` : "有人 @了你",
        subtitle: "提到我的通知",
        message: "有人在动态或评论中 @了你",
        target: { type: "bili-messages" },
        actionLabel: "查看提及",
        showActions: true,
        onClick: () => {
          void import("../bilibili/message-panel-store")
            .then(({ biliMessagePanelController }) => biliMessagePanelController.openPanel())
            .catch((err) => console.error("[ProfileService] open BiliMessagePanel failed:", err));
        }
      });
    }
  }

  constructor() {
    this.init();
  }

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;

    if (hasExtensionLocalStorage()) {
      void readExtensionStorage([
        BILI_PROFILE_CACHE_KEY,
        BILI_LOCAL_KNOWN_KEY,
        BILI_MESSAGE_USER_CACHE_KEY,
        GITHUB_UPDATE_KNOWN_KEY,
        CUSTOM_NEWTAB_AVATAR_KEY
      ]).then((stored: any) => {
        this.customAvatar = stored[CUSTOM_NEWTAB_AVATAR_KEY] || "";
        this.locallyKnownIds =
          stored[BILI_LOCAL_KNOWN_KEY] && typeof stored[BILI_LOCAL_KNOWN_KEY] === "object"
            ? stored[BILI_LOCAL_KNOWN_KEY]
            : {};
        this.userCache =
          stored[BILI_MESSAGE_USER_CACHE_KEY] && typeof stored[BILI_MESSAGE_USER_CACHE_KEY] === "object"
            ? stored[BILI_MESSAGE_USER_CACHE_KEY]
            : {};
        this.githubKnownVersions =
          stored[GITHUB_UPDATE_KNOWN_KEY] && typeof stored[GITHUB_UPDATE_KNOWN_KEY] === "object"
            ? stored[GITHUB_UPDATE_KNOWN_KEY]
            : {};

        const cached = stored[BILI_PROFILE_CACHE_KEY];
        if (cached?.profile) {
          this.applyBiliProfile(cached.profile, cached.unread || {});
        } else {
          this.applyBiliProfile(null, {});
        }
        const biliEnabled = pluginMarketController.isInstalled("daily-bilibili");
        const cacheFresh = cached?.savedAt && Date.now() - Number(cached.savedAt) < BILI_PROFILE_TTL_MS;
        if (biliEnabled && !cacheFresh) {
          pageLifecycle.registerTimeout("bili-profile-warmup", "profile-service", 1200, () => {
            void taskScheduler.schedule(
              { id: "bili:profile-warmup", concurrencyGroup: "bili-warmup", maxConcurrent: 1, priority: "low", policy: "local-only" },
              () => this.refreshBiliProfile()
            ).catch(() => {});
          });
        }
      }).catch(() => {});

      watchLocalStorageKeys([CUSTOM_NEWTAB_AVATAR_KEY, BILI_LOCAL_KNOWN_KEY], (changes) => {
        if (changes[CUSTOM_NEWTAB_AVATAR_KEY]) {
          this.customAvatar = String(changes[CUSTOM_NEWTAB_AVATAR_KEY].newValue || "");
          this.applyBiliProfile(this.profile, this.unread);
        }
        if (changes[BILI_LOCAL_KNOWN_KEY]) {
          this.locallyKnownIds = (changes[BILI_LOCAL_KNOWN_KEY].newValue as Record<string, string[]>) || {};
          this.applyBiliProfile(this.profile, this.unread);
        }
      });
    }

    onBiliMessageAction((action, payload) => {
      if (action === "mark-known") {
        this.markKnown(payload.kind, payload.id, payload.talkerId);
      } else if (action === "mark-all-known") {
        this.markAllKnown(payload.kind, payload.ids);
      }
    });

    pageLifecycle.registerTimeout("github-updates-warmup", "profile-service", 3500, () => {
      void this.loadGitHubUpdates();
    });
  }
}

export const profileService = new ProfileService();
