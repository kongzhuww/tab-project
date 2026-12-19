import { reactive } from "vue";
import type { BiliUpVideoOrder } from "./up-videos";

export type BiliUpPreviewMode = "popover" | "space";

export interface BiliUpPreviewVideo {
  bvid: string;
  title: string;
  cover: string;
  duration: string;
  playCount: string;
  danmaku?: string;
  published: string;
  isNew?: boolean;
  url: string;
}

export interface BiliUpSpaceQuery {
  page: number;
  order: BiliUpVideoOrder;
  keyword: string;
}

export interface BiliUpPreviewState {
  open: boolean;
  mode: BiliUpPreviewMode;
  loading: boolean;
  profileLoading: boolean;
  error: string;
  sourceNote: string;
  mid: string;
  name: string;
  face: string;
  sign: string;
  level: number;
  topPhoto: string;
  officialTitle: string;
  followingCount: number | null;
  followerCount: number | null;
  likesCount: number | null;
  viewsCount: number | null;
  followed: boolean;
  blocked: boolean;
  submitting: boolean;
  blockSubmitting: boolean;
  order: BiliUpVideoOrder;
  keyword: string;
  page: number;
  pageSize: number;
  totalCount: number;
  left: number;
  top: number;
  videos: BiliUpPreviewVideo[];
  spaceLoading: boolean;
  spaceError: string;
  spaceVideos: BiliUpPreviewVideo[];
}

export const biliUpPreviewState = reactive<BiliUpPreviewState>({
  open: false,
  mode: "popover",
  loading: false,
  profileLoading: false,
  error: "",
  sourceNote: "",
  mid: "",
  name: "",
  face: "",
  sign: "",
  level: 0,
  topPhoto: "",
  officialTitle: "",
  followingCount: null,
  followerCount: null,
  likesCount: null,
  viewsCount: null,
  followed: false,
  blocked: false,
  submitting: false,
  blockSubmitting: false,
  order: "pubdate",
  keyword: "",
  page: 1,
  pageSize: 20,
  totalCount: 0,
  left: 12,
  top: 12,
  videos: [],
  spaceLoading: false,
  spaceError: "",
  spaceVideos: []
});

let previewSeq = 0;
let relationChanged = false;

function beginRelationChange() {
  const seq = previewSeq;
  const mid = biliUpPreviewState.mid;
  return () => seq === previewSeq && mid === biliUpPreviewState.mid;
}

let followHandler: ((follow: boolean) => Promise<boolean> | boolean) | null = null;
let blockHandler: ((block: boolean) => Promise<boolean> | boolean) | null = null;
let queryHandler: ((query: BiliUpSpaceQuery) => Promise<void> | void) | null = null;
let openSpaceHandler: (() => Promise<void> | void) | null = null;
let closeCleanup: (() => void) | null = null;

export const biliUpPreviewController = {
  state: biliUpPreviewState,
  open(
    partial: Partial<BiliUpPreviewState>,
    handler: (follow: boolean) => Promise<boolean> | boolean,
    options?: {
      onBlock?: (block: boolean) => Promise<boolean> | boolean;
      onOpenSpace?: () => Promise<void> | void;
      onQuery?: (query: BiliUpSpaceQuery) => Promise<void> | void;
      onClose?: () => void;
    }
  ): void {
    closeCleanup?.();
    previewSeq++;
    relationChanged = false;
    followHandler = handler;
    blockHandler = options?.onBlock || null;
    openSpaceHandler = options?.onOpenSpace || null;
    queryHandler = options?.onQuery || null;
    closeCleanup = options?.onClose || null;
    Object.assign(
      biliUpPreviewState,
      {
        open: true,
        mode: "popover" as BiliUpPreviewMode,
        loading: true,
        profileLoading: false,
        error: "",
        sourceNote: "",
        level: 0,
        topPhoto: "",
        officialTitle: "",
        followingCount: null,
        followerCount: null,
        likesCount: null,
        viewsCount: null,
        blocked: false,
        submitting: false,
        blockSubmitting: false,
        order: "pubdate" as BiliUpVideoOrder,
        keyword: "",
        page: 1,
        pageSize: 20,
        totalCount: 0,
        videos: [],
        spaceLoading: false,
        spaceError: "",
        spaceVideos: []
      },
      partial
    );
  },
  update(partial: Partial<BiliUpPreviewState>): void {
    // Late profile and relation reads must not undo a committed user action.
    if (relationChanged) {
      const { followed, blocked, ...profile } = partial;
      Object.assign(biliUpPreviewState, profile);
    } else {
      Object.assign(biliUpPreviewState, partial);
    }
  },
  openSpace(): void {
    if (!biliUpPreviewState.open) return;
    biliUpPreviewState.mode = "space";
    void openSpaceHandler?.();
  },
  close(): void {
    if (!biliUpPreviewState.submitting && !biliUpPreviewState.blockSubmitting) {
      biliUpPreviewState.open = false;
      biliUpPreviewState.mode = "popover";
      followHandler = null;
      blockHandler = null;
      openSpaceHandler = null;
      queryHandler = null;
      closeCleanup?.();
      closeCleanup = null;
    }
  },
  setOrder(order: BiliUpVideoOrder): void {
    if (biliUpPreviewState.order === order && !biliUpPreviewState.spaceError) return;
    biliUpPreviewState.order = order;
    biliUpPreviewState.page = 1;
    void queryHandler?.({ page: 1, order, keyword: biliUpPreviewState.keyword });
  },
  setKeyword(keyword: string): void {
    const normalized = keyword.trim();
    biliUpPreviewState.keyword = normalized;
    biliUpPreviewState.page = 1;
    void queryHandler?.({ page: 1, order: biliUpPreviewState.order, keyword: normalized });
  },
  setPage(page: number): void {
    const next = Math.max(1, Math.floor(page));
    if (next === biliUpPreviewState.page && !biliUpPreviewState.spaceError) return;
    biliUpPreviewState.page = next;
    void queryHandler?.({ page: next, order: biliUpPreviewState.order, keyword: biliUpPreviewState.keyword });
  },
  retry(): void {
    void queryHandler?.({
      page: biliUpPreviewState.page,
      order: biliUpPreviewState.order,
      keyword: biliUpPreviewState.keyword
    });
  },
  async toggleFollow(): Promise<void> {
    if (!followHandler || biliUpPreviewState.submitting || biliUpPreviewState.blockSubmitting) return;
    const current = beginRelationChange();
    biliUpPreviewState.submitting = true;
    try {
      const next = !biliUpPreviewState.followed;
      if (await followHandler(next) && current()) {
        relationChanged = true;
        biliUpPreviewState.followed = next;
        if (typeof biliUpPreviewState.followerCount === "number") {
          biliUpPreviewState.followerCount = Math.max(0, biliUpPreviewState.followerCount + (next ? 1 : -1));
        }
        if (next) {
          biliUpPreviewState.blocked = false;
        }
      }
    } finally {
      if (current()) biliUpPreviewState.submitting = false;
    }
  },
  async toggleBlock(): Promise<void> {
    if (!blockHandler || biliUpPreviewState.submitting || biliUpPreviewState.blockSubmitting) return;
    const current = beginRelationChange();
    biliUpPreviewState.blockSubmitting = true;
    try {
      const next = !biliUpPreviewState.blocked;
      if (await blockHandler(next) && current()) {
        relationChanged = true;
        biliUpPreviewState.blocked = next;
        if (next && biliUpPreviewState.followed) {
          biliUpPreviewState.followed = false;
          if (typeof biliUpPreviewState.followerCount === "number") {
            biliUpPreviewState.followerCount = Math.max(0, biliUpPreviewState.followerCount - 1);
          }
        }
      }
    } finally {
      if (current()) biliUpPreviewState.blockSubmitting = false;
    }
  }
};

if (typeof window !== "undefined") {
  (window as any).LogicWeaverBiliUpPreview = biliUpPreviewController;
}
