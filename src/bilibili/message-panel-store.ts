import { reactive, computed } from "vue";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { bilibiliService } from "../services/bilibili.service";
import {
  biliMessageActionHandlers,
  biliMessageMeta,
  biliOverlayState,
  onBiliMessageAction,
  type BiliMessageAction,
  type BiliMessageActionHandler,
  type BiliMessageKind
} from "./overlay-state";
import {
  buildBiliReplyTarget,
  formatBiliDateTime,
  generateBiliDevId,
  KNOWN_BILI_SYSTEM_ACCOUNTS,
  normalizeHttpsUrl,
  parseBiliPrivateMessage,
  resolveBiliSessionIdentity,
  type BiliCommentReplyTarget,
  type BiliPrivateThreadMessage
} from "./message-center-utils";

export const BILI_LOCAL_KNOWN_KEY = "biliLocallyKnownMessageIdsV1";

export type {
  BiliCommentReplyTarget,
  BiliPrivateThreadMessage,
  BiliPrivateShareCard,
  BiliPrivateNoticeCard
} from "./message-center-utils";

export interface BiliMessageItem {
  id: string;
  title: string;
  actionText?: string;
  content?: string;
  time?: string;
  avatar?: string;
  secondaryAvatar?: string;
  url?: string;
  isKnown: boolean;
  image?: string;
  talkerId?: string;
  sessionType?: number;
  ackSeqno?: number | string;
  isSystemSession?: boolean;
  replyTarget?: BiliCommentReplyTarget;
  liked?: boolean;
  quoteContent?: string;
  rightQuote?: string;
  rightThumb?: string;
  sourceTitle?: string;
}

export type { BiliMessageKind, BiliMessageAction, BiliMessageActionHandler } from "./overlay-state";

export interface BiliPrivateThreadState {
  loading: boolean;
  error: string;
  messages: BiliPrivateThreadMessage[];
}

export interface BiliMessagePanelState {
  isOpen: boolean;
  loading: boolean;
  userAvatar: string;
  userName: string;
  userMid: string;
  activeKind: BiliMessageKind;
  preferredTalkerId: string;
  unreadCounts: Record<BiliMessageKind, number>;
  items: BiliMessageItem[];
  emptyText: string;
  privateThreads: Record<string, BiliPrivateThreadState>;
}

export const biliMessagePanelState = reactive<BiliMessagePanelState>({
  isOpen: computed({
    get: () => biliOverlayState.messagePanelOpen,
    set: (v: boolean) => { biliOverlayState.messagePanelOpen = v; }
  }) as unknown as boolean,
  loading: false,
  userAvatar: computed({
    get: () => biliMessageMeta.userAvatar,
    set: (v: string) => { biliMessageMeta.userAvatar = v; }
  }) as unknown as string,
  userName: computed({
    get: () => biliMessageMeta.userName,
    set: (v: string) => { biliMessageMeta.userName = v; }
  }) as unknown as string,
  userMid: computed({
    get: () => biliMessageMeta.userMid,
    set: (v: string) => { biliMessageMeta.userMid = v; }
  }) as unknown as string,
  activeKind: "reply",
  preferredTalkerId: "",
  unreadCounts: computed({
    get: () => biliMessageMeta.unreadCounts,
    set: (v: Record<BiliMessageKind, number>) => {
      Object.assign(biliMessageMeta.unreadCounts, v);
    }
  }) as unknown as Record<BiliMessageKind, number>,
  items: [],
  emptyText: "",
  privateThreads: {}
});

export const unreadTotal = computed(() => {
  const c = biliMessagePanelState.unreadCounts;
  return (c.reply || 0) + (c.at || 0) + (c.like || 0) + (c.system || 0) + (c.private || 0);
});

export async function getStoredKnownIds(): Promise<Record<string, string[]>> {
  if (hasExtensionLocalStorage()) {
    try {
      const data = await readExtensionStorage([BILI_LOCAL_KNOWN_KEY]);
      const res = data?.[BILI_LOCAL_KNOWN_KEY];
      if (res && typeof res === "object") return res as Record<string, string[]>;
    } catch {}
  }
  return {};
}

async function saveLocallyKnownId(kind: BiliMessageKind, id: string, talkerId?: string): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  try {
    const map = await getStoredKnownIds();
    const list = Array.isArray(map[kind]) ? [...map[kind]] : [];
    if (id && !list.includes(id)) list.push(id);
    if (talkerId && !list.includes(talkerId)) list.push(talkerId);
    map[kind] = list;
    await writeExtensionStorage({ [BILI_LOCAL_KNOWN_KEY]: map });
  } catch {}
}

async function saveAllLocallyKnown(kind: BiliMessageKind, ids: string[], talkerIds: string[] = []): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  try {
    const map = await getStoredKnownIds();
    const set = new Set<string>(Array.isArray(map[kind]) ? map[kind] : []);
    for (const id of ids) if (id) set.add(id);
    for (const tid of talkerIds) if (tid) set.add(tid);
    const currentCount = Number(biliMessagePanelState.unreadCounts[kind] || 0);
    if (set.size < currentCount) {
      const diff = currentCount - set.size;
      for (let i = 0; i < diff; i++) set.add(`__pad_${Date.now()}_${i}`);
    }
    map[kind] = Array.from(set);
    await writeExtensionStorage({ [BILI_LOCAL_KNOWN_KEY]: map });
  } catch {}
}

export async function ackPrivateSession(
  talkerId: string | number,
  sessionType = 1,
  ackSeqno?: string | number
): Promise<boolean> {
  if (!talkerId) return false;
  try {
    const csrf = await bilibiliService.getBiliJct();
    if (!csrf) return false;
    const body = new URLSearchParams({
      talker_id: String(talkerId),
      session_type: String(sessionType || 1),
      csrf,
      csrf_token: csrf,
      build: "0",
      mobi_app: "web"
    });
    if (ackSeqno) {
      body.set("ack_seqno", String(ackSeqno));
    }
    const res = await fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/update_ack", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      credentials: "include",
      body
    });
    const json = await res.json();
    return json?.code === 0;
  } catch {
    return false;
  }
}

async function ensureCurrentUserMid(): Promise<string> {
  if (biliMessagePanelState.userMid) return biliMessagePanelState.userMid;
  try {
    const res = await fetch("https://api.bilibili.com/x/web-interface/nav", { credentials: "include" });
    const json = await res.json();
    if (json?.data?.isLogin && json.data.mid) {
      biliMessagePanelState.userMid = String(json.data.mid);
      if (json.data.uname) biliMessagePanelState.userName = String(json.data.uname);
      if (json.data.face) biliMessagePanelState.userAvatar = normalizeHttpsUrl(json.data.face);
      return biliMessagePanelState.userMid;
    }
  } catch {}
  return "";
}

export async function loadPrivateThread(talkerId: string, sessionType = 1): Promise<void> {
  if (!talkerId) return;
  const existing = biliMessagePanelState.privateThreads[talkerId];
  biliMessagePanelState.privateThreads[talkerId] = {
    loading: true,
    error: "",
    messages: existing?.messages || []
  };

  try {
    const myMid = await ensureCurrentUserMid();
    const url = `https://api.vc.bilibili.com/svr_sync/v1/svr_sync/fetch_session_msgs?talker_id=${encodeURIComponent(
      talkerId
    )}&session_type=${Number(sessionType || 1)}&size=30&sender_device_id=1&build=0&mobi_app=web`;
    const res = await fetch(url, { credentials: "include" });
    const json = await res.json();
    if (json?.code !== 0) {
      throw new Error(json?.message || `错误码 ${json?.code}`);
    }
    const rawMessages = Array.isArray(json?.data?.messages) ? json.data.messages : [];
    // 接口按倒序返回（最新在前），反转为按时间正序显示
    const parsed = [...rawMessages]
      .reverse()
      .map((msg: any) => parseBiliPrivateMessage(msg, myMid));
    biliMessagePanelState.privateThreads[talkerId] = {
      loading: false,
      error: "",
      messages: parsed
    };
  } catch (err: any) {
    biliMessagePanelState.privateThreads[talkerId] = {
      loading: false,
      error: err?.message || "拉取聊天记录失败",
      messages: existing?.messages || []
    };
  }
}

export async function sendPrivateMessage(
  talkerId: string,
  sessionType = 1,
  content: string
): Promise<{ ok: boolean; message?: string }> {
  const trimmed = content.trim();
  if (!trimmed) return { ok: false, message: "请输入私信内容" };

  const csrf = await bilibiliService.getBiliJct();
  if (!csrf) return { ok: false, message: "未检测到 B站 登录态，请先登录 bilibili.com" };

  const senderUid = await ensureCurrentUserMid();
  if (!senderUid) return { ok: false, message: "无法获取当前账号 UID，请刷新后重试" };

  const timestamp = Math.floor(Date.now() / 1000);
  const body = new URLSearchParams({
    "msg[sender_uid]": senderUid,
    "msg[receiver_id]": String(talkerId),
    "msg[receiver_type]": String(sessionType || 1),
    "msg[msg_type]": "1",
    "msg[msg_status]": "0",
    "msg[dev_id]": generateBiliDevId(),
    "msg[timestamp]": String(timestamp),
    "msg[new_face_version]": "0",
    "msg[content]": JSON.stringify({ content: trimmed }),
    build: "0",
    mobi_app: "web",
    csrf,
    csrf_token: csrf
  });

  try {
    const res = await fetch("https://api.vc.bilibili.com/web_im/v1/web_im/send_msg", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      credentials: "include",
      body: body.toString()
    });
    const json = await res.json();
    if (json?.code !== 0) {
      return { ok: false, message: json?.message || `发送失败 (${json?.code})` };
    }

    const nowMs = timestamp * 1000;
    const optimisticMsg: BiliPrivateThreadMessage = {
      id: String(json?.data?.msg_key || `local_${nowMs}`),
      seqno: json?.data?.msg_key,
      senderUid,
      isSelf: true,
      msgType: 1,
      timestampMs: nowMs,
      timeText: formatBiliDateTime(nowMs),
      text: trimmed
    };

    const thread = biliMessagePanelState.privateThreads[talkerId];
    if (thread) {
      thread.messages = [...thread.messages, optimisticMsg];
    } else {
      biliMessagePanelState.privateThreads[talkerId] = {
        loading: false,
        error: "",
        messages: [optimisticMsg]
      };
    }

    const sessionItem = biliMessagePanelState.items.find((it) => it.talkerId === talkerId);
    if (sessionItem) {
      sessionItem.content = trimmed;
      sessionItem.time = new Date(nowMs).toLocaleString();
    }

    void loadPrivateThread(talkerId, sessionType);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err?.message || "网络异常，发送失败" };
  }
}

export async function sendPrivateImage(
  talkerId: string,
  sessionType = 1,
  file: File
): Promise<{ ok: boolean; message?: string }> {
  if (!file) return { ok: false, message: "请选择图片文件" };
  const csrf = await bilibiliService.getBiliJct();
  if (!csrf) return { ok: false, message: "未检测到 B站 登录态，请先登录 bilibili.com" };

  const senderUid = await ensureCurrentUserMid();
  if (!senderUid) return { ok: false, message: "无法获取当前账号 UID" };

  try {
    const form = new FormData();
    form.append("file_up", file);
    form.append("category", "daily");
    form.append("biz", "new_dyn");
    form.append("csrf", csrf);

    const uploadRes = await fetch("https://api.bilibili.com/x/dynamic/feed/draw/upload_bfs", {
      method: "POST",
      credentials: "include",
      body: form
    });
    const uploadJson = await uploadRes.json();
    const imageUrl = normalizeHttpsUrl(uploadJson?.data?.image_url);
    if (uploadJson?.code !== 0 || !imageUrl) {
      return { ok: false, message: uploadJson?.message || "图片上传失败" };
    }

    const width = Number(uploadJson?.data?.image_width || 0) || 400;
    const height = Number(uploadJson?.data?.image_height || 0) || 400;
    const timestamp = Math.floor(Date.now() / 1000);

    const body = new URLSearchParams({
      "msg[sender_uid]": senderUid,
      "msg[receiver_id]": String(talkerId),
      "msg[receiver_type]": String(sessionType || 1),
      "msg[msg_type]": "2",
      "msg[msg_status]": "0",
      "msg[dev_id]": generateBiliDevId(),
      "msg[timestamp]": String(timestamp),
      "msg[new_face_version]": "0",
      "msg[content]": JSON.stringify({ url: imageUrl, width, height }),
      build: "0",
      mobi_app: "web",
      csrf,
      csrf_token: csrf
    });

    const sendRes = await fetch("https://api.vc.bilibili.com/web_im/v1/web_im/send_msg", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      credentials: "include",
      body: body.toString()
    });
    const sendJson = await sendRes.json();
    if (sendJson?.code !== 0) {
      return { ok: false, message: sendJson?.message || `图片发送失败 (${sendJson?.code})` };
    }

    const nowMs = timestamp * 1000;
    const optimisticMsg: BiliPrivateThreadMessage = {
      id: String(sendJson?.data?.msg_key || `local_img_${nowMs}`),
      seqno: sendJson?.data?.msg_key,
      senderUid,
      isSelf: true,
      msgType: 2,
      timestampMs: nowMs,
      timeText: formatBiliDateTime(nowMs),
      text: "[图片]",
      imageUrl
    };

    const thread = biliMessagePanelState.privateThreads[talkerId];
    if (thread) {
      thread.messages = [...thread.messages, optimisticMsg];
    } else {
      biliMessagePanelState.privateThreads[talkerId] = {
        loading: false,
        error: "",
        messages: [optimisticMsg]
      };
    }

    const sessionItem = biliMessagePanelState.items.find((it) => it.talkerId === talkerId);
    if (sessionItem) {
      sessionItem.content = "[图片]";
      sessionItem.time = new Date(nowMs).toLocaleString();
    }

    void loadPrivateThread(talkerId, sessionType);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err?.message || "网络异常，图片发送失败" };
  }
}

export async function sendCommentReply(
  target: BiliCommentReplyTarget,
  message: string
): Promise<{ ok: boolean; message?: string }> {
  const trimmed = message.trim();
  if (!trimmed) return { ok: false, message: "请输入回复内容" };
  if (!target?.oid || !target?.type || !target?.parent) {
    return { ok: false, message: "该通知缺少评论上下文，请前往 B站页面回复" };
  }

  const csrf = await bilibiliService.getBiliJct();
  if (!csrf) return { ok: false, message: "未检测到 B站 登录态，请先登录 bilibili.com" };

  const body = new URLSearchParams({
    oid: String(target.oid),
    type: String(target.type),
    root: String(target.root || target.parent),
    parent: String(target.parent),
    message: trimmed,
    plat: "1",
    csrf,
    csrf_token: csrf
  });

  try {
    const res = await fetch("https://api.bilibili.com/x/v2/reply/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      credentials: "include",
      body: body.toString()
    });
    const json = await res.json();
    if (json?.code === 0) {
      return { ok: true };
    }
    return { ok: false, message: json?.message || `回复失败 (${json?.code})` };
  } catch (err: any) {
    return { ok: false, message: err?.message || "网络异常，回复失败" };
  }
}

export async function toggleCommentLike(
  target: BiliCommentReplyTarget,
  like: boolean
): Promise<{ ok: boolean; message?: string }> {
  if (!target?.oid || !target?.type || !target?.parent) {
    return { ok: false, message: "缺少评论信息" };
  }
  const csrf = await bilibiliService.getBiliJct();
  if (!csrf) return { ok: false, message: "未检测到 B站 登录态" };

  const body = new URLSearchParams({
    oid: String(target.oid),
    type: String(target.type),
    rpid: String(target.parent),
    action: like ? "1" : "0",
    csrf,
    csrf_token: csrf
  });

  try {
    const res = await fetch("https://api.bilibili.com/x/v2/reply/action", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json"
      },
      credentials: "include",
      body: body.toString()
    });
    const json = await res.json();
    if (json?.code === 0) {
      return { ok: true };
    }
    return { ok: false, message: json?.message || `操作失败 (${json?.code})` };
  } catch (err: any) {
    return { ok: false, message: err?.message || "网络异常" };
  }
}

export async function loadBiliMessages(kind: BiliMessageKind): Promise<void> {
  biliMessagePanelState.activeKind = kind;
  biliMessagePanelState.loading = true;
  biliMessagePanelState.emptyText = "";

  try {
    const storedKnownMap = await getStoredKnownIds();
    const storedKnownSet = new Set<string>(Array.isArray(storedKnownMap[kind]) ? storedKnownMap[kind] : []);
    const isCategoryAllRead = Number(biliMessagePanelState.unreadCounts[kind] || 0) <= 0;
    let items: BiliMessageItem[] = [];

    if (kind === "reply") {
      const res = await fetch("https://api.bilibili.com/x/msgfeed/reply?platform=web&build=0&mobi_app=web", { credentials: "include" });
      const json = await res.json();
      const raw = Array.isArray(json?.data?.items) ? json.data.items : [];
      items = raw.map((it: any) => {
        const id = String(it.id || it.cursor || Math.random());
        const itemObj = it.item || {};
        const business = typeof itemObj.business === "string" && itemObj.business.trim() ? itemObj.business.trim() : "评论";
        const rightQuote = itemObj.target_reply_content || (itemObj.source_content ? itemObj.title : "") || "";
        return {
          id,
          title: it.user?.nickname || "B站用户",
          actionText: `回复了我的${business}`,
          content: itemObj.source_content || itemObj.target_reply_content || itemObj.title || "",
          rightQuote,
          rightThumb: normalizeHttpsUrl(itemObj.image),
          time: it.reply_time ? formatBiliDateTime(Number(it.reply_time) * 1000) : "",
          avatar: normalizeHttpsUrl(it.user?.avatar) || "assets/bilibili.svg",
          url: itemObj.uri || (itemObj.subject_id ? `https://www.bilibili.com/video/av${itemObj.subject_id}` : "https://message.bilibili.com/"),
          replyTarget: buildBiliReplyTarget(itemObj),
          liked: Number(itemObj.like_state || 0) === 1,
          isKnown: isCategoryAllRead || storedKnownSet.has(id)
        };
      });
    } else if (kind === "at") {
      const res = await fetch("https://api.bilibili.com/x/msgfeed/at?build=0&mobi_app=web", { credentials: "include" });
      const json = await res.json();
      const raw = Array.isArray(json?.data?.items) ? json.data.items : [];
      items = raw.map((it: any) => {
        const id = String(it.id || Math.random());
        const itemObj = it.item || {};
        const business = typeof itemObj.business === "string" && itemObj.business.trim() ? itemObj.business.trim() : "评论";
        const rightQuote = itemObj.target_reply_content || (itemObj.source_content ? itemObj.title : "") || "";
        return {
          id,
          title: it.user?.nickname || "B站用户",
          actionText: `在${business}中@了我`,
          content: itemObj.source_content || itemObj.title || "",
          rightQuote,
          rightThumb: normalizeHttpsUrl(itemObj.image),
          time: it.at_time ? formatBiliDateTime(Number(it.at_time) * 1000) : "",
          avatar: normalizeHttpsUrl(it.user?.avatar) || "assets/bilibili.svg",
          url: itemObj.uri || "https://message.bilibili.com/",
          replyTarget: buildBiliReplyTarget(itemObj),
          isKnown: isCategoryAllRead || storedKnownSet.has(id)
        };
      });
    } else if (kind === "like") {
      const res = await fetch("https://api.bilibili.com/x/msgfeed/like?platform=web&build=0&mobi_app=web", { credentials: "include" });
      const json = await res.json();
      const raw = Array.isArray(json?.data?.total?.items) ? json.data.total.items : (Array.isArray(json?.data?.items) ? json.data.items : []);
      items = raw.map((it: any) => {
        const users = Array.isArray(it.users) ? it.users : [];
        const u1 = users[0] || null;
        const u2 = users[1] || null;
        const names = users.slice(0, 2).map((x: any) => x.nickname).filter(Boolean).join("、") || "B站用户";
        const totalCount = Number(it.counts || users.length || 1);
        const itemObj = it.item || {};
        const targetType = typeof itemObj.business === "string" && itemObj.business.trim() ? itemObj.business.trim() : "评论";
        const id = String(it.id || Math.random());
        return {
          id,
          title: names,
          actionText: totalCount > 1 ? `等总计${totalCount}人赞了我的${targetType}` : `赞了我的${targetType}`,
          rightQuote: itemObj.title || itemObj.desc || "",
          rightThumb: normalizeHttpsUrl(itemObj.image),
          time: it.like_time ? formatBiliDateTime(Number(it.like_time) * 1000) : "",
          avatar: normalizeHttpsUrl(u1?.avatar) || "assets/bilibili.svg",
          secondaryAvatar: normalizeHttpsUrl(u2?.avatar) || undefined,
          url: itemObj.uri || "https://message.bilibili.com/",
          isKnown: isCategoryAllRead || storedKnownSet.has(id)
        };
      });
    } else if (kind === "system") {
      let raw: any[] = [];
      try {
        const res = await fetch("https://message.bilibili.com/api/notify/query.sysnotify.list.do?data_type=1&page_size=20", { credentials: "include" });
        const text = await res.text();
        if (text.trim().startsWith("{")) {
          const json = JSON.parse(text);
          raw = Array.isArray(json?.data) ? json.data : (Array.isArray(json?.data?.result) ? json.data.result : []);
        }
      } catch {}

      if (!raw.length) {
        try {
          const res = await fetch("https://api.vc.bilibili.com/sys_msg/v1/sys_msg/query_notify_list?page_size=20&build=0&mobi_app=web", { credentials: "include" });
          const text = await res.text();
          if (text.trim().startsWith("{")) {
            const json = JSON.parse(text);
            raw = Array.isArray(json?.data) ? json.data : (Array.isArray(json?.data?.result) ? json.data.result : []);
          }
        } catch {}
      }

      items = raw.map((it: any) => {
        const id = String(it.id || it.cursor || Math.random());
        return {
          id,
          title: it.title || "系统通知",
          content: String(it.content || it.text || it.msg || "").replace(/<[^>]+>/g, ""),
          time: it.time ? (typeof it.time === "number" ? formatBiliDateTime(Number(it.time) * 1000) : String(it.time)) : "",
          avatar: "assets/bilibili.svg",
          url: it.url || it.link || "https://message.bilibili.com/",
          isKnown: isCategoryAllRead || storedKnownSet.has(id)
        };
      });
    } else if (kind === "private") {
      const [allRes, singleRes] = await Promise.allSettled([
        fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/get_sessions?session_type=4&group_fold=1&unfollow_fold=0&sort_rule=2&build=0&mobi_app=web", { credentials: "include" }).then((r) => r.json()),
        fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/get_sessions?session_type=1&group_fold=1&unfollow_fold=0&sort_rule=2&build=0&mobi_app=web", { credentials: "include" }).then((r) => r.json())
      ]);

      const allList = allRes.status === "fulfilled" && Array.isArray(allRes.value?.data?.session_list)
        ? allRes.value.data.session_list
        : [];
      const singleList = singleRes.status === "fulfilled" && Array.isArray(singleRes.value?.data?.session_list)
        ? singleRes.value.data.session_list
        : [];

      // 合并 session_type=4（含官方会话 account_info/system_msg_type）与 session_type=1 的会话元数据
      const mergedMap = new Map<string, any>();
      for (const s of allList) {
        const key = String(s?.talker_id || "");
        if (key) mergedMap.set(key, s);
      }
      for (const s of singleList) {
        const key = String(s?.talker_id || "");
        if (!key) continue;
        const prev = mergedMap.get(key);
        if (!prev) {
          mergedMap.set(key, s);
        } else {
          mergedMap.set(key, {
            ...s,
            ...prev,
            account_info: prev.account_info?.name ? prev.account_info : s.account_info,
            system_msg_type: Number(prev.system_msg_type || s.system_msg_type || 0)
          });
        }
      }

      const raw = Array.from(mergedMap.values()).sort(
        (a: any, b: any) => Number(b?.session_ts || 0) - Number(a?.session_ts || 0)
      );

      // 查询所有非系统会话的用户资料（含 16 位新号段 UID），按 50 个分批请求
      const uids = raw
        .filter((it: any) => {
          const tid = String(it.talker_id || "");
          return (
            tid &&
            !it.account_info?.name &&
            Number(it.system_msg_type || 0) === 0 &&
            Number(it.session_type || 1) === 1 &&
            !KNOWN_BILI_SYSTEM_ACCOUNTS[tid]
          );
        })
        .map((it: any) => String(it.talker_id));
      const userMap = new Map<string, { name: string; avatar: string }>();

      for (let i = 0; i < uids.length; i += 50) {
        const chunk = uids.slice(i, i + 50);
        try {
          const cardsRes = await fetch(`https://api.vc.bilibili.com/account/v1/user/cards?uids=${chunk.join(",")}`, { credentials: "include" });
          const cardsJson = await cardsRes.json();
          const cardList = Array.isArray(cardsJson?.data) ? cardsJson.data : [];
          for (const card of cardList) {
            const uidStr = String(card.mid || card.uid || "");
            if (uidStr) {
              userMap.set(uidStr, {
                name: card.name || card.uname || "",
                avatar: card.face || card.avatar || ""
              });
            }
          }
        } catch {}
      }

      // 若 user/cards 遗漏了个别真实用户（例如部分新号段），用 web-interface/card 兜底补齐
      const missingUids = uids.filter((uid: string) => !userMap.get(uid)?.name).slice(0, 6);
      if (missingUids.length > 0) {
        await Promise.allSettled(
          missingUids.map(async (uid: string) => {
            try {
              const cardRes = await fetch(`https://api.bilibili.com/x/web-interface/card?mid=${encodeURIComponent(uid)}`, { credentials: "include" });
              const cardJson = await cardRes.json();
              const card = cardJson?.data?.card;
              if (card?.name) {
                userMap.set(uid, {
                  name: String(card.name),
                  avatar: String(card.face || "")
                });
              }
            } catch {}
          })
        );
      }

      items = raw.map((it: any) => {
        const talkerIdStr = String(it.talker_id || "");
        const parsedLastMsg = parseBiliPrivateMessage(it.last_msg || {});
        const identity = resolveBiliSessionIdentity(it, userMap);
        const id = String(it.session_ts || it.talker_id || Math.random());
        const isServerUnread = Number(it.unread_count || 0) > 0;
        const isLocallyKnown = storedKnownSet.has(id) || (talkerIdStr && storedKnownSet.has(talkerIdStr));
        const isKnown = isCategoryAllRead || (!isServerUnread) || Boolean(isLocallyKnown);

        return {
          id,
          talkerId: talkerIdStr,
          sessionType: Number(it.session_type || 1),
          ackSeqno: it.last_msg?.msg_seqno || it.max_seqno || it.ack_seqno,
          isSystemSession: identity.isSystemSession,
          title: identity.name,
          content: parsedLastMsg.text,
          image: parsedLastMsg.imageUrl,
          time: it.session_ts ? new Date(Number(String(it.session_ts).slice(0, 13))).toLocaleString() : "",
          avatar: identity.avatar,
          url: `https://message.bilibili.com/#/whisper/mid${it.talker_id}`,
          isKnown
        };
      });
    }

    biliMessagePanelState.items = items;
    if (items.length === 0) {
      biliMessagePanelState.emptyText = "暂无相关互动消息";
    }
  } catch (err: any) {
    biliMessagePanelState.emptyText = `获取消息失败：${err?.message || "网络错误"}`;
  } finally {
    biliMessagePanelState.loading = false;
  }
}

let pendingPrivateTarget: { mid: string; name: string; avatar?: string } | null = null;

function ensurePendingPrivateItem(): void {
  if (!pendingPrivateTarget) return;
  const target = pendingPrivateTarget;
  const exists = biliMessagePanelState.items.some((it) => String(it.talkerId || "") === target.mid);
  if (!exists) {
    const placeholder: BiliMessageItem = {
      id: `private_${target.mid}`,
      title: target.name || `UP ${target.mid}`,
      actionText: "私信会话",
      content: "开始发送私信消息",
      time: "",
      avatar: target.avatar ? normalizeHttpsUrl(target.avatar) : "",
      url: `https://message.bilibili.com/#/whisper/mid${target.mid}`,
      isKnown: true,
      talkerId: target.mid,
      sessionType: 1,
      isSystemSession: false
    };
    biliMessagePanelState.items = [placeholder, ...biliMessagePanelState.items];
    biliMessagePanelState.emptyText = "";
  }
  biliMessagePanelState.preferredTalkerId = target.mid;
}

export const biliMessagePanelController = {
  get state() {
    return biliMessagePanelState;
  },
  updateState(partial: Partial<BiliMessagePanelState>) {
    Object.assign(biliMessagePanelState, partial);
  },
  openPanel() {
    biliMessagePanelState.isOpen = true;
    if (biliMessagePanelState.items.length === 0 && !biliMessagePanelState.loading) {
      void loadBiliMessages(biliMessagePanelState.activeKind);
    }
  },
  async openPrivateChat(target: { mid: string | number; name?: string; avatar?: string }) {
    const mid = String(target?.mid || "").trim();
    if (!mid) {
      this.openPanel();
      return;
    }
    pendingPrivateTarget = {
      mid,
      name: String(target.name || `UP ${mid}`),
      avatar: target.avatar ? String(target.avatar) : ""
    };
    biliMessagePanelState.isOpen = true;
    biliMessagePanelState.activeKind = "private";
    biliMessagePanelState.preferredTalkerId = mid;
    await loadBiliMessages("private");
    ensurePendingPrivateItem();
    void loadPrivateThread(mid, 1);
  },
  closePanel() {
    biliMessagePanelState.isOpen = false;
    this.dispatch("close");
  },
  togglePanel(open?: boolean) {
    const next = open !== undefined ? open : !biliMessagePanelState.isOpen;
    biliMessagePanelState.isOpen = next;
    if (next) {
      if (biliMessagePanelState.items.length === 0 && !biliMessagePanelState.loading) {
        void loadBiliMessages(biliMessagePanelState.activeKind);
      }
    } else {
      this.dispatch("close");
    }
  },
  switchKind(kind: BiliMessageKind) {
    void loadBiliMessages(kind);
  },
  loadPrivateThread(talkerId: string, sessionType = 1) {
    return loadPrivateThread(talkerId, sessionType);
  },
  sendPrivateMessage(talkerId: string, sessionType = 1, content: string) {
    return sendPrivateMessage(talkerId, sessionType, content);
  },
  sendPrivateImage(talkerId: string, sessionType = 1, file: File) {
    return sendPrivateImage(talkerId, sessionType, file);
  },
  sendCommentReply(target: BiliCommentReplyTarget, message: string) {
    return sendCommentReply(target, message);
  },
  toggleCommentLike(target: BiliCommentReplyTarget, like: boolean) {
    return toggleCommentLike(target, like);
  },
  markAllKnown(kind: BiliMessageKind) {
    biliMessagePanelState.unreadCounts[kind] = 0;
    const unreadItems = biliMessagePanelState.items.filter((it) => !it.isKnown);
    biliMessagePanelState.items.forEach((it) => (it.isKnown = true));

    if (kind === "private") {
      const ackPromises = unreadItems
        .filter((it) => Boolean(it.talkerId))
        .map((it) => ackPrivateSession(it.talkerId!, it.sessionType || 1, it.ackSeqno));
      void Promise.allSettled(ackPromises);
    }

    const ids = unreadItems.map((it) => it.id).filter(Boolean);
    const talkerIds = unreadItems.map((it) => it.talkerId).filter(Boolean) as string[];
    void saveAllLocallyKnown(kind, ids, talkerIds);
    this.dispatch("mark-all-known", { kind, ids, talkerIds });
  },
  markKnown(kind: BiliMessageKind, id: string) {
    const it = biliMessagePanelState.items.find((i) => i.id === id);
    if (it && !it.isKnown) {
      it.isKnown = true;
      if (biliMessagePanelState.unreadCounts[kind] > 0) {
        biliMessagePanelState.unreadCounts[kind]--;
      }
      if (kind === "private" && it.talkerId) {
        void ackPrivateSession(it.talkerId, it.sessionType || 1, it.ackSeqno);
      }
      void saveLocallyKnownId(kind, id, it?.talkerId);
      this.dispatch("mark-known", { kind, id, talkerId: it?.talkerId });
    }
  },
  setLoading(loading: boolean) {
    biliMessagePanelState.loading = loading;
  },
  setItems(items: BiliMessageItem[]) {
    biliMessagePanelState.items = [...items];
  },
  onAction(handler: BiliMessageActionHandler): () => void {
    return onBiliMessageAction(handler);
  },
  dispatch(action: BiliMessageAction, payload?: any) {
    for (const handler of biliMessageActionHandlers) {
      try {
        handler(action, payload);
      } catch (err) {
        console.error(`[BiliMessagePanel] Handler error for action ${action}:`, err);
      }
    }
  }
};
