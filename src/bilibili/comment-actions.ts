import { bilibiliService, type BiliCommentItem } from "../services/bilibili.service";
import { notifyBili } from "./bili-notify";
import { biliCommentReplyController } from "./comment-reply-store";

export interface ReactableComment {
  id: string | number;
  likeCount?: number;
  likeAction?: number;
  actionBusy?: boolean;
}

export interface ReplyHostSubItem {
  id: string | number;
  userName: string;
  message: string;
  timeStr?: string;
  likeCount?: number;
  likeAction?: number;
  actionBusy?: boolean;
  pictures?: string[];
  emotes?: Record<string, string>;
  mentions?: Record<string, string>;
}

export interface ReplyHostComment extends ReactableComment {
  replyCount?: number;
  replies?: ReplyHostSubItem[];
}

export async function toggleCommentReaction(
  target: ReactableComment | undefined,
  aid: string | number,
  kind: "like" | "hate",
  onError?: (msg: string) => void
): Promise<boolean> {
  if (!target || target.actionBusy) return false;
  const oid = String(aid || "").trim();
  if (!oid) {
    const msg = "未能识别视频 ID，无法操作";
    if (onError) onError(msg);
    else notifyBili(msg, { isError: true });
    return false;
  }

  const prevAction = target.likeAction === 1 || target.likeAction === 2 ? target.likeAction : 0;
  const prevLike = Math.max(0, Number(target.likeCount || 0));
  const targetCode = kind === "like" ? 1 : 2;
  const active = prevAction !== targetCode;
  const nextAction = active ? targetCode : 0;

  let nextLike = prevLike;
  if (kind === "like") {
    nextLike = active ? prevLike + 1 : Math.max(0, prevLike - 1);
  } else if (active && prevAction === 1) {
    nextLike = Math.max(0, prevLike - 1);
  }

  target.likeAction = nextAction;
  target.likeCount = nextLike;
  target.actionBusy = true;

  try {
    const res = await bilibiliService.reactToVideoComment(oid, target.id, kind, active);
    if (!res.ok) {
      target.likeAction = prevAction;
      target.likeCount = prevLike;
      const msg = res.reason || "操作失败";
      if (onError) onError(msg);
      else notifyBili(msg, { isError: true });
      return false;
    }
    return true;
  } catch (err: any) {
    target.likeAction = prevAction;
    target.likeCount = prevLike;
    const msg = err?.message || "网络异常，操作失败";
    if (onError) onError(msg);
    else notifyBili(msg, { isError: true });
    return false;
  } finally {
    target.actionBusy = false;
  }
}

export function openCommentReplyDialog(options: {
  aid: string | number;
  bvid?: string;
  rootComment: ReplyHostComment;
  rootUserName: string;
  rootMessage: string;
  subReply?: ReplyHostSubItem;
  anchorEl?: HTMLElement | null;
  includeSubPictures?: boolean;
}): void {
  const { aid, bvid, rootComment, rootUserName, rootMessage, subReply, anchorEl, includeSubPictures } = options;
  const isSubReply = Boolean(subReply);
  const replyToUser = isSubReply ? (subReply?.userName || "B站用户") : rootUserName;
  const replyToMessage = isSubReply ? (subReply?.message || "") : rootMessage;

  biliCommentReplyController.open({
    aid,
    bvid,
    rootRpid: rootComment.id,
    parentRpid: subReply ? subReply.id : rootComment.id,
    replyToUser,
    replyToMessage,
    isSubReply,
    anchorEl,
    onSuccess: ({ reply, message }) => {
      const nextId = reply?.rpid ? String(reply.rpid) : `local_${Date.now()}`;
      const existing = rootComment.replies || [];
      if (!existing.some((item) => String(item.id) === nextId)) {
        const entry: ReplyHostSubItem = {
          id: nextId,
          userName: reply?.uname || biliCommentReplyController.state.userName || "我",
          message: reply?.message || message,
          timeStr: reply?.timeText || "刚刚",
          likeCount: reply?.like || 0,
          likeAction: reply?.action || 0,
          emotes: reply?.emotes,
          mentions: reply?.mentions,
          ...(includeSubPictures ? { pictures: reply?.pictures || [] } : {})
        };
        rootComment.replies = [...existing, entry];
      }
      rootComment.replyCount = Math.max(0, Number(rootComment.replyCount || 0)) + 1;
    }
  });
}

export function mapRawCommentBase(c: BiliCommentItem) {
  const action = c.action === 1 || c.action === 2 ? c.action : 0;
  return {
    id: String(c.rpid),
    likeCount: Number(c.like || 0),
    likeAction: action,
    replyCount: Number(c.rcount || 0)
  };
}
