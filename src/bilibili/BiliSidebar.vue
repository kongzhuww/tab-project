<template>
  <aside class="fo-bili-sidebar">
    <WorkspaceChannels :collapsed="isFeaturesCollapsed" :count="5" :items="channelItems"
      :title="t('bili.channel.title')"
      :action="isFeaturesCollapsed ? t('bili.channel.expand') : t('bili.channel.collapse')"
      :tip="isFeaturesCollapsed ? t('bili.channel.expandTip') : t('bili.channel.collapseTip')"
      @toggle="toggleFeatures" />

    <div class="fo-sidebar-favorite-hub">
      <div class="fo-sidebar-sub-main"><span class="fo-sidebar-sub-icon">📁</span><div class="fo-sidebar-sub-text"><strong>{{ t('bili.channel.foldersHub') }}</strong><small>{{ t('bili.channel.foldersHubSub') }}</small></div></div>
      <button class="fo-sidebar-hub-add" type="button" :title="t('bili.channel.createFolderTip')" :aria-label="t('bili.channel.createFolderTip')" @click="dispatch('create-bili-folder')">＋</button>
    </div>

    <div v-if="organizer.isTargetPickMode" class="fo-move-target-banner">
      <div class="fo-move-target-tip">
        <span class="fo-move-target-dot"></span>
        <span>请点击<strong>自建收藏夹</strong>移入</span>
      </div>
      <button
        type="button"
        class="fo-move-target-cancel"
        title="取消移动 (按 Esc 也可取消)"
        @click="dispatch('organizer-cancel-move-target')"
      >
        <AppIcon name="close" :size="11" />
        <span>取消</span>
      </button>
    </div>

    <TransitionGroup
      ref="folderListRef"
      tag="nav"
      name="fo-folder-tree"
      class="fo-bili-folder-list"
      :class="{ 'is-folder-dragging': Boolean(draggingFolderId) }"
      aria-label="B站收藏夹"
    >
      <template v-for="(folder, index) in organizer.folders" :key="`${folder.group ? 'group' : 'folder'}:${folder.id}`">
        <div v-if="index > 0 && organizer.folders[index - 1]?.kind !== folder.kind" class="fo-bili-section-divider"></div>
        <div
          v-if="index === 0 || organizer.folders[index - 1]?.kind !== folder.kind"
          class="fo-bili-section-head fo-vue-section-head"
          :class="{ 'drag-into': folder.kind === 'created' && dragOverRoot }"
          :data-drop-root="folder.kind === 'created' ? 'true' : undefined"
        >
          <span class="fo-bili-section-title"><b>{{ folder.kind === 'collected' ? '我追的合集/收藏夹' : folder.kind === 'other' ? '其他收藏' : '我创建的收藏夹' }}</b></span>
          <button
            v-if="folder.kind === 'created'"
            class="fo-bili-section-add-btn"
            type="button"
            title="新建插件分组"
            aria-label="新建插件分组"
            @click.stop="dispatch('create-local-group')"
          >＋</button>
        </div>
        <div
          v-if="!folder.group"
          role="button"
          tabindex="0"
          class="fo-bili-folder"
          :class="{
            on: folder.selected,
            dragging: draggingFolderId === folder.id,
            'drag-before': dragOverFolderId === folder.id && dragOverMode === 'before',
            'drag-after': dragOverFolderId === folder.id && dragOverMode === 'after',
            'drag-into': dragOverFolderId === folder.id && dragOverMode === 'into',
            'target-candidate': organizer.isTargetPickMode && folder.kind === 'created' && !folder.selected
          }"
          :data-folder-id="folder.id"
          :data-folder-kind="folder.kind"
          data-folder-group="false"
          :style="{ '--fo-depth': folder.depth }"
          @click="selectFolder(folder)"
          @keydown.enter.prevent="selectFolder(folder)"
          @keydown.space.prevent="selectFolder(folder)"
          @pointerdown="onFolderPointerDown($event, folder)"
        >
          <i class="fo-folder-icon" aria-hidden="true"></i><span>{{ folder.title }}</span><small>{{ folder.count }}</small>
        </div>
        <div
          v-else
          class="fo-bili-group-label"
          :class="{
            collapsed: folder.collapsed,
            dragging: draggingFolderId === folder.id,
            'drag-before': dragOverFolderId === folder.id && dragOverMode === 'before',
            'drag-after': dragOverFolderId === folder.id && dragOverMode === 'after',
            'drag-into': dragOverFolderId === folder.id && dragOverMode === 'into'
          }"
          :data-folder-id="folder.id"
          :data-folder-kind="folder.kind"
          data-folder-group="true"
          :style="{ '--fo-depth': folder.depth }"
          role="button"
          tabindex="0"
          :aria-expanded="!folder.collapsed"
          @click="selectFolder(folder)"
          @keydown.enter.prevent="selectFolder(folder)"
          @keydown.space.prevent="selectFolder(folder)"
          @pointerdown="onFolderPointerDown($event, folder)"
        >
          <i class="fo-group-caret" :class="{ 'is-open': !folder.collapsed }" aria-hidden="true">›</i><i class="fo-folder-icon" aria-hidden="true"></i><span>{{ folder.title }}</span><small>{{ folder.count }}</small>
        </div>
      </template>
      <p v-if="!organizer.loading && !organizer.error && !organizer.folders.length" key="__empty__" class="muted small">暂无可用收藏夹。</p>
    </TransitionGroup>
    <Teleport to="body">
      <div
        v-if="draggingFolderId"
        class="fo-folder-drag-ghost"
        :style="{ left: `${dragGhostPos.x}px`, top: `${dragGhostPos.y}px` }"
        aria-hidden="true"
      >
        <i class="fo-folder-icon"></i>
        <span>{{ draggingFolderTitle }}</span>
      </div>
    </Teleport>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { AppIcon, WorkspaceChannels, type WorkspaceChannelItem } from "../sdk/ui";
import { t } from "../i18n";
import type { BiliOrganizerFolderView } from "./bili-favorites-store";
import { useBiliWorkspaceSession } from "./bili-workspace-session";

const { organizer, dispatch, search } = useBiliWorkspaceSession();

const isFeaturesCollapsed = ref<boolean>(
  typeof localStorage !== "undefined" && localStorage.getItem("bili_sidebar_features_collapsed") === "true"
);

const channelItems = computed<WorkspaceChannelItem[]>(() => ([
  ["cache", "💾", "LOCAL", "cacheVideo", "cache", "open-cache"],
  ["following", "📺", "FEED", "following", "following", "open-following"],
  ["recommend", "✨", "FOR YOU", "forYou", "recommendations", "open-recommendations"],
  ["radio", "📻", "RADIO", "radio", "radio", "open-radio"],
] as const).map(([tone, icon, badge, text, mode, action]) => ({
  id: "fo-sidebar-" + tone + "-btn", tone, icon, badge, active: organizer.value.mode === mode,
  label: t(("bili.channel." + text) as Parameters<typeof t>[0]), detail: t(("bili.channel." + text + "Sub") as Parameters<typeof t>[0]),
  tip: t(("bili.channel." + text + "Tip") as Parameters<typeof t>[0]), select: () => dispatch(action),
})));
function toggleFeatures(): void {
  isFeaturesCollapsed.value = !isFeaturesCollapsed.value;
  try {
    localStorage.setItem("bili_sidebar_features_collapsed", String(isFeaturesCollapsed.value));
  } catch {}
}

function selectFolder(folder: BiliOrganizerFolderView): void {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  if (!folder.group) search.closeSearchPage();
  dispatch(folder.group ? "toggle-folder-group" : "select-folder", { id: folder.id, kind: folder.kind });
}

const folderListRef = ref<{ $el?: HTMLElement } | HTMLElement | null>(null);
const draggingFolderId = ref<string>("");
const draggingFolderTitle = ref<string>("");
const dragOverFolderId = ref<string>("");
const dragOverMode = ref<"before" | "after" | "into">("before");
const dragOverRoot = ref<boolean>(false);
const dragGhostPos = ref<{ x: number; y: number }>({ x: 0, y: 0 });

let pendingDrag: { id: string; title: string; pointerId: number; startX: number; startY: number } | null = null;
let lastPointerX = 0;
let lastPointerY = 0;
let suppressNextClick = false;
let pointerListenersBound = false;
let autoScrollRaf = 0;
let autoScrollSpeed = 0;
let autoScrollTarget: HTMLElement | null = null;
let savedTargetScrollBehavior = "";

function restoreScrollBehavior(): void {
  if (autoScrollTarget) {
    autoScrollTarget.style.scrollBehavior = savedTargetScrollBehavior;
    autoScrollTarget = null;
    savedTargetScrollBehavior = "";
  }
}

function stopAutoScroll(): void {
  autoScrollSpeed = 0;
  if (autoScrollRaf) {
    cancelAnimationFrame(autoScrollRaf);
    autoScrollRaf = 0;
  }
  restoreScrollBehavior();
}

function getFolderListEl(): HTMLElement | null {
  const raw = folderListRef.value;
  if (!raw) return null;
  if (raw instanceof HTMLElement) return raw;
  return raw.$el instanceof HTMLElement ? raw.$el : null;
}

function resolveScrollContainer(): HTMLElement | null {
  const list = getFolderListEl();
  if (list && list.scrollHeight > list.clientHeight + 1) {
    return list;
  }
  let el = list?.parentElement || null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if ((overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") && el.scrollHeight > el.clientHeight + 1) {
      return el;
    }
    el = el.parentElement;
  }
  const docEl = document.scrollingElement as HTMLElement | null;
  if (docEl && docEl.scrollHeight > docEl.clientHeight + 1) {
    return docEl;
  }
  return list;
}

function hitTestDropTarget(clientX: number, clientY: number): void {
  if (!draggingFolderId.value || typeof document === "undefined") return;
  const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
  const rootEl = el?.closest("[data-drop-root='true']") as HTMLElement | null;
  if (rootEl) {
    dragOverRoot.value = true;
    dragOverFolderId.value = "";
    return;
  }
  const itemEl = el?.closest(".fo-bili-folder, .fo-bili-group-label") as HTMLElement | null;
  if (!itemEl) {
    dragOverRoot.value = false;
    dragOverFolderId.value = "";
    return;
  }
  const targetId = itemEl.getAttribute("data-folder-id") || "";
  const targetKind = itemEl.getAttribute("data-folder-kind") || "";
  const isGroup = itemEl.getAttribute("data-folder-group") === "true";
  if (!targetId || targetKind !== "created" || targetId === draggingFolderId.value) {
    dragOverRoot.value = false;
    dragOverFolderId.value = "";
    return;
  }
  const bounds = itemEl.getBoundingClientRect();
  const ratio = (clientY - bounds.top) / Math.max(1, bounds.height);
  dragOverRoot.value = false;
  dragOverFolderId.value = targetId;
  dragOverMode.value = isGroup && ratio > 0.25 && ratio < 0.75 ? "into" : (ratio >= 0.5 ? "after" : "before");
}

function stepAutoScroll(): void {
  autoScrollRaf = 0;
  const target = autoScrollTarget || resolveScrollContainer();
  if (!target || !draggingFolderId.value || !autoScrollSpeed) return;
  const maxScroll = Math.max(0, target.scrollHeight - target.clientHeight);
  if ((autoScrollSpeed < 0 && target.scrollTop <= 0) || (autoScrollSpeed > 0 && target.scrollTop >= maxScroll)) {
    return;
  }
  const prevTop = target.scrollTop;
  target.scrollTop = Math.max(0, Math.min(maxScroll, prevTop + autoScrollSpeed));
  if (target.scrollTop !== prevTop) {
    hitTestDropTarget(lastPointerX, lastPointerY);
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }
}

function updateAutoScroll(clientY: number): void {
  if (!draggingFolderId.value) {
    stopAutoScroll();
    return;
  }
  const target = resolveScrollContainer();
  if (!target || target.scrollHeight <= target.clientHeight + 1) {
    stopAutoScroll();
    return;
  }
  if (autoScrollTarget !== target) {
    restoreScrollBehavior();
    autoScrollTarget = target;
    savedTargetScrollBehavior = target.style.scrollBehavior;
    target.style.scrollBehavior = "auto";
  }
  const isDocScroller = target === document.scrollingElement;
  const rect = isDocScroller
    ? { top: 0, bottom: window.innerHeight, height: window.innerHeight }
    : target.getBoundingClientRect();
  const edge = Math.min(56, Math.max(32, Math.round(rect.height * 0.16)));
  let speed = 0;
  if (clientY < rect.top + edge) {
    const ratio = Math.min(1.5, Math.max(0, (rect.top + edge - clientY) / edge));
    speed = -Math.round(5 + ratio * 12);
  } else if (clientY > rect.bottom - edge) {
    const ratio = Math.min(1.5, Math.max(0, (clientY - (rect.bottom - edge)) / edge));
    speed = Math.round(5 + ratio * 12);
  }
  if (!speed) {
    autoScrollSpeed = 0;
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = 0;
    }
    return;
  }
  autoScrollSpeed = speed;
  if (!autoScrollRaf) {
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }
}

// HTML5 原生拖拽期间 Chromium 会吞掉 wheel 事件，使用 Pointer 拖拽才能边拖边滚滚轮
function onDragWheel(event: WheelEvent): void {
  if (!draggingFolderId.value) return;
  const target = resolveScrollContainer();
  if (!target || target.scrollHeight <= target.clientHeight + 1) return;
  event.preventDefault();
  event.stopPropagation();
  const prevBehavior = target.style.scrollBehavior;
  target.style.scrollBehavior = "auto";
  const maxScroll = Math.max(0, target.scrollHeight - target.clientHeight);
  target.scrollTop = Math.max(0, Math.min(maxScroll, target.scrollTop + event.deltaY));
  if (autoScrollTarget !== target) {
    target.style.scrollBehavior = prevBehavior;
  }
  hitTestDropTarget(lastPointerX, lastPointerY);
}

function onPointerMove(event: PointerEvent): void {
  if (!pendingDrag || event.pointerId !== pendingDrag.pointerId) return;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  if (!draggingFolderId.value) {
    if (Math.hypot(event.clientX - pendingDrag.startX, event.clientY - pendingDrag.startY) < 5) return;
    draggingFolderId.value = pendingDrag.id;
    draggingFolderTitle.value = pendingDrag.title;
    suppressNextClick = true;
    window.setTimeout(() => {
      if (!draggingFolderId.value) suppressNextClick = false;
    }, 300);
  }
  dragGhostPos.value = { x: event.clientX + 12, y: event.clientY + 12 };
  hitTestDropTarget(event.clientX, event.clientY);
  updateAutoScroll(event.clientY);
}

function onPointerUp(event: PointerEvent): void {
  if (!pendingDrag || event.pointerId !== pendingDrag.pointerId) return;
  const sourceId = draggingFolderId.value;
  if (sourceId) {
    const targetRoot = dragOverRoot.value;
    const targetId = dragOverFolderId.value;
    const mode = dragOverMode.value;
    endFolderDrag();
    window.setTimeout(() => { suppressNextClick = false; }, 0);
    if (targetRoot) {
      dispatch("move-folder-node", { sourceId, targetId: "root", mode: "into" });
    } else if (targetId && targetId !== sourceId) {
      dispatch("move-folder-node", { sourceId, targetId, mode });
    }
    return;
  }
  endFolderDrag();
}

function onDragKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && (pendingDrag || draggingFolderId.value)) {
    event.preventDefault();
    endFolderDrag();
  }
}

function bindPointerListeners(): void {
  if (pointerListenersBound || typeof window === "undefined") return;
  window.addEventListener("pointermove", onPointerMove, true);
  window.addEventListener("pointerup", onPointerUp, true);
  window.addEventListener("pointercancel", onPointerUp, true);
  window.addEventListener("wheel", onDragWheel, { passive: false, capture: true });
  window.addEventListener("keydown", onDragKeydown, true);
  window.addEventListener("blur", endFolderDrag);
  pointerListenersBound = true;
}

function unbindPointerListeners(): void {
  if (!pointerListenersBound || typeof window === "undefined") return;
  window.removeEventListener("pointermove", onPointerMove, true);
  window.removeEventListener("pointerup", onPointerUp, true);
  window.removeEventListener("pointercancel", onPointerUp, true);
  window.removeEventListener("wheel", onDragWheel, true);
  window.removeEventListener("keydown", onDragKeydown, true);
  window.removeEventListener("blur", endFolderDrag);
  pointerListenersBound = false;
}

function onFolderPointerDown(event: PointerEvent, folder: BiliOrganizerFolderView): void {
  if (event.button !== 0 || folder.kind !== "created" || organizer.value.isTargetPickMode) return;
  suppressNextClick = false;
  pendingDrag = {
    id: folder.id,
    title: folder.title,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
  };
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  bindPointerListeners();
}

function endFolderDrag(): void {
  unbindPointerListeners();
  stopAutoScroll();
  pendingDrag = null;
  draggingFolderId.value = "";
  draggingFolderTitle.value = "";
  dragOverFolderId.value = "";
  dragOverRoot.value = false;
}

onBeforeUnmount(endFolderDrag);
</script>
