import { computed, inject, provide, ref, type ComputedRef, type InjectionKey, type Ref } from "vue";
import { biliFavoritesController, biliFavoritesState, type BiliOrganizerVideoView } from "./bili-favorites-store";
import { bilibiliChannelService } from "../services/bilibili-channel.service";
import { useBiliSearch } from "./useBiliSearch";

export interface BiliWorkspaceSession {
  organizer: ComputedRef<typeof biliFavoritesState.organizer>;
  recommendationHostActive: Ref<boolean>;
  organizerMain: Ref<HTMLElement | null>;
  gridColumns: Ref<number>;
  gridPageSize: ComputedRef<number>;
  openMenuId: Ref<string>;
  setOrganizerMain: (el: HTMLElement | null) => void;
  scrollOrganizerTop: () => void;
  dispatch: (action: Parameters<typeof biliFavoritesController.dispatch>[0], payload?: unknown) => void;
  toggleVideoMenu: (id: string) => void;
  openVideoContextMenu: (event: MouseEvent, video: BiliOrganizerVideoView, fromFolder?: boolean) => void;
  openUpPreview: (event: MouseEvent, up: { mid?: string | number; name?: string; face?: string; sign?: string }) => void;
  search: ReturnType<typeof useBiliSearch>;
}

const BILI_WORKSPACE_SESSION_KEY: InjectionKey<BiliWorkspaceSession> = Symbol("bili-workspace-session");

export function provideBiliWorkspaceSession(session: BiliWorkspaceSession): void {
  provide(BILI_WORKSPACE_SESSION_KEY, session);
}

export function useBiliWorkspaceSession(): BiliWorkspaceSession {
  const session = inject(BILI_WORKSPACE_SESSION_KEY);
  if (!session) throw new Error("useBiliWorkspaceSession() called without provideBiliWorkspaceSession()");
  return session;
}

export function createBiliWorkspaceSession(
  recommendationHostActive: Ref<boolean>,
  openMenuId: Ref<string>,
  openVideoContextMenu: (event: MouseEvent, video: BiliOrganizerVideoView, fromFolder?: boolean) => void
) {
  const organizer = computed(() => biliFavoritesState.organizer);
  const organizerMain = ref<HTMLElement | null>(null);
  const gridColumns = ref(7);
  const gridPageSize = computed(() => gridColumns.value * 3);

  function setOrganizerMain(el: HTMLElement | null): void {
    organizerMain.value = el;
  }

  function scrollOrganizerTop(): void {
    organizerMain.value?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function dispatch(action: Parameters<typeof biliFavoritesController.dispatch>[0], payload?: unknown): void {
    biliFavoritesController.dispatch(action, payload);
  }

  function toggleVideoMenu(id: string): void {
    openMenuId.value = openMenuId.value === id ? "" : id;
  }

  function openUpPreview(
    event: MouseEvent,
    up: { mid?: string | number; name?: string; face?: string; sign?: string }
  ): void {
    if (!up.mid && !up.name) return;
    bilibiliChannelService.showUpRecentVideosPreview(
      {
        preventDefault: () => event.preventDefault(),
        stopPropagation: () => event.stopPropagation(),
        clientX: event.clientX,
        clientY: event.clientY,
      },
      {
        mid: up.mid || "",
        name: up.name || "UP主",
        face: up.face || "",
        sign: up.sign || "",
      }
    );
  }

  const search = useBiliSearch(openVideoContextMenu);

  return {
    organizer,
    recommendationHostActive,
    organizerMain,
    gridColumns,
    gridPageSize,
    openMenuId,
    setOrganizerMain,
    scrollOrganizerTop,
    dispatch,
    toggleVideoMenu,
    openVideoContextMenu,
    openUpPreview,
    search,
  };
}
