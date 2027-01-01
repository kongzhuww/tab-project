<script setup lang="ts">
import { revealLocated } from "../sdk/ui/locate-feedback";
import { useContentSwitchMotion } from "../sdk/ui/useContentSwitchMotion";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { useSectionTabDrag, type SectionMoveCommit } from "../bookmarks/section-tab-drag";
import type { BoardFolderItem, BoardLinkItem, BoardNodeItem } from "./board-types";
import BoardFolderDialog from "./BoardFolderDialog.vue";
import { bookView, type ChangeMaterial } from "../bookmarks/book-materials";
import BookmarkBookDialog from "../bookmarks/BookmarkBookDialog.vue";
import BookmarkHoverBubble from "../bookmarks/BookmarkHoverBubble.vue";
import BoardTiles from "./BoardTiles.vue";
import LauncherTileContent from "./LauncherTileContent.vue";
import SectionCreatePopover from "./SectionCreatePopover.vue";
import { useLauncherPointerDrag, type LauncherTileHit } from "./useLauncherPointerDrag";
import { setBookSlotPosition } from "../bookmarks/bookmark-books";

export interface BoardSectionTab {
  id: string;
  title: string;
  parentId?: string;
  movable?: boolean;
  tooltip?: string;
}

const props = withDefaults(
  defineProps<{
    headerTarget?: string;
    tabAriaLabel?: string;
    sources?: { id: string; title: string }[];
    sourceId?: string;
    sourceSelectDisabled?: boolean;
    sections: BoardSectionTab[];
    activeSectionId: string;
    rootDropId: string;
    rootItems: BoardNodeItem[];
    folders: ReadonlyMap<string, BoardFolderItem>;
    sizes?: Record<string, "small" | "large">;
    loading: boolean;
    busy: boolean;
    writeBlocked?: boolean;
    hasData?: boolean;
    statusText?: string;
    canRefresh?: boolean;
    emptyText?: string;
    folderEmptyText?: string;
    dialogWindowId?: string;
    dialogStoragePrefix?: string;
    dialogAriaLabel?: string;
    createSectionTitle?: string;
    createSectionPlaceholder?: string;
    createSectionMaxlength?: number;
    createSection?: (name: string) => Promise<void>;
    isLinkHighlighted?: (item: BoardLinkItem) => boolean;
    isBook?: (folder: BoardFolderItem) => boolean;
    renameFolder?: (folder: BoardFolderItem, nextTitle: string) => Promise<string>;
    changeMaterial?: ChangeMaterial;
    moveBookItem?: (item: BoardLinkItem, targetIndex: number) => Promise<void>;
    removeBookItem?: (item: BoardLinkItem) => Promise<void>;
    folderTitle?: (folder: BoardFolderItem) => string;
    linkTitle?: (link: BoardLinkItem) => string;
    acceptsDrop: (item: BoardNodeItem, targetId: string) => boolean;
    beforeInteraction?: () => boolean;
    commitTileMove: (
      item: BoardNodeItem,
      parentId: string,
      beforeId?: string,
      atEnd?: boolean
    ) => Promise<void>;
    commitTabMove: (move: SectionMoveCommit<BoardSectionTab>) => Promise<void>;
  }>(),
  {
    headerTarget: "",
    tabAriaLabel: "分区板块",
    sources: () => [],
    sourceId: "",
    sourceSelectDisabled: false,
    sizes: () => ({}),
    writeBlocked: false,
    hasData: true,
    statusText: "",
    canRefresh: false,
    emptyText: "暂无内容",
    folderEmptyText: "此文件夹暂无内容",
    dialogWindowId: "board-folder",
    dialogStoragePrefix: "lw_win_pos_board_folder_",
    dialogAriaLabel: "文件夹",
    createSectionTitle: "新建板块",
    createSectionPlaceholder: "输入名称回车保存",
    createSectionMaxlength: 100,
  }
);

const emit = defineEmits<{
  "update:sourceId": [value: string];
  selectSource: [value: string];
  selectSection: [id: string];
  refresh: [];
  activateLink: [item: BoardLinkItem, event: MouseEvent | KeyboardEvent];
  tileMenu: [item: BoardNodeItem, event: MouseEvent];
  blankMenu: [parentId: string, event: MouseEvent];
  tabMenu: [tab: BoardSectionTab, event: MouseEvent];
  folderOpened: [folderId: string];
}>();

const headerTargetEl = ref<Element | null>(null);
const sectionTabsRef = ref<HTMLElement | null>(null);
const openedFolderIds = ref<string[]>([]);
const limit = ref(60);
const folderLimits = ref<Record<string, number>>({});
const createSectionAnchor = ref<{ x: number; y: number } | null>(null);
let mounted = true;

function resolveHeaderTarget() {
  if (!mounted || headerTargetEl.value || typeof document === "undefined") return;
  const el = props.headerTarget ? document.querySelector(props.headerTarget) : null;
  if (el) headerTargetEl.value = el;
}

const sourceOptions = computed<CustomSelectOption[]>(() =>
  props.sources.map((s) => ({
    value: s.id,
    label: s.title,
    icon: "🔖",
  }))
);

const dialogFolders = computed(() =>
  openedFolderIds.value
    .map((id) => {
      const folder = props.folders.get(id);
      return folder && props.isBook?.(folder) ? bookView(folder) : folder;
    })
    .filter((item): item is BoardFolderItem => Boolean(item))
);

const itemLookup = computed(() => {
  const items = new Map<string, BoardNodeItem>();
  for (const [id, folder] of props.folders.entries()) {
    items.set(id, folder);
    for (const item of folder.items) items.set(item.id, item);
  }
  for (const item of props.rootItems) {
    items.set(item.id, item);
  }
  return items;
});

function findItem(id: string): BoardNodeItem | undefined {
  return itemLookup.value.get(id);
}

function getContainerItems(parentId: string): BoardNodeItem[] {
  if (parentId === props.rootDropId) return props.rootItems;
  return props.folders.get(parentId)?.items || [];
}

function hitTest(x: number, y: number): LauncherTileHit<BoardNodeItem> | null {
  const elements = document.elementsFromPoint(x, y);
  for (const el of elements) {
    if (el.closest(".folder-menu, .bookmark-board-menu")) return null;
    const dialog = el.closest<HTMLElement>("[data-board-folder-dialog]");
    if (dialog) {
      const tile = el.closest<HTMLElement>("[data-board-node]");
      const slotEl = el.closest<HTMLElement>("[data-book-slot]");
      const parsedSlot = slotEl ? Number(slotEl.dataset.bookSlot) : NaN;
      const grid =
        tile?.closest<HTMLElement>("[data-board-grid]") ||
        el.closest<HTMLElement>("[data-board-grid], [data-board-drop]");
      const parentId =
        grid?.dataset.boardGrid || grid?.dataset.boardDrop || dialog.dataset.boardFolderDialog!;
      return {
        parentId,
        element: slotEl || tile || grid || dialog,
        item: tile ? findItem(tile.dataset.boardNode!) : undefined,
        openedDialog: true,
        bookSlot: Number.isInteger(parsedSlot) && parsedSlot >= 0 ? parsedSlot : undefined,
      };
    }
    const tab = el.closest<HTMLElement>("[data-board-section]");
    if (tab) {
      return { parentId: tab.dataset.boardSection!, element: tab, container: true };
    }
    const tile = el.closest<HTMLElement>("[data-board-node]");
    if (tile) {
      const grid = tile.closest<HTMLElement>("[data-board-grid]");
      if (grid) {
        return {
          parentId: grid.dataset.boardGrid!,
          element: tile,
          item: findItem(tile.dataset.boardNode!),
        };
      }
    }
    const drop = el.closest<HTMLElement>("[data-board-grid], [data-board-drop]");
    if (drop) {
      return { parentId: drop.dataset.boardGrid || drop.dataset.boardDrop!, element: drop };
    }
  }
  return null;
}

const drag = useLauncherPointerDrag<BoardNodeItem>({
  enabled: () => !props.writeBlocked,
  parentOf: (item) => item.parentId || "",
  items: getContainerItems,
  isFolder: (item) => item.kind === "folder",
  accepts: props.acceptsDrop,
  hit: hitTest,
  isOpenedContainer: (parentId) => openedFolderIds.value.includes(parentId),
  hasOpenedContainer: () => openedFolderIds.value.length > 0,
  beforeStart: () => {
    if (props.beforeInteraction && !props.beforeInteraction()) return false;
    tabDrag.cancel();
    return true;
  },
  commit: async (item, parentId, beforeId, atEnd, bookSlot) => {
    try {
      if (bookSlot !== undefined && item.kind === "link") {
        const currentLinks = (dialogFolders.value.find(folder => folder.id === parentId)?.items || getContainerItems(parentId)).filter((node): node is BoardLinkItem => node.kind === "link");
        setBookSlotPosition(parentId, item, bookSlot, currentLinks);
        if (item.parentId === parentId) return;
      }
      await props.commitTileMove(item, parentId, beforeId, atEnd);
    } catch {
      /* caller status owns failure */
    }
  },
});

const tabDrag = useSectionTabDrag<BoardSectionTab>({
  enabled: () => !props.writeBlocked,
  sections: () => props.sections,
  container: () => sectionTabsRef.value,
  isMovable: (tab) => Boolean(tab.movable),
  beforeStart: () => {
    if (props.beforeInteraction && !props.beforeInteraction()) return false;
    drag.cancel();
    return true;
  },
  commit: async (move) => {
    try {
      await props.commitTabMove(move);
    } catch {
      /* caller status owns failure */
    }
  },
});

const draggedId = drag.activeId;
const overFolder = drag.overFolder;
const overBookSlot = drag.overBookSlot;
const ghost = drag.ghost;
// 跟手位移完全由拖拽控制器写入，避免父组件刷新时被 Vue 的 style 补丁覆盖。
const ghostStyle = computed(() => ghost.value ? {
  width: ghost.value.width + 'px',
  height: ghost.value.height + 'px',
} : undefined);
const previews = drag.previews;
const tabDragId = tabDrag.activeId;
const { panelRef: sectionPanelRef, stop: stopSectionMotion } = useContentSwitchMotion(
  () => props.activeSectionId,
  {
    suspended: () => Boolean(draggedId.value || tabDragId.value),
    direction: (next, previous) => {
      const from = props.sections.findIndex(item => item.id === previous);
      const to = props.sections.findIndex(item => item.id === next);
      return from < 0 || to < 0 || from === to ? 0 : to > from ? 1 : -1;
    },
  },
);

const displayedSections = computed(() => tabDrag.previews.value || props.sections);
const displayedRootItems = computed(
  () => previews.value[props.rootDropId] || props.rootItems
);
const visibleRootItems = computed(() => displayedRootItems.value.slice(0, limit.value));
const visibleFolderItems = computed(() => new Map(
  dialogFolders.value.map(folder => [folder.id, getFolderItems(folder).slice(0, getFolderLimit(folder.id))]),
));

function getFolderItems(folder: BoardFolderItem): BoardNodeItem[] {
  return previews.value[folder.id] || folder.items;
}

function getFolderLimit(folderId: string): number {
  return folderLimits.value[folderId] || 60;
}

function showMoreFolderItems(folderId: string) {
  folderLimits.value = { ...folderLimits.value, [folderId]: getFolderLimit(folderId) + 60 };
}

function onRootScroll(event: Event) {
  const el = event.currentTarget as HTMLElement | null;
  if (!el || displayedRootItems.value.length <= limit.value) return;
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 120) {
    limit.value += 60;
  }
}

function onFolderScroll(folderId: string, event: Event) {
  const el = event.currentTarget as HTMLElement | null;
  const folder = dialogFolders.value.find((item) => item.id === folderId);
  if (!el || !folder) return;
  const scrollTarget = el.scrollHeight > el.clientHeight ? el : el.parentElement;
  if (!scrollTarget) return;
  if (getFolderItems(folder).length <= getFolderLimit(folderId)) return;
  if (scrollTarget.scrollHeight - scrollTarget.scrollTop - scrollTarget.clientHeight <= 120) {
    showMoreFolderItems(folderId);
  }
}

let autoLoadObserver: IntersectionObserver | null = null;
function bindSentinel(el: Element | null) {
  if (!el || typeof IntersectionObserver === "undefined") return;
  if (!autoLoadObserver) {
    autoLoadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          const folderId = target.dataset.sentinelFolder;
          if (folderId) {
            const folder = dialogFolders.value.find((item) => item.id === folderId);
            if (folder && getFolderItems(folder).length > getFolderLimit(folderId)) {
              showMoreFolderItems(folderId);
            }
          } else if (displayedRootItems.value.length > limit.value) {
            limit.value += 60;
          }
        }
      },
      { rootMargin: "160px" }
    );
  }
  autoLoadObserver.observe(el);
}

onUnmounted(() => {
  autoLoadObserver?.disconnect();
  autoLoadObserver = null;
});

function openCreateSectionMenu(event: MouseEvent) {
  if (!props.createSection || props.busy || props.writeBlocked) return;
  if (props.beforeInteraction && !props.beforeInteraction()) return;
  drag.cancel();
  tabDrag.cancel();
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  createSectionAnchor.value = { x: rect.left, y: rect.bottom + 6 };
}

function closeCreateSectionMenu() {
  createSectionAnchor.value = null;
}

function selectSection(id: string) {
  if (tabDrag.suppressClick() || props.busy) return;
  if (props.beforeInteraction && !props.beforeInteraction()) return;
  closeCreateSectionMenu();
  drag.cancel();
  tabDrag.cancel();
  limit.value = 60;
  emit("selectSection", id);
}

function focusFolder(folderId: string) {
  if (!openedFolderIds.value.includes(folderId)) return;
  if (openedFolderIds.value[openedFolderIds.value.length - 1] === folderId) return;
  openedFolderIds.value = [...openedFolderIds.value.filter((id) => id !== folderId), folderId];
}

function openFolder(folder: BoardFolderItem) {
  if (props.busy) return;
  if (props.beforeInteraction && !props.beforeInteraction()) return;
  drag.cancel();
  tabDrag.cancel();
  emit("folderOpened", folder.id);
  if (openedFolderIds.value.includes(folder.id)) {
    focusFolder(folder.id);
    return;
  }
  openedFolderIds.value = [...openedFolderIds.value, folder.id];
  if (!folderLimits.value[folder.id]) {
    folderLimits.value = { ...folderLimits.value, [folder.id]: 60 };
  }
}

function closeFolder(folderId?: string) {
  if (props.busy) return;
  if (props.beforeInteraction && !props.beforeInteraction()) return;
  drag.cancel();
  if (folderId) {
    openedFolderIds.value = openedFolderIds.value.filter((id) => id !== folderId);
  } else {
    openedFolderIds.value = [];
  }
}

function canGoUpFolder(folderId: string): boolean {
  const current = props.folders.get(folderId);
  const parentId = current?.parentId;
  const parent = parentId ? props.folders.get(parentId) : undefined;
  return Boolean(parent && parent.id !== props.activeSectionId && parent.id !== props.rootDropId);
}

function goUp(folderId: string) {
  const current = props.folders.get(folderId);
  const parentId = current?.parentId;
  const parent = parentId ? props.folders.get(parentId) : undefined;
  if (!parent || parent.id === props.activeSectionId || parent.id === props.rootDropId) {
    closeFolder(folderId);
    return;
  }
  emit("folderOpened", parent.id);
  if (openedFolderIds.value.includes(parent.id)) {
    closeFolder(folderId);
    focusFolder(parent.id);
  } else {
    openedFolderIds.value = openedFolderIds.value.map((id) => (id === folderId ? parent.id : id));
    if (!folderLimits.value[parent.id]) {
      folderLimits.value = { ...folderLimits.value, [parent.id]: 60 };
    }
  }
}

function activate(item: BoardNodeItem, event: MouseEvent | KeyboardEvent) {
  if (drag.suppressClick() || props.busy) {
    event.preventDefault();
    return;
  }
  if (item.kind === "folder") {
    openFolder(item);
    return;
  }
  emit("activateLink", item, event);
}

function handleBlankContextMenu(parentId: string, event: MouseEvent) {
  if (!parentId) return;
  if (
    (event.target as HTMLElement).closest(
      "[data-board-node], button, input, .launcher-folder-title-box"
    )
  ) {
    return;
  }
  emit("blankMenu", parentId, event);
}

function handleSourceChange(value: string | number) {
  const next = String(value);
  emit("update:sourceId", next);
  emit("selectSource", next);
}

watch(
  () => props.folders,
  (folders) => {
    if (openedFolderIds.value.length) {
      openedFolderIds.value = openedFolderIds.value.filter((id) => folders.has(id));
    }
  }
);

onMounted(() => {
  resolveHeaderTarget();
  if (!headerTargetEl.value) void nextTick(resolveHeaderTarget);
});

onUnmounted(() => {
  mounted = false;
  drag.cancel();
  tabDrag.cancel();
});

defineExpose({
  cancelDrag() {
    closeCreateSectionMenu();
    drag.cancel();
    tabDrag.cancel();
  },
  openFolder,
  async revealRootItem(id: string) {
    const index = props.rootItems.findIndex(item => item.id === id);
    if (index < 0) return false;
    limit.value = Math.max(limit.value, index + 1);
    return revealLocated(() => document.querySelector<HTMLElement>('[data-board-drop="' + CSS.escape(props.rootDropId) + '"] [data-board-node="' + CSS.escape(id) + '"]'));
  },
  closeFolder,
  syncOpenedFolders(validIds: ReadonlySet<string>) {
    openedFolderIds.value = openedFolderIds.value.filter((id) => validIds.has(id));
  },
  resetPagination() {
    limit.value = 60;
  },
  isDragging() {
    return Boolean(draggedId.value || tabDragId.value);
  },
  resolveHeaderTarget,
});
</script>

<template>
  <div class="bookmark-board home-collection-board" @pointerdown.stop @contextmenu.stop @wheel.stop>
    <Teleport v-if="headerTargetEl" :to="headerTargetEl">
      <div class="bookmark-board-head" @pointerdown.stop @contextmenu.stop>
        <nav
          ref="sectionTabsRef"
          class="launcher-page-tabs bookmark-section-tabs"
          :class="{ 'is-tab-reordering': Boolean(tabDragId) }"
          :aria-label="tabAriaLabel"
          role="tablist"
        >
          <button
            v-for="item in displayedSections"
            :key="item.id"
            :data-board-section="item.id"
            :data-movable="item.movable === false ? 'false' : 'true'"
            type="button"
            role="tab"
            class="launcher-page-tab"
            :aria-selected="activeSectionId === item.id"
            aria-controls="bookmark-section-panel"
            :disabled="busy"
            :title="item.tooltip || item.title"
            :class="{
              active: activeSectionId === item.id,
              'drop-target': overFolder === item.id,
              'is-dragging-tab': tabDragId === item.id,
              'is-fixed-tab': item.movable === false,
            }"
            @pointerdown="tabDrag.start(item, $event)"
            @click="selectSection(item.id)"
            @contextmenu.prevent="closeCreateSectionMenu(); emit('tabMenu', item, $event)"
          >
            {{ item.title }}
          </button>
          <button
            v-if="createSection"
            type="button"
            class="launcher-page-add"
            :title="createSectionTitle"
            :aria-label="createSectionTitle"
            :disabled="busy || writeBlocked"
            @pointerdown.stop
            @click.stop="openCreateSectionMenu($event)"
          >
            +
          </button>
        </nav>
        <div v-if="sources.length > 1" class="bookmark-board-tools">
          <CustomSelect
            :model-value="sourceId"
            :options="sourceOptions"
            :disabled="busy || sourceSelectDisabled"
            size="xs"
            style="width: 110px;"
            @update:model-value="handleSourceChange"
          />
        </div>
      </div>
    </Teleport>

    <span v-if="statusText" class="bookmark-board-status" role="status">
      <span>{{ statusText }}</span>
      <button v-if="canRefresh && !loading" type="button" class="bookmark-status-refresh" @click="emit('refresh')">
        立即刷新
      </button>
    </span>

    <div
      id="bookmark-section-panel"
      ref="sectionPanelRef"
      class="launcher-page-panel bookmark-board-content"
      role="tabpanel"
      :data-board-drop="rootDropId"
      :aria-busy="loading || busy"
      @pointerdown.capture="stopSectionMotion"
      @contextmenu="handleBlankContextMenu(rootDropId, $event)"
      @scroll.passive="onRootScroll"
    >
      <div v-if="loading && !hasData" class="bookmark-board-progress-center" role="status" aria-live="polite">
        <slot name="loading">
          <div class="bookmark-progress-card">
            <div class="bookmark-progress-head">
              <span class="bookmark-progress-title">正在读取收藏…</span>
            </div>
          </div>
        </slot>
      </div>
      <slot v-else-if="!hasData && !displayedRootItems.length" name="empty">
        <p class="bookmark-board-empty">{{ emptyText }}</p>
      </slot>
      <template v-else>
        <BoardTiles
          v-if="displayedRootItems.length"
          :items="visibleRootItems"
          :folder-id="rootDropId"
          :busy="busy"
          :dragged-id="draggedId"
          :over-folder="overFolder"
          :sizes="sizes"
          :is-book="isBook"
          :is-link-highlighted="isLinkHighlighted"
          :folder-title="folderTitle"
          :link-title="linkTitle"
          @pointer-down="drag.start"
          @activate="activate"
          @menu="(item, e) => emit('tileMenu', item, e)"
        />
        <div
          v-if="displayedRootItems.length > limit"
          :ref="(el) => bindSentinel(el as Element | null)"
          class="bookmark-board-sentinel"
          aria-hidden="true"
        />
        <p v-if="!loading && !displayedRootItems.length" class="bookmark-board-empty">
          {{ emptyText }}
        </p>
      </template>
    </div>

    <template v-for="(df, idx) in dialogFolders" :key="df.id">
      <BoardFolderDialog
        v-if="!isBook?.(df)"
        :folder="df"
        :busy="busy || sourceSelectDisabled"
        :status="statusText"
        :can-refresh="canRefresh && !loading"
        :can-go-up="canGoUpFolder(df.id)"
        :stack-index="idx"
        :drop-active="overFolder === df.id"
        :is-top-most="idx === dialogFolders.length - 1"
        :window-id="dialogWindowId"
        :storage-key-prefix="dialogStoragePrefix"
        :aria-label="dialogAriaLabel"
        :rename-folder="renameFolder"
        @focus="focusFolder(df.id)"
        @close="closeFolder(df.id)"
        @up="goUp(df.id)"
        @refresh="emit('refresh')"
      >
        <div
          class="bookmark-folder-drop-area"
          :data-board-drop="df.id"
          @contextmenu="handleBlankContextMenu(df.id, $event)"
          @scroll.passive="onFolderScroll(df.id, $event)"
        >
          <BoardTiles
            :items="visibleFolderItems.get(df.id) || []"
            :folder-id="df.id"
            :busy="busy"
            :dragged-id="draggedId"
            :over-folder="overFolder"
            :sizes="sizes"
            :is-book="isBook"
            :is-link-highlighted="isLinkHighlighted"
            :folder-title="folderTitle"
            :link-title="linkTitle"
            @pointer-down="drag.start"
            @activate="activate"
            @menu="(item, e) => emit('tileMenu', item, e)"
          />
          <div
            v-if="getFolderItems(df).length > getFolderLimit(df.id)"
            :ref="(el) => bindSentinel(el as Element | null)"
            :data-sentinel-folder="df.id"
            class="bookmark-board-sentinel"
            aria-hidden="true"
          />
          <p v-if="!getFolderItems(df).length" class="bookmark-board-empty">
            {{ folderEmptyText }}
          </p>
        </div>
      </BoardFolderDialog>

      <BookmarkBookDialog
        v-else
        :folder="df"
        :busy="busy || sourceSelectDisabled"
        :stack-index="idx"
        :drag-over-slot="overBookSlot?.parentId === df.id ? overBookSlot.slot : null"
        :drop-active="overFolder === df.id"
        :is-top-most="idx === dialogFolders.length - 1"
        :change-material="changeMaterial"
        :move-item-order="moveBookItem"
        @tile-menu="(item, event) => emit('tileMenu', item, event)"
        :remove-from-book="removeBookItem"
        @focus="focusFolder(df.id)"
        @close="closeFolder(df.id)"
        @drag-start="(item, e) => drag.start(item, e)"
      />
    </template>

    <slot name="overlays" />
    <BookmarkHoverBubble owner="board" />

    <SectionCreatePopover
      v-if="createSectionAnchor && createSection"
      :anchor="createSectionAnchor"
      :title="createSectionTitle"
      :placeholder="createSectionPlaceholder"
      :maxlength="createSectionMaxlength"
      :save="createSection"
      @close="closeCreateSectionMenu"
    />

    <Teleport to="body">
      <div
        v-if="ghost"
        :ref="el => drag.setGhostElement(el as HTMLElement | null)"
        class="launcher-drag-ghost bookmark-drag-ghost"
        :style="ghostStyle"
        aria-hidden="true"
      >
        <div
          v-if="ghost.item.kind === 'folder'"
          class="launcher-folder"
          :class="'size-' + (isBook?.(ghost.item) ? 'small' : (sizes[ghost.item.id] || 'small'))"
        >
          <LauncherTileContent :folder="ghost.item" :size="isBook?.(ghost.item) ? 'small' : (sizes[ghost.item.id] || 'small')" :is-book="isBook?.(ghost.item)" />
        </div>
        <div v-else class="launcher-link">
          <LauncherTileContent :link="ghost.item" />
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.home-collection-board {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  color: var(--text);
}
.bookmark-board-head {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.bookmark-section-tabs {
  min-width: 0;
  flex: 1;
}
.bookmark-section-tabs .launcher-page-tab {
  touch-action: none;
  user-select: none;
  cursor: grab;
}
.bookmark-section-tabs .launcher-page-tab.is-fixed-tab {
  cursor: pointer;
}
.bookmark-section-tabs .launcher-page-tab.drop-target {
  border-color: var(--window-focus-color, #0284c7) !important;
  background: color-mix(in srgb, var(--window-focus-color, #0284c7) 14%, transparent) !important;
  color: var(--window-focus-color, #0284c7) !important;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, #0284c7) 20%, transparent) !important;
}
.bookmark-section-tabs.is-tab-reordering .launcher-page-tab:not(.is-dragging-tab),
.bookmark-section-tabs.is-tab-reordering .launcher-page-add {
  pointer-events: none;
}
.bookmark-section-tabs.is-tab-reordering .launcher-page-tab:not(.is-dragging-tab) {
  transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1);
  will-change: transform;
}
.bookmark-section-tabs .launcher-page-tab.is-dragging-tab {
  position: relative;
  z-index: 3;
  cursor: grabbing;
  transition: none !important;
  will-change: transform;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}
.bookmark-board-tools {
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
}
.bookmark-board-tools button {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 5px 9px;
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
}
.bookmark-board-status {
  position: absolute;
  z-index: 5;
  right: 12px;
  bottom: 12px;
  max-width: calc(100% - 24px);
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  box-shadow: var(--tp-surface-menu-shadow);
  font-size: 11px;
  color: var(--text);
  overflow-wrap: anywhere;
}
.bookmark-status-refresh {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 8px;
  background: var(--surface);
  color: var(--brand-accent);
  font-size: 11px;
  cursor: pointer;
}
.bookmark-board-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  position: relative;
}
.bookmark-board-progress-center {
  flex: 1;
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}
.bookmark-progress-card {
  width: min(360px, 100%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
}
.bookmark-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
}
.bookmark-folder-drop-area {
  flex: 1;
  min-height: 100%;
}
.bookmark-board-sentinel {
  height: 1px;
  flex: none;
  pointer-events: none;
}
.bookmark-board-empty {
  color: var(--muted);
  font-size: 12px;
}
.bookmark-drag-ghost {
  left: 0;
  top: 0;
  contain: layout style;
  filter: none;
  transition: none;
  pointer-events: none;
  will-change: translate;
}
.bookmark-drag-ghost .launcher-link {
  width: 100%;
  height: 100%;
}
</style>
