import { reactive } from "vue";
import { windowManagerController } from "../core/window-manager.store";
import type { BiliCommentItem } from "../services/bilibili.service";
import { notifyBili } from "./bili-notify";

export const COMMENT_REPLY_WINDOW_ID = "bili-comment-reply-window";
const WINDOW_POS_STORAGE_KEY = `lw_win_pos_${COMMENT_REPLY_WINDOW_ID}`;

/**
 * 将回复编辑区（文本节点 + 内联表情 img[data-emote]）序列化为 B站评论纯文本。
 */
export function serializeBiliReplyNodes(nodes: Iterable<any>): string {
  let out = "";
  for (const node of nodes) {
    if (!node) continue;
    if (node.nodeType === 3) {
      out += String(node.textContent || "");
      continue;
    }
    if (node.nodeType === 1) {
      const tag = String(node.tagName || "").toUpperCase();
      if (tag === "IMG") {
        const emote = node.getAttribute?.("data-emote") || node.dataset?.emote || node.alt || "";
        out += String(emote);
        continue;
      }
      if (tag === "BR") {
        out += "\n";
        continue;
      }
      if (tag === "DIV" || tag === "P") {
        if (out.length > 0 && !out.endsWith("\n")) out += "\n";
        out += serializeBiliReplyNodes(node.childNodes || []);
        continue;
      }
      out += serializeBiliReplyNodes(node.childNodes || []);
    }
  }
  return out;
}

export interface BiliCommentReplyOpenOptions {
  aid: string | number;
  bvid?: string;
  rootRpid?: string | number;
  parentRpid?: string | number;
  replyToUser?: string;
  replyToMessage?: string;
  isSubReply?: boolean;
  anchorEl?: HTMLElement | null;
  onSuccess?: (payload: {
    reply?: BiliCommentItem;
    message: string;
    rootRpid: string | number;
    parentRpid: string | number;
  }) => void;
}

export interface BiliCommentReplyState {
  isOpen: boolean;
  aid: string;
  bvid: string;
  rootRpid: string | number;
  parentRpid: string | number;
  replyToUser: string;
  replyToMessage: string;
  isSubReply: boolean;
  draft: string;
  sending: boolean;
  error: string;
  defaultLeft: number;
  defaultTop: number;
  userAvatar: string;
  userName: string;
  openSeq: number;
}

export const biliCommentReplyState = reactive<BiliCommentReplyState>({
  isOpen: false,
  aid: "",
  bvid: "",
  rootRpid: "",
  parentRpid: "",
  replyToUser: "",
  replyToMessage: "",
  isSubReply: false,
  draft: "",
  sending: false,
  error: "",
  defaultLeft: 24,
  defaultTop: 120,
  userAvatar: "",
  userName: "",
  openSeq: 0
});

let successHandler: BiliCommentReplyOpenOptions["onSuccess"] | null = null;
let userNavLoading = false;
let unregisterModalCloser: (() => void) | null = null;

async function ensureCurrentUserAvatar(): Promise<void> {
  if (userNavLoading) return;
  userNavLoading = true;
  try {
    const { bilibiliService } = await import("../services/bilibili.service");
    const cached = bilibiliService.getCachedUser();
    if (cached?.face || cached?.uname) {
      biliCommentReplyState.userAvatar = cached.face ? cached.face.replace(/^http:/i, "https:") : "";
      biliCommentReplyState.userName = cached.uname || "";
      return;
    }
    const nav = await bilibiliService.getUserNav();
    biliCommentReplyState.userAvatar = nav.face ? nav.face.replace(/^http:/i, "https:") : "";
    biliCommentReplyState.userName = nav.uname || "";
  } catch {
    // 未登录或离线时静默降级为默认占位头像
  } finally {
    userNavLoading = false;
  }
}

export function computeRightDockPosition(anchorEl?: HTMLElement | null): { left: number; top: number } {
  const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const winH = typeof window !== "undefined" ? window.innerHeight : 800;
  const panelW = Math.min(480, Math.max(360, winW - 32));
  const panelH = 192;

  if (!anchorEl || typeof anchorEl.getBoundingClientRect !== "function") {
    return {
      left: Math.max(16, winW - panelW - 24),
      top: Math.max(24, Math.round((winH - panelH) / 2))
    };
  }

  const container =
    (anchorEl.closest(
      ".bili-mini-comments-drawer, .bili-mini-player, .bili-theater-dialog, .bili-sub-comments-panel, .bili-sub-comments-section"
    ) as HTMLElement | null) || anchorEl;
  const containerRect = container.getBoundingClientRect();
  const anchorRect = anchorEl.getBoundingClientRect();

  const desiredLeft = containerRect.right + 12;
  const left =
    desiredLeft + panelW <= winW - 12
      ? Math.round(desiredLeft)
      : Math.max(12, Math.round(winW - panelW - 16));

  const desiredTop = Number.isFinite(anchorRect.top) && anchorRect.top > 0
    ? anchorRect.top - 72
    : containerRect.top + 36;
  const top = Math.max(16, Math.min(Math.round(desiredTop), Math.max(16, winH - panelH - 20)));

  return { left, top };
}

export const biliCommentReplyController = {
  state: biliCommentReplyState,

  open(options: BiliCommentReplyOpenOptions) {
    const aid = String(options.aid || "").trim();
    if (!aid) {
      notifyBili("未能识别视频 ID，暂无法回复评论", { isError: true });
      return;
    }

    const wasClosed = !biliCommentReplyState.isOpen;
    if (wasClosed) {
      try {
        localStorage.removeItem(WINDOW_POS_STORAGE_KEY);
      } catch {}
      try {
        const chromeAny = (globalThis as any).chrome;
        chromeAny?.storage?.local?.remove?.([WINDOW_POS_STORAGE_KEY]);
      } catch {}
      const pos = computeRightDockPosition(options.anchorEl);
      biliCommentReplyState.defaultLeft = pos.left;
      biliCommentReplyState.defaultTop = pos.top;
    }

    const targetParent = options.parentRpid ?? options.rootRpid ?? "";
    const targetRoot = options.rootRpid ?? targetParent;
    const isTopLevel = !String(targetParent).trim() && !String(targetRoot).trim();
    const isSameTarget =
      biliCommentReplyState.isOpen &&
      String(biliCommentReplyState.aid) === aid &&
      String(biliCommentReplyState.parentRpid) === String(targetParent);

    biliCommentReplyState.aid = aid;
    biliCommentReplyState.bvid = String(options.bvid || "");
    biliCommentReplyState.rootRpid = targetRoot;
    biliCommentReplyState.parentRpid = targetParent;
    biliCommentReplyState.replyToUser = isTopLevel
      ? String(options.replyToUser || "").trim()
      : String(options.replyToUser || "B站用户");
    biliCommentReplyState.replyToMessage = String(options.replyToMessage || "");
    biliCommentReplyState.isSubReply = Boolean(options.isSubReply);
    biliCommentReplyState.error = "";
    if (!isSameTarget) {
      biliCommentReplyState.draft = "";
    }
    biliCommentReplyState.isOpen = true;
    if (!isSameTarget) {
      biliCommentReplyState.sending = false;
      biliCommentReplyState.openSeq += 1;
    }
    successHandler = options.onSuccess || null;
    if (!unregisterModalCloser) {
      unregisterModalCloser = windowManagerController.pushModalCloser(() => {
        if (!biliCommentReplyState.isOpen) return false;
        this.close();
        return true;
      });
    }

    void ensureCurrentUserAvatar();
  },

  close() {
    unregisterModalCloser?.();
    unregisterModalCloser = null;
    biliCommentReplyState.isOpen = false;
    biliCommentReplyState.sending = false;
    biliCommentReplyState.error = "";
    successHandler = null;
  },

  async submit(): Promise<boolean> {
    if (biliCommentReplyState.sending) return false;
    const rawText = biliCommentReplyState.draft.trim();
    if (!rawText) {
      biliCommentReplyState.error = "请输入回复内容";
      return false;
    }

    const targetUser = biliCommentReplyState.replyToUser;
    const finalMessage =
      biliCommentReplyState.isSubReply && targetUser && !rawText.startsWith(`回复 @${targetUser}`)
        ? `回复 @${targetUser} :${rawText}`
        : rawText;

    const { aid, rootRpid, parentRpid, openSeq, draft } = biliCommentReplyState;
    const callback = successHandler;
    const current = () => biliCommentReplyState.isOpen && biliCommentReplyState.openSeq === openSeq;
    biliCommentReplyState.sending = true;
    biliCommentReplyState.error = "";
    try {
      const { bilibiliService } = await import("../services/bilibili.service");
      const res = await bilibiliService.postVideoComment({
        aid,
        message: finalMessage,
        root: rootRpid || undefined,
        parent: parentRpid || undefined
      });
      if (!current()) return res.ok;
      if (!res.ok) {
        biliCommentReplyState.error = res.reason || "发送失败";
        return false;
      }

      if (biliCommentReplyState.draft === draft) {
        biliCommentReplyState.draft = "";
        this.close();
      }

      callback?.({
        reply: res.reply,
        message: finalMessage,
        rootRpid,
        parentRpid
      });
      const isTopLevel = !String(rootRpid || "").trim() && !String(parentRpid || "").trim();
      notifyBili(isTopLevel ? "评论已发布" : "评论回复已发布");
      return true;
    } catch (err: any) {
      if (current()) biliCommentReplyState.error = err?.message || "网络异常，发送失败";
      return false;
    } finally {
      if (current()) biliCommentReplyState.sending = false;
    }
  }
};
