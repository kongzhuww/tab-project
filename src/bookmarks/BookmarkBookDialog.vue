<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon, WindowControls } from "../sdk/ui";
import { windowManagerController } from "../core/window-manager.store";
import { useWindowDraggable } from "../core/useWindowDraggable";
import LauncherFavicon from "../launcher/LauncherFavicon.vue";
import type { BoardFolderItem, BoardLinkItem } from "../launcher/board-types";
import { markdownAstEngine } from "../utils/markdown-ast";
import { images } from "../sdk/images";
import { notifications } from '../sdk/notifications';
import { readSiteScreenshot } from '../services/site-screenshot';
import {
  getBookPageTitle,
  getBookSlotImage,
  getBookSlotNote,
  resolveBookSlots,
  setBookPageTitle,
  setBookSlotImage,
  setBookSlotNote,
} from "./bookmark-books";

const props = withDefaults(
  defineProps<{
    folder: BoardFolderItem;
    busy: boolean;
    stackIndex?: number;
    dropActive?: boolean;
    dragOverSlot?: number | null;
    isTopMost?: boolean;
    storageKeyPrefix?: string;
    moveItemOrder?: (item: BoardLinkItem, targetIndex: number) => Promise<void>;
    renameBookItem?: (item: BoardLinkItem, nextTitle: string) => Promise<unknown>;
    removeFromBook?: (item: BoardLinkItem) => Promise<void>;
  }>(),
  {
    stackIndex: 0,
    dropActive: false,
    dragOverSlot: null,
    isTopMost: true,
    storageKeyPrefix: "lw_win_pos_bookmark_book_",
  }
);

const emit = defineEmits<{
  close: [];
  focus: [];
  dragStart: [item: BoardLinkItem, event: PointerEvent];
}>();

const winW = typeof window !== "undefined" ? window.innerWidth : 1440;
const winH = typeof window !== "undefined" ? window.innerHeight : 900;
const cascade = (props.stackIndex || 0) % 4;
const defaultWidth = Math.min(1020, Math.max(760, winW - 64));
const defaultHeight = Math.min(680, Math.max(520, winH - 96));
const defaultLeft = Math.max(16, Math.round((winW - defaultWidth) / 2) + cascade * 24);
const defaultTop = Math.max(20, Math.round((winH - defaultHeight) / 2) + cascade * 20);

const { panelRef, headerRef, initialStyle, onHeaderPointerDown, isDragging } = useWindowDraggable({
  windowId: `bookmark-book-${props.folder.id}`,
  storageKey: `${props.storageKeyPrefix}${props.folder.id}`,
  managed: false,
  defaultWidth,
  defaultHeight,
  defaultLeft,
  defaultTop,
  minWidth: 700,
  minHeight: 480,
  resizable: false,
  active: () => !props.busy,
  onFocus: () => emit("focus"),
});

const currentSpreadIndex = ref(0);
const editingSlotId = ref<string | null>(null);
const editingPageNumber = ref<number | null>(null);
const pageTitleDraft = ref("");
const pageTitleInputRef = ref<HTMLInputElement | HTMLInputElement[] | null>(null);
const noteDraft = ref("");
const noteOriginal = ref('');
const noteSaving = ref(false);
const assetError = (error: unknown) => notifications.show({ appName: '书籍', title: '备注或截图未保存', message: error instanceof Error ? error.message : '请检查存储后重试' });
const noteTextareaRef = ref<HTMLTextAreaElement | null>(null);

const linkItems = computed<BoardLinkItem[]>(() =>
  props.folder.items.filter((item): item is BoardLinkItem => item.kind === "link")
);

const slotLayout = computed(() => resolveBookSlots(props.folder.id, linkItems.value));

// 6 slots per spread (3 left + 3 right). When a spread has 6 items or reaches its last slot, expose the next spread automatically.
const totalSpreads = computed(() => {
  const count = Math.max(linkItems.value.length, slotLayout.value.maxSlot + 1);
  if (count <= 0) return 1;
  return Math.max(1, Math.floor(count / 6) + 1);
});

watch(totalSpreads, (maxSpreads) => {
  if (currentSpreadIndex.value >= maxSpreads) {
    currentSpreadIndex.value = maxSpreads - 1;
  }
});

interface BookSlotEntry {
  slotIndex: number;
  globalNumber: number;
  item: BoardLinkItem | null;
}

const currentSpreadSlots = computed<BookSlotEntry[]>(() => {
  const start = currentSpreadIndex.value * 6;
  return Array.from({ length: 6 }, (_, i) => ({
    slotIndex: i,
    globalNumber: start + i + 1,
    item: slotLayout.value.bySlot.get(start + i) || null,
  }));
});

const leftSlots = computed(() => currentSpreadSlots.value.slice(0, 3));
const rightSlots = computed(() => currentSpreadSlots.value.slice(3, 6));

const DEFAULT_PAGE_TITLE = "流程站点";

function resolvePageTitle(pageNumber: number): string {
  return getBookPageTitle(props.folder.id, pageNumber) || DEFAULT_PAGE_TITLE;
}

const bookPages = computed(() => [
  {
    key: "left",
    pageClass: "page-left",
    pageNumber: currentSpreadIndex.value * 2 + 1,
    pagePrefix: `第 ${currentSpreadIndex.value * 2 + 1} 页 · `,
    pageTitle: resolvePageTitle(currentSpreadIndex.value * 2 + 1),
    pageBadge: "左页 3 位",
    pageNum: `P. ${currentSpreadIndex.value * 2 + 1}`,
    slots: leftSlots.value,
  },
  {
    key: "right",
    pageClass: "page-right",
    pageNumber: currentSpreadIndex.value * 2 + 2,
    pagePrefix: `第 ${currentSpreadIndex.value * 2 + 2} 页 · `,
    pageTitle: resolvePageTitle(currentSpreadIndex.value * 2 + 2),
    pageBadge: "右页 3 位",
    pageNum: `P. ${currentSpreadIndex.value * 2 + 2}`,
    slots: rightSlots.value,
  },
]);

const canPrev = computed(() => currentSpreadIndex.value > 0);
const canNext = computed(() => currentSpreadIndex.value < totalSpreads.value - 1);

function safeUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return ["http:", "https:", "ftp:", "file:"].includes(parsed.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

function renderNoteHtml(item: BoardLinkItem): string {
  const raw = getBookSlotNote(props.folder.id, item);
  if (!raw.trim()) return "";
  try {
    return markdownAstEngine.renderMarkdown(raw, { linkMode: "web", useFastRenderer: false });
  } catch {
    return raw;
  }
}

function hasNote(item: BoardLinkItem): boolean {
  return Boolean(getBookSlotNote(props.folder.id, item).trim());
}

function getSlotImage(item: BoardLinkItem): string {
  return getBookSlotImage(props.folder.id, item);
}

async function removeSlotImage(item: BoardLinkItem) {
  try { await setBookSlotImage(props.folder.id, item, '', getSlotImage(item)); }
  catch (error) { assetError(error); }
}

async function handleSlotPaste(item: BoardLinkItem, event: ClipboardEvent) {
  const items = Array.from(event.clipboardData?.items || []);
  const imageItem = items.find((entry) => entry.type.startsWith("image/"));
  if (!imageItem) return;
  const file = imageItem.getAsFile();
  if (!file) return;
  event.preventDefault();
  event.stopPropagation();
  const bookId = props.folder.id;
  const capturedItem = { ...item };
  const expected = getSlotImage(item);
  try {
    const dataUrl = await readSiteScreenshot(file);
    await setBookSlotImage(bookId, capturedItem, dataUrl, expected);
    if (props.folder.id === bookId && editingSlotId.value === item.id) editingSlotId.value = null;
  } catch (error) { assetError(error); }
}

async function startEditNote(item: BoardLinkItem) {
  if (noteSaving.value) return;
  editingSlotId.value = item.id;
  noteOriginal.value = getBookSlotNote(props.folder.id, item);
  noteDraft.value = noteOriginal.value;
  await nextTick();
  const el = Array.isArray(noteTextareaRef.value) ? noteTextareaRef.value[0] : noteTextareaRef.value;
  el?.focus();
}

async function commitEditNote(item: BoardLinkItem) {
  if (editingSlotId.value !== item.id || noteSaving.value) return;
  const bookId = props.folder.id;
  noteSaving.value = true;
  try {
    await setBookSlotNote(bookId, { ...item }, noteDraft.value, noteOriginal.value);
    if (props.folder.id === bookId && editingSlotId.value === item.id) editingSlotId.value = null;
  } catch (error) { assetError(error); }
  finally { noteSaving.value = false; }
}

function cancelEditNote() {
  if (noteSaving.value) return;
  editingSlotId.value = null;
}

async function startEditPageTitle(pageNumber: number) {
  editingPageNumber.value = pageNumber;
  pageTitleDraft.value = getBookPageTitle(props.folder.id, pageNumber) || DEFAULT_PAGE_TITLE;
  await nextTick();
  const el = Array.isArray(pageTitleInputRef.value) ? pageTitleInputRef.value[0] : pageTitleInputRef.value;
  el?.focus();
  el?.select();
}

function commitEditPageTitle(pageNumber: number) {
  if (editingPageNumber.value !== pageNumber) return;
  const trimmed = pageTitleDraft.value.trim();
  setBookPageTitle(props.folder.id, pageNumber, trimmed === DEFAULT_PAGE_TITLE ? "" : trimmed);
  editingPageNumber.value = null;
}

function cancelEditPageTitle() {
  editingPageNumber.value = null;
}

function prevSpread() {
  if (canPrev.value) {
    editingSlotId.value = null;
    editingPageNumber.value = null;
    currentSpreadIndex.value -= 1;
  }
}

function nextSpread() {
  if (canNext.value) {
    editingSlotId.value = null;
    editingPageNumber.value = null;
    currentSpreadIndex.value += 1;
  }
}

function goToSpread(idx: number) {
  editingSlotId.value = null;
  editingPageNumber.value = null;
  currentSpreadIndex.value = idx;
}

function getSpreadDropSlot(idx: number): number {
  return Math.min((idx - 1) * 6, Math.max(0, linkItems.value.length - 1));
}

const slotMenu = ref<{ item: BoardLinkItem; x: number; y: number } | null>(null);
const renamingSlotId = ref<string | null>(null);
const renameDraft = ref("");
const renameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);

function openSlotMenu(item: BoardLinkItem, event: MouseEvent) {
  if (!props.renameBookItem && !props.removeFromBook) return;
  const maxX = typeof window !== "undefined" ? window.innerWidth - 150 : event.clientX;
  const maxY = typeof window !== "undefined" ? window.innerHeight - 100 : event.clientY;
  slotMenu.value = {
    item,
    x: Math.max(8, Math.min(event.clientX, maxX)),
    y: Math.max(8, Math.min(event.clientY, maxY)),
  };
}

function closeSlotMenu() {
  slotMenu.value = null;
}

function startRenameSlot(item: BoardLinkItem) {
  closeSlotMenu();
  renamingSlotId.value = item.id;
  renameDraft.value = item.title || "";
  void nextTick(() => {
    const el = Array.isArray(renameInputRef.value) ? renameInputRef.value[0] : renameInputRef.value;
    el?.focus();
    el?.select();
  });
}

function cancelRenameSlot() {
  renamingSlotId.value = null;
  renameDraft.value = "";
}

async function commitRenameSlot(item: BoardLinkItem) {
  if (renamingSlotId.value !== item.id) return;
  const next = renameDraft.value.trim();
  renamingSlotId.value = null;
  if (!next || next === item.title || !props.renameBookItem) return;
  await props.renameBookItem(item, next);
}

async function deleteSlotItem(item: BoardLinkItem) {
  closeSlotMenu();
  await props.removeFromBook?.(item);
}

function onKeydown(event: KeyboardEvent) {
  if (props.isTopMost === false) return;
  if (event.key === "Escape") {
    if (slotMenu.value) {
      event.preventDefault();
      event.stopPropagation();
      closeSlotMenu();
      return;
    }
    if (renamingSlotId.value) {
      event.preventDefault();
      event.stopPropagation();
      cancelRenameSlot();
      return;
    }
    if (editingPageNumber.value !== null) {
      event.preventDefault();
      event.stopPropagation();
      cancelEditPageTitle();
      return;
    }
    if (editingSlotId.value) {
      event.preventDefault();
      event.stopPropagation();
      cancelEditNote();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    emit("close");
  }
}

const bookWindowId = computed(() => `bookmark-book:${props.folder.id}`);
const getWindowElement = () => panelRef.value ?? null;

function handleMinimize() {
  windowManagerController.minimize(bookWindowId.value);
}

function handleClose() {
  void windowManagerController.close(bookWindowId.value);
  emit("close");
}

onMounted(() => {
  windowManagerController.register({
    id: bookWindowId.value,
    title: props.folder.title || "书籍",
    icon: "📖",
    getElement: getWindowElement,
  });
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("pointerdown", closeSlotMenu);
});
onUnmounted(() => {
  windowManagerController.unregister(bookWindowId.value, getWindowElement);
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("pointerdown", closeSlotMenu);
});
</script>

<template>
  <Teleport to="body">
    <aside
      ref="panelRef"
      class="bk-book-window"
      role="dialog"
      aria-modal="false"
      :aria-label="`书籍：${folder.title}`"
      :data-board-folder-dialog="folder.id"
      :data-board-drop="folder.id"
      :style="[initialStyle, { zIndex: 92 + (stackIndex || 0) }]"
      :class="{ dragging: isDragging, 'drop-hover-valid': dropActive }"
      @pointerdown="emit('focus')"
      @contextmenu.stop
      @wheel.stop
    >
      <div class="bk-book-case">
        <!-- 顶部拖拽句柄区（融入书页顶部留白，可自由拖动整本书） -->
        <div
          ref="headerRef"
          class="bk-book-drag-strip"
          title="按住可拖动书籍位置"
          @pointerdown="onHeaderPointerDown"
        >
          <span class="bk-book-header-title">📖 {{ folder.title }}</span>
          <div class="bk-book-header-right">
            <span class="bk-book-header-meta">共 {{ linkItems.length }} 个站点 · 第 {{ currentSpreadIndex + 1 }} / {{ totalSpreads }} 跨页</span>
            <WindowControls
              :show-minimize="true"
              :show-close="true"
              minimize-title="最小化书籍"
              close-title="合上书籍 (Esc)"
              @minimize="handleMinimize"
              @close="handleClose"
            />
          </div>
        </div>

        <!-- 展开的双页主体（左 3 空位 + 右 3 空位） -->
        <div class="bk-book-spread" :data-board-grid="folder.id">
          <template v-for="(page, pageIdx) in bookPages" :key="page.key">
            <div v-if="pageIdx === 1" class="bk-book-spine" aria-hidden="true">
              <div class="spine-crease"></div>
              <div class="spine-stitch">
                <span class="stitch-dot" v-for="n in 4" :key="n"></span>
              </div>
            </div>

            <div class="bk-book-page" :class="page.pageClass">
              <header class="page-header">
                <div class="page-meta">
                  <span class="page-tag">
                    <span>{{ page.pagePrefix }}</span>
                    <input
                      v-if="editingPageNumber === page.pageNumber"
                      ref="pageTitleInputRef"
                      v-model="pageTitleDraft"
                      type="text"
                      class="page-title-input"
                      maxlength="40"
                      :placeholder="DEFAULT_PAGE_TITLE"
                      :aria-label="`编辑第 ${page.pageNumber} 页标题`"
                      @pointerdown.stop
                      @keydown.enter.prevent="commitEditPageTitle(page.pageNumber)"
                      @keydown.esc.stop.prevent="cancelEditPageTitle"
                      @blur="commitEditPageTitle(page.pageNumber)"
                    />
                    <button
                      v-else
                      type="button"
                      class="page-title-btn"
                      title="点击修改本页标题"
                      @pointerdown.stop
                      @click.stop="startEditPageTitle(page.pageNumber)"
                    >{{ page.pageTitle }}</button>
                  </span>
                  <span class="page-badge">{{ page.pageBadge }}</span>
                </div>
                <span class="page-number">{{ page.pageNum }}</span>
              </header>

              <div class="page-slots">
                <template v-for="slot in page.slots" :key="`${page.key}-${slot.slotIndex}`">
                  <!-- 已填入网站卡槽（左侧网站+备注，右侧图片，右上角移出） -->
                  <div
                    v-if="slot.item"
                    class="bk-slot-card"
                    :class="{ 'is-drag-over': dragOverSlot === slot.globalNumber - 1 }"
                    :data-board-node="slot.item.id"
                    :data-book-slot="slot.globalNumber - 1"
                    tabindex="0"
                    @pointerdown="emit('dragStart', slot.item, $event)"
                    @contextmenu.prevent.stop="openSlotMenu(slot.item, $event)"
                    @paste="handleSlotPaste(slot.item, $event)"
                  >
                    <button
                      v-if="removeFromBook"
                      type="button"
                      class="bk-mini-btn bk-slot-remove danger"
                      title="从本书移出"
                      aria-label="从本书移出"
                      @pointerdown.stop
                      @click.stop="removeFromBook(slot.item)"
                    ><AppIcon name="close" :size="11" /></button>

                    <div class="bk-slot-site">
                      <div class="bk-slot-site-head">
                        <span class="bk-slot-num">{{ String(slot.globalNumber).padStart(2, '0') }}</span>
                        <a
                          class="bk-slot-link"
                          :href="safeUrl(slot.item.url)"
                          target="_blank"
                          rel="noopener noreferrer"
                          draggable="false"
                          :title="`${slot.item.title}\n${slot.item.url}`"
                          @dragstart.prevent
                        >
                          <LauncherFavicon :link="slot.item" :mini="true" />
                          <input
                            v-if="renamingSlotId === slot.item.id"
                            ref="renameInputRef"
                            v-model="renameDraft"
                            type="text"
                            class="bk-slot-rename-input"
                            @pointerdown.stop
                            @click.stop.prevent
                            @keydown.enter.prevent="commitRenameSlot(slot.item)"
                            @keydown.esc.stop.prevent="cancelRenameSlot"
                            @keydown.stop
                            @blur="commitRenameSlot(slot.item)"
                          />
                          <span v-else class="bk-slot-title">{{ slot.item.title }}</span>
                        </a>
                      </div>
                      <div class="bk-slot-url" :title="slot.item.url">{{ slot.item.url }}</div>

                      <div
                        class="bk-slot-left-note"
                        :class="{ 'is-editing': editingSlotId === slot.item.id }"
                        @pointerdown.stop
                        @click.stop="editingSlotId !== slot.item.id && startEditNote(slot.item)"
                      >
                        <template v-if="editingSlotId === slot.item.id">
                          <textarea
                            ref="noteTextareaRef"
                            v-model="noteDraft"
                            class="bk-note-textarea"
                            :disabled="noteSaving"
                            placeholder="写备注…（Ctrl+Enter 保存）"
                            @keydown.meta.enter.prevent="commitEditNote(slot.item)"
                            @keydown.ctrl.enter.prevent="commitEditNote(slot.item)"
                            @keydown.esc.stop.prevent="cancelEditNote"
                            @keydown.stop
                            @blur="commitEditNote(slot.item)"
                          />
                        </template>
                        <template v-else>
                          <div
                            v-if="hasNote(slot.item)"
                            class="bk-note-md"
                            v-html="renderNoteHtml(slot.item)"
                          />
                          <div v-else class="bk-note-placeholder">点击添加备注…</div>
                        </template>
                      </div>
                    </div>

                    <div
                      class="bk-slot-note"
                      :class="{ 'has-image': Boolean(getSlotImage(slot.item)) }"
                      tabindex="0"
                      @pointerdown.stop
                      @paste="handleSlotPaste(slot.item, $event)"
                    >
                      <div
                        v-if="getSlotImage(slot.item)"
                        class="bk-slot-image-box"
                        title="点击查看大图；Ctrl+V 可替换图片"
                        @click.stop="images.open({ source: getSlotImage(slot.item), title: slot.item.title })"
                      >
                        <img :src="getSlotImage(slot.item)" :alt="slot.item.title" class="bk-slot-image" />
                        <button
                          type="button"
                          class="bk-slot-image-remove"
                          title="移除图片"
                          aria-label="移除图片"
                          @click.stop="removeSlotImage(slot.item)"
                        ><AppIcon name="close" :size="11" /></button>
                      </div>
                      <div v-else class="bk-note-placeholder bk-media-placeholder">Ctrl+V 粘贴图片…</div>
                    </div>
                  </div>

                  <!-- 空位（纯拖入槽） -->
                  <div
                    v-else
                    class="bk-slot-empty"
                    :class="{ 'is-drag-over': dragOverSlot === slot.globalNumber - 1 }"
                    :data-book-slot="slot.globalNumber - 1"
                  >
                    <span class="bk-empty-num">{{ String(slot.globalNumber).padStart(2, '0') }}</span>
                    <span>空位 · 拖入网站至此</span>
                  </div>
                </template>
              </div>
            </div>
          </template>
        </div>

        <!-- 底部翻页控制栏 -->
        <footer class="bk-book-footer">
          <button type="button" class="bk-nav-btn" :disabled="!canPrev" @click="prevSpread">
            <AppIcon name="chevron-left" :size="13" />
            <span>上一页</span>
          </button>

          <div class="bk-chapter-dots">
            <button
              v-for="idx in totalSpreads"
              :key="idx"
              type="button"
              class="bk-chapter-pill"
              :class="{ active: idx - 1 === currentSpreadIndex, 'is-drag-over': dragOverSlot === getSpreadDropSlot(idx) }"
              :data-book-slot="getSpreadDropSlot(idx)"
              @click="goToSpread(idx - 1)"
            >
              <span class="dot"></span>
              <span>第 {{ idx }} 页（{{ (idx - 1) * 6 + 1 }}~{{ idx * 6 }}）</span>
            </button>
          </div>

          <button type="button" class="bk-nav-btn primary" :disabled="!canNext" @click="nextSpread">
            <span>下一页</span>
            <AppIcon name="chevron-right" :size="13" />
          </button>
        </footer>
      </div>

      <div
        v-if="slotMenu"
        class="bk-slot-ctx-menu"
        role="menu"
        :style="{ left: `${slotMenu.x}px`, top: `${slotMenu.y}px` }"
        @pointerdown.stop
        @contextmenu.prevent.stop
      >
        <button
          v-if="renameBookItem"
          type="button"
          class="bk-slot-ctx-item"
          role="menuitem"
          @click="startRenameSlot(slotMenu.item)"
        >重命名</button>
        <button
          v-if="removeFromBook"
          type="button"
          class="bk-slot-ctx-item is-danger"
          role="menuitem"
          @click="deleteSlotItem(slotMenu.item)"
        >删除</button>
      </div>
    </aside>
  </Teleport>
</template>

<style scoped>
.bk-book-window {
  position: fixed;
  margin: 0;
  padding: 0;
  pointer-events: auto;
}

.bk-book-window.dragging {
  user-select: none;
}

.bk-book-window.drop-hover-valid .bk-book-case {
  box-shadow:
    0 24px 64px -14px rgba(2, 132, 199, 0.35),
    0 0 0 2.5px var(--window-focus-color, #0ea5e9);
}

.bk-book-case {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: var(--panel, var(--panel));
  box-shadow:
    0 24px 64px -14px rgba(15, 23, 42, 0.28),
    0 0 0 1px var(--border);
  overflow: hidden;
  border: 1px solid var(--border);
}

.bk-book-drag-strip {
  flex-shrink: 0;
  height: 38px;
  padding: 0 12px 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--surface, var(--surface));
  border-bottom: 1px solid var(--border, var(--border));
  cursor: grab;
  user-select: none;
}

.bk-book-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.bk-book-drag-strip:active {
  cursor: grabbing;
}

.bk-book-header-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading, var(--heading));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bk-book-header-meta {
  font-size: 11.5px;
  color: var(--muted, var(--muted));
  flex-shrink: 0;
}

.bk-book-spread {
  display: grid;
  grid-template-columns: 1fr 22px 1fr;
  flex: 1;
  min-height: 0;
  background: var(--panel, var(--panel));
}

.bk-book-page {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.page-left {
  background: linear-gradient(90deg, transparent 88%, rgba(15, 23, 42, 0.025) 100%);
}

.page-right {
  background: linear-gradient(-90deg, transparent 88%, rgba(15, 23, 42, 0.025) 100%);
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;
  flex-shrink: 0;
}

.page-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-tag {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--brand-accent);
}

.page-title-btn {
  padding: 0 2px;
  margin: 0;
  border: 0;
  border-bottom: 1px dashed transparent;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  line-height: 1.3;
  transition: border-color 0.15s ease, opacity 0.15s ease;
}

.page-title-btn:hover,
.page-title-btn:focus-visible {
  border-bottom-color: currentColor;
  outline: none;
  opacity: 0.85;
}

.page-title-input {
  width: 128px;
  padding: 1px 5px;
  border: 1px solid var(--brand-accent);
  border-radius: 4px;
  background: var(--surface, transparent);
  color: var(--heading, var(--text));
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  outline: none;
}

.page-badge {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(2, 132, 199, 0.1);
  color: var(--brand-accent);
}

.page-number {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted, var(--dim));
}

.page-slots {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.bk-slot-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(150px, 46%) minmax(0, 1fr);
  gap: 10px;
  padding: 10px 12px;
  border-radius: 11px;
  background: var(--surface, var(--surface));
  border: 1px solid var(--border, var(--border));
  min-height: 0;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.bk-slot-card:hover {
  border-color: color-mix(in srgb, var(--brand-accent) 36%, var(--border, var(--border)));
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
}

.bk-slot-site {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding-right: 8px;
  border-right: 1px dashed var(--border, var(--border));
}

.bk-slot-site-head {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.bk-slot-num {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--brand-accent);
  background: rgba(2, 132, 199, 0.1);
  padding: 1px 5px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 2px;
}

.bk-slot-link {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex: 1;
  min-width: 0;
  text-decoration: none;
  color: var(--heading, var(--heading));
  font-weight: 600;
  font-size: 12.5px;
}

.bk-slot-link :deep(.launcher-folder-mini) {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
}

.bk-slot-link:hover .bk-slot-title {
  color: var(--brand-accent);
  text-decoration: underline;
}

.bk-slot-title {
  flex: 1;
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.4;
}

.bk-slot-url {
  font-size: 10.5px;
  color: var(--muted, var(--muted));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.35;
  height: 1.35em;
  margin-top: 4px;
}

.bk-slot-left-note {
  margin-top: 6px;
  flex: 1;
  min-height: 36px;
  padding: 4px 6px;
  border-radius: 6px;
  background: var(--panel, var(--panel));
  border: 1px solid color-mix(in srgb, var(--border, var(--border)) 65%, transparent);
  cursor: text;
  overflow-y: auto;
  transition: border-color 0.15s ease;
}

.bk-slot-left-note:hover,
.bk-slot-left-note.is-editing {
  border-color: color-mix(in srgb, var(--brand-accent) 45%, var(--border, var(--border)));
}

.bk-slot-remove {
  position: absolute;
  bottom: -8px;
  right: -8px;
  z-index: 4;
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.85;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.16);
  transition: opacity 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
}

.bk-slot-card:hover .bk-slot-remove {
  opacity: 1;
}

.bk-slot-remove:hover {
  transform: scale(1.06);
}

.bk-mini-btn {
  height: 20px;
  min-width: 22px;
  padding: 0 5px;
  border-radius: 5px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--muted, var(--muted));
  font-size: 11px;
  cursor: pointer;
}

.bk-mini-btn:hover {
  color: var(--heading, var(--heading));
  border-color: color-mix(in srgb, var(--brand-accent) 45%, var(--border, var(--border)));
}

.bk-mini-btn.danger:hover {
  color: var(--tp-surface-danger);
  border-color: rgba(220, 38, 38, 0.35);
}

.bk-slot-note {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: 4px 6px;
  border-radius: 7px;
  background: var(--panel, var(--panel));
  border: 1px dashed color-mix(in srgb, var(--border, var(--border)) 80%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s ease;
  outline: none;
}

.bk-slot-note.has-image {
  padding: 0;
  border-style: solid;
  border-color: transparent;
  overflow: hidden;
  cursor: pointer;
}

.bk-slot-note:hover,
.bk-slot-note:focus-within {
  border-color: var(--border, var(--border));
}

.bk-slot-image-box {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 82px;
  border-radius: 7px;
  overflow: hidden;
}

.bk-slot-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.bk-slot-image-remove {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: none;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  font-size: 11px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.15s ease, background-color 0.15s ease;
}

.bk-slot-image-box:hover .bk-slot-image-remove {
  opacity: 1;
}

.bk-slot-image-remove:hover {
  background: var(--tp-surface-danger);
}

.bk-note-placeholder {
  font-size: 11px;
  color: var(--muted, var(--dim));
  line-height: 1.45;
}

.bk-media-placeholder {
  text-align: center;
}

.bk-note-md {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text, var(--text));
  word-break: break-word;
}

.bk-note-md :deep(p) {
  margin: 0 0 4px;
}
.bk-note-md :deep(p:last-child) {
  margin-bottom: 0;
}
.bk-note-md :deep(ul),
.bk-note-md :deep(ol) {
  margin: 2px 0;
  padding-left: 16px;
}
.bk-note-md :deep(code) {
  font-size: 11px;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--surface, var(--surface));
}

.bk-note-textarea {
  width: 100%;
  height: 100%;
  min-height: 64px;
  resize: none;
  border: 1px solid var(--brand-accent);
  border-radius: 6px;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text, var(--text));
  background: var(--panel, var(--panel));
  outline: none;
  box-sizing: border-box;
}

.bk-slot-empty {
  border-radius: 11px;
  border: 1.5px dashed color-mix(in srgb, var(--border, var(--border-strong)) 88%, var(--brand-accent) 12%);
  background: color-mix(in srgb, var(--surface, var(--surface)) 60%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--muted, var(--dim));
  font-size: 12px;
  min-height: 0;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.bk-slot-empty.is-drag-over,
.bk-slot-card.is-drag-over {
  border-color: var(--brand-accent);
  background: color-mix(in srgb, var(--brand-accent) 9%, var(--panel, var(--panel)));
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.18);
}

.bk-empty-num {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface, var(--surface));
  color: var(--muted, var(--muted));
}

.bk-book-spine {
  position: relative;
  background: linear-gradient(
    90deg,
    rgba(15, 23, 42, 0.05) 0%,
    rgba(15, 23, 42, 0.14) 45%,
    rgba(255, 255, 255, 0.65) 50%,
    rgba(15, 23, 42, 0.14) 55%,
    rgba(15, 23, 42, 0.05) 100%
  );
  display: flex;
  align-items: center;
  justify-content: center;
}

.spine-crease {
  width: 1px;
  height: 92%;
  background: rgba(15, 23, 42, 0.16);
}

.spine-stitch {
  position: absolute;
  inset: 14% 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
}

.stitch-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--border-strong);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
}

.bk-book-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 24px;
  background: var(--surface, var(--surface));
  border-top: 1px solid var(--border, var(--border));
  flex-shrink: 0;
}

.bk-nav-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--border, var(--border-strong));
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.bk-nav-btn:hover:not(:disabled) {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}

.bk-nav-btn.primary {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: #ffffff;
}

.bk-nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.bk-chapter-dots {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}

.bk-chapter-pill {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  color: var(--muted, var(--muted));
  font-size: 12px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.bk-chapter-pill .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.5;
}

.bk-chapter-pill.active {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: #ffffff;
  font-weight: 600;
}

.bk-chapter-pill.active .dot {
  opacity: 1;
}

.bk-chapter-pill.is-drag-over {
  border-color: var(--window-focus-color, var(--brand-accent));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, var(--brand-accent)) 28%, transparent);
}

.bk-slot-rename-input {
  flex: 1;
  min-width: 0;
  height: 22px;
  padding: 0 6px;
  border-radius: 5px;
  border: 1px solid var(--brand-accent);
  background: var(--panel);
  color: var(--heading);
  font-size: 12px;
  outline: none;
}

.bk-slot-ctx-menu {
  position: fixed;
  z-index: 1200;
  min-width: 128px;
  padding: 5px;
  border-radius: 10px;
  border: 1px solid var(--tp-surface-overlay-border, var(--border));
  background: var(--tp-surface-overlay-bg, var(--panel));
  box-shadow: var(--tp-surface-menu-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bk-slot-ctx-item {
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--heading);
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.bk-slot-ctx-item:hover {
  background: var(--surface-hover);
}

.bk-slot-ctx-item.is-danger {
  color: var(--tp-status-rose);
}

.bk-slot-ctx-item.is-danger:hover {
  background: color-mix(in srgb, var(--tp-status-rose) 12%, transparent);
}
</style>
