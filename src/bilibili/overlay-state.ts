import { reactive } from "vue";

export type BiliMessageKind = "reply" | "at" | "like" | "system" | "private";

export type BiliMessageAction =
  | "switch-kind"
  | "mark-known"
  | "mark-all-known"
  | "open-item"
  | "refresh"
  | "open-web"
  | "close";

export type BiliMessageActionHandler = (action: BiliMessageAction, payload?: any) => void;

/**
 * 供主页面 AppOverlays、globals 与 profile.service 共享的极轻量 B 站浮层响应式状态，
 * 避免在 newtab 首屏同步引入完整播放器、消息中心和 bilibili.service。
 */
export const biliOverlayState = reactive({
  theaterOpen: false,
  miniPlayerOpen: false,
  messagePanelOpen: false
});

export const biliMessageMeta = reactive<{
  userAvatar: string;
  userName: string;
  userMid: string;
  unreadCounts: Record<BiliMessageKind, number>;
}>({
  userAvatar: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  userMid: "",
  unreadCounts: {
    reply: 0,
    at: 0,
    like: 0,
    system: 0,
    private: 0
  }
});

export const biliMessageActionHandlers = new Set<BiliMessageActionHandler>();

export function updateBiliMessageMeta(partial: {
  userAvatar?: string;
  userName?: string;
  userMid?: string;
  unreadCounts?: Partial<Record<BiliMessageKind, number>>;
}): void {
  if (partial.userAvatar !== undefined) biliMessageMeta.userAvatar = partial.userAvatar;
  if (partial.userName !== undefined) biliMessageMeta.userName = partial.userName;
  if (partial.userMid !== undefined) biliMessageMeta.userMid = partial.userMid;
  if (partial.unreadCounts) {
    Object.assign(biliMessageMeta.unreadCounts, partial.unreadCounts);
  }
}

export function onBiliMessageAction(handler: BiliMessageActionHandler): () => void {
  biliMessageActionHandlers.add(handler);
  return () => {
    biliMessageActionHandlers.delete(handler);
  };
}
