/**
 * 迷你播放器评论读取、楼中楼展开与 DTO 映射。
 * 统一复用 comment-actions 的基础映射，并按会话维护请求代数以防切视频/切排序后旧响应回写。
 */
import { bilibiliService, type BiliCommentItem } from "../services/bilibili.service";
import { mapRawCommentBase } from "./comment-actions";

export interface BiliMiniPlayerSubReply {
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
}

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
  replies?: BiliMiniPlayerSubReply[];
  subRepliesExpanded?: boolean;
  subRepliesLoading?: boolean;
  subRepliesHasMore?: boolean;
  subRepliesPage?: number;
}

export interface MiniPlayerCommentState {
  bvid: string;
  aid: string;
  author: string;
  authorMid: string | number;
  commentsSort: number; // B站接口：2 最热，0 最新
  commentsPage: number;
  comments: BiliMiniPlayerComment[];
  totalComments: number;
  commentsLoading: boolean;
  hasMoreComments: boolean;
}

const commentRequestSeq = new WeakMap<MiniPlayerCommentState, number>();

function nextCommentSeq(state: MiniPlayerCommentState): number {
  const next = (commentRequestSeq.get(state) || 0) + 1;
  commentRequestSeq.set(state, next);
  return next;
}

export function resetMiniPlayerCommentRequests(state: MiniPlayerCommentState): void {
  nextCommentSeq(state);
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error && err.message ? err.message : "网络异常";
}

function mapSubReply(r: BiliCommentItem): BiliMiniPlayerSubReply {
  const base = mapRawCommentBase(r);
  return {
    id: base.id,
    userName: r.uname,
    message: r.message,
    timeStr: r.timeText,
    likeCount: base.likeCount,
    likeAction: base.likeAction,
    pictures: r.pictures || [],
    emotes: r.emotes,
    mentions: r.mentions
  };
}

function mapTopComment(c: BiliCommentItem, state: MiniPlayerCommentState): BiliMiniPlayerComment {
  const base = mapRawCommentBase(c);
  const cMid = c.mid ? String(c.mid) : "";
  const cUname = String(c.uname || "").trim();
  const authorMid = state.authorMid ? String(state.authorMid) : "";
  const authorName = String(state.author || "").trim();
  const isUp = Boolean(
    (authorMid && cMid && authorMid === cMid) ||
    (authorName && cUname && authorName === cUname)
  );
  return {
    id: base.id,
    mid: cMid,
    uname: c.uname,
    avatar: c.avatar,
    message: c.message,
    timeStr: c.timeText,
    likeCount: base.likeCount,
    likeAction: base.likeAction,
    replyCount: base.replyCount,
    emotes: c.emotes,
    mentions: c.mentions,
    pictures: c.pictures || [],
    isUp,
    isTop: Boolean(c.isTop),
    replies: (c.replies || []).map(mapSubReply)
  };
}

async function resolveVideoAid(state: MiniPlayerCommentState, expectedBvid: string): Promise<string> {
  if (state.aid) return state.aid;
  if (!expectedBvid) return "";
  const view = await bilibiliService.getVideoView(expectedBvid);
  if (state.bvid !== expectedBvid) return "";
  if (view?.aid) {
    const resolved = String(view.aid);
    state.aid = resolved;
    return resolved;
  }
  return "";
}

export async function loadMiniPlayerComments(
  state: MiniPlayerCommentState,
  reset: boolean,
  notifyError: (message: string) => void
): Promise<void> {
  if (reset) {
    state.commentsPage = 1;
    state.comments = [];
  }
  const seq = nextCommentSeq(state);
  const originBvid = state.bvid;
  const sort = state.commentsSort;
  const page = state.commentsPage;
  const isCurrent = () =>
    commentRequestSeq.get(state) === seq &&
    state.bvid === originBvid &&
    state.commentsSort === sort;

  state.commentsLoading = true;
  try {
    const aid = await resolveVideoAid(state, originBvid);
    if (!isCurrent() || !aid) return;

    const res = await bilibiliService.getVideoComments(aid, page, 20, sort);
    if (!isCurrent() || state.aid !== aid) return;

    const mapped = (res.comments || []).map((c) => mapTopComment(c, state));
    state.comments = reset ? mapped : [...state.comments, ...mapped];
    state.totalComments = res.total || state.comments.length;
    state.hasMoreComments = res.hasMore;
  } catch (err) {
    if (isCurrent()) {
      notifyError(`评论加载失败：${getErrorMessage(err)}`);
    }
  } finally {
    if (commentRequestSeq.get(state) === seq) {
      state.commentsLoading = false;
    }
  }
}

export async function expandMiniPlayerSubReplies(
  state: MiniPlayerCommentState,
  rootRpid: string | number,
  notifyError: (message: string) => void
): Promise<void> {
  const comment = state.comments.find((c) => String(c.id) === String(rootRpid));
  if (!comment || comment.subRepliesLoading) return;

  if (!comment.subRepliesPage) comment.subRepliesPage = 1;
  else comment.subRepliesPage++;

  const page = comment.subRepliesPage;
  const originBvid = state.bvid;
  comment.subRepliesLoading = true;
  comment.subRepliesExpanded = true;

  try {
    const aid = await resolveVideoAid(state, originBvid);
    if (!aid || state.bvid !== originBvid) return;

    const res = await bilibiliService.getSubReplies(aid, rootRpid, page, 10);
    if (state.bvid !== originBvid || !state.comments.includes(comment)) return;

    const newReplies = (res.replies || []).map(mapSubReply);
    const existingIds = new Set((comment.replies || []).map((r) => String(r.id)));
    const filtered = newReplies.filter((r) => !existingIds.has(String(r.id)));
    comment.replies = [...(comment.replies || []), ...filtered];
    comment.subRepliesHasMore = res.hasMore;
  } catch (err) {
    if (state.bvid === originBvid && state.comments.includes(comment)) {
      notifyError(`子回复加载失败：${getErrorMessage(err)}`);
    }
  } finally {
    comment.subRepliesLoading = false;
  }
}

export function collapseMiniPlayerSubReplies(
  state: MiniPlayerCommentState,
  rootRpid: string | number
): void {
  const comment = state.comments.find((c) => String(c.id) === String(rootRpid));
  if (comment) {
    comment.subRepliesExpanded = false;
  }
}

export function createLocalMiniPlayerComment(
  reply: Partial<BiliCommentItem> | undefined,
  message: string,
  fallbackUser: { userName?: string; userAvatar?: string }
): BiliMiniPlayerComment {
  const nextId = reply?.rpid ? String(reply.rpid) : `local_${Date.now()}`;
  return {
    id: nextId,
    uname: reply?.uname || fallbackUser.userName || "我",
    avatar: reply?.avatar || fallbackUser.userAvatar || "assets/default-avatar.svg",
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
}
