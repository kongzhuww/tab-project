<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon } from "../sdk/ui";
import { useWindowDraggable } from "../core/useWindowDraggable";
import LauncherFavicon from "../launcher/LauncherFavicon.vue";
import type { BoardFolderItem, BoardLinkItem } from "../launcher/board-types";
import { markdownAstEngine } from "../utils/markdown-ast";
import { images } from "../sdk/images";
import { getBookSlotImage, getBookSlotNote, resolveBookSlots, setBookSlotImage, setBookSlotNote } from "./bookmark-books";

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
const noteDraft = ref("");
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

function removeSlotImage(item: BoardLinkItem) {
  setBookSlotImage(props.folder.id, item, "");
}

function readPastedImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      if (!raw || raw.length <= 280_000) {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", 0.86));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

async function handleSlotPaste(item: BoardLinkItem, event: ClipboardEvent) {
  const items = Array.from(event.clipboardData?.items || []);
  const imageItem = items.find((entry) => entry.type.startsWith("image/"));
  if (!imageItem) return;
  const file = imageItem.getAsFile();
  if (!file) return;
  event.preventDefault();
  event.stopPropagation();
  try {
    const dataUrl = await readPastedImageAsDataUrl(file);
    if (dataUrl) {
      setBookSlotImage(props.folder.id, item, dataUrl);
      editingSlotId.value = null;
    }
  } catch {
    /* ignore broken clipboard image */
  }
}

async function startEditNote(item: BoardLinkItem) {
  editingSlotId.value = item.id;
  noteDraft.value = getBookSlotNote(props.folder.id, item);
  await nextTick();
  const el = Array.isArray(noteTextareaRef.value) ? noteTextareaRef.value[0] : noteTextareaRef.value;
  el?.focus();
}

function commitEditNote(item: BoardLinkItem) {
  if (editingSlotId.value !== item.id) return;
  setBookSlotNote(props.folder.id, item, noteDraft.value);
  editingSlotId.value = null;
}

function cancelEditNote() {
  editingSlotId.value = null;
}

function prevSpread() {
  if (canPrev.value) {
    editingSlotId.value = null;
    currentSpreadIndex.value -= 1;
  }
}

function nextSpread() {
  if (canNext.value) {
    editingSlotId.value = null;
    currentSpreadIndex.value += 1;
  }
}

function goToSpread(idx: number) {
  editingSlotId.value = null;
  currentSpreadIndex.value = idx;
}

function onKeydown(event: KeyboardEvent) {
  if (props.isTopMost === false) return;
  if (event.key === "Escape") {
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

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));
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
        <!-- 右上角红色关闭丝带 -->
        <button
          type="button"
          class="bk-book-close-ribbon"
          title="合上书籍 (Esc)"
          aria-label="关闭书籍"
          @pointerdown.stop
          @click="emit('close')"
        >
          <span class="ribbon-tail"></span>
          <span class="ribbon-icon"><AppIcon name="close" :size="14" /></span>
        </button>

        <!-- 顶部拖拽句柄区（融入书页顶部留白，可自由拖动整本书） -->
        <div
          ref="headerRef"
          class="bk-book-drag-strip"
          title="按住可拖动书籍位置"
          @pointerdown="onHeaderPointerDown"
        >
          <span class="bk-book-header-title">📖 {{ folder.title }}</span>
          <span class="bk-book-header-meta">共 {{ linkItems.length }} 个站点 · 第 {{ currentSpreadIndex + 1 }} / {{ totalSpreads }} 跨页</span>
        </div>

        <!-- 展开的双页主体（左 3 空位 + 右 3 空位） -->
        <div class="bk-book-spread" :data-board-grid="folder.id">
          <!-- 左页 -->
          <div class="bk-book-page page-left">
            <header class="page-header">
              <div class="page-meta">
                <span class="page-tag">第 {{ currentSpreadIndex * 2 + 1 }} 页 · 流程站点</span>
                <span class="page-badge">左页 3 位</span>
              </div>
              <span class="page-number">P. {{ currentSpreadIndex * 2 + 1 }}</span>
            </header>

            <div class="page-slots">
              <template v-for="slot in leftSlots" :key="`l-${slot.slotIndex}`">
                <!-- 已填入网站卡槽（左侧网站 + 右侧可编辑 MD） -->
                <div
                  v-if="slot.item"
                  class="bk-slot-card"
                  :class="{ 'is-drag-over': dragOverSlot === slot.globalNumber - 1 }"
                  :data-board-node="slot.item.id"
                  :data-book-slot="slot.globalNumber - 1"
                  @pointerdown="emit('dragStart', slot.item, $event)"
                >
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
                        <span class="bk-slot-title">{{ slot.item.title }}</span>
                      </a>
                    </div>
                    <div class="bk-slot-url" :title="slot.item.url">{{ slot.item.url }}</div>
                    <div class="bk-slot-actions" @pointerdown.stop>
                      <button
                        v-if="removeFromBook"
                        type="button"
                        class="bk-mini-btn danger"
                        title="从本书移出"
                        @click.stop="removeFromBook(slot.item)"
                      >✕</button>
                    </div>
                  </div>

                  <div
                    class="bk-slot-note"
                    :class="{ 'has-image': Boolean(getSlotImage(slot.item)) }"
                    tabindex="0"
                    @pointerdown.stop
                    @paste="handleSlotPaste(slot.item, $event)"
                    @click.stop="!getSlotImage(slot.item) && editingSlotId !== slot.item.id && startEditNote(slot.item)"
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
                        @click.stop="removeSlotImage(slot.item)"
                      >✕</button>
                    </div>
                    <template v-else-if="editingSlotId === slot.item.id">
                      <textarea
                        ref="noteTextareaRef"
                        v-model="noteDraft"
                        class="bk-note-textarea"
                        placeholder="写 Markdown 备注，或直接 Ctrl+V 粘贴图片…"
                        @keydown.meta.enter.prevent="commitEditNote(slot.item)"
                        @keydown.ctrl.enter.prevent="commitEditNote(slot.item)"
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
                      <div v-else class="bk-note-placeholder">点击编辑备注，或 Ctrl+V 粘贴图片…</div>
                    </template>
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

          <!-- 中央立体书脊与装订线 -->
          <div class="bk-book-spine" aria-hidden="true">
            <div class="spine-crease"></div>
            <div class="spine-stitch">
              <span class="stitch-dot" v-for="n in 4" :key="n"></span>
            </div>
          </div>

          <!-- 右页 -->
          <div class="bk-book-page page-right">
            <header class="page-header">
              <div class="page-meta">
                <span class="page-tag">第 {{ currentSpreadIndex * 2 + 2 }} 页 · 流程站点</span>
                <span class="page-badge">右页 3 位</span>
              </div>
              <span class="page-number">P. {{ currentSpreadIndex * 2 + 2 }}</span>
            </header>

            <div class="page-slots">
              <template v-for="slot in rightSlots" :key="`r-${slot.slotIndex}`">
                <div
                  v-if="slot.item"
                  class="bk-slot-card"
                  :class="{ 'is-drag-over': dragOverSlot === slot.globalNumber - 1 }"
                  :data-board-node="slot.item.id"
                  :data-book-slot="slot.globalNumber - 1"
                  @pointerdown="emit('dragStart', slot.item, $event)"
                >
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
                        <span class="bk-slot-title">{{ slot.item.title }}</span>
                      </a>
                    </div>
                    <div class="bk-slot-url" :title="slot.item.url">{{ slot.item.url }}</div>
                    <div class="bk-slot-actions" @pointerdown.stop>
                      <button
                        v-if="removeFromBook"
                        type="button"
                        class="bk-mini-btn danger"
                        title="从本书移出"
                        @click.stop="removeFromBook(slot.item)"
                      >✕</button>
                    </div>
                  </div>

                  <div
                    class="bk-slot-note"
                    :class="{ 'has-image': Boolean(getSlotImage(slot.item)) }"
                    tabindex="0"
                    @pointerdown.stop
                    @paste="handleSlotPaste(slot.item, $event)"
                    @click.stop="!getSlotImage(slot.item) && editingSlotId !== slot.item.id && startEditNote(slot.item)"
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
                        @click.stop="removeSlotImage(slot.item)"
                      >✕</button>
                    </div>
                    <template v-else-if="editingSlotId === slot.item.id">
                      <textarea
                        ref="noteTextareaRef"
                        v-model="noteDraft"
                        class="bk-note-textarea"
                        placeholder="写 Markdown 备注，或直接 Ctrl+V 粘贴图片…"
                        @keydown.meta.enter.prevent="commitEditNote(slot.item)"
                        @keydown.ctrl.enter.prevent="commitEditNote(slot.item)"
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
                      <div v-else class="bk-note-placeholder">点击编辑备注，或 Ctrl+V 粘贴图片…</div>
                    </template>
                  </div>
                </div>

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
        </div>

        <!-- 底部翻页控制栏 -->
        <footer class="bk-book-footer">
          <button type="button" class="bk-nav-btn" :disabled="!canPrev" @click="prevSpread">
            ◀ 上一页
          </button>

          <div class="bk-chapter-dots">
            <button
              v-for="idx in totalSpreads"
              :key="idx"
              type="button"
              class="bk-chapter-pill"
              :class="{ active: idx - 1 === currentSpreadIndex }"
              @click="goToSpread(idx - 1)"
            >
              <span class="dot"></span>
              <span>第 {{ idx }} 页（{{ (idx - 1) * 6 + 1 }}~{{ idx * 6 }}）</span>
            </button>
          </div>

          <button type="button" class="bk-nav-btn primary" :disabled="!canNext" @click="nextSpread">
            下一页 ▶
          </button>
        </footer>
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
  background: var(--panel, #ffffff);
  box-shadow:
    0 24px 64px -14px rgba(15, 23, 42, 0.28),
    0 0 0 1px var(--border, rgba(15, 23, 42, 0.1));
  overflow: hidden;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
}

.bk-book-close-ribbon {
  position: absolute;
  top: 0;
  right: 26px;
  z-index: 20;
  width: 30px;
  height: 44px;
  border: none;
  background: linear-gradient(180deg, #f43f5e 0%, #e11d48 100%);
  color: #ffffff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-bottom: 6px;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.35);
  transition: height 0.18s ease, filter 0.18s ease;
}

.bk-book-close-ribbon:hover {
  height: 50px;
  filter: brightness(1.08);
}

.bk-book-drag-strip {
  flex-shrink: 0;
  height: 38px;
  padding: 0 68px 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--surface, #f8fafc);
  border-bottom: 1px solid var(--border, #e2e8f0);
  cursor: grab;
  user-select: none;
}

.bk-book-drag-strip:active {
  cursor: grabbing;
}

.bk-book-header-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--heading, #0f172a);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bk-book-header-meta {
  font-size: 11.5px;
  color: var(--muted, #64748b);
  flex-shrink: 0;
}

.bk-book-spread {
  display: grid;
  grid-template-columns: 1fr 22px 1fr;
  flex: 1;
  min-height: 0;
  background: var(--panel, #ffffff);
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
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  margin-bottom: 12px;
  flex-shrink: 0;
}

.page-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-tag {
  font-size: 12px;
  font-weight: 600;
  color: #0284c7;
}

.page-badge {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 7px;
  border-radius: 5px;
  background: rgba(2, 132, 199, 0.1);
  color: #0284c7;
}

.page-number {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted, #94a3b8);
}

.page-slots {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.bk-slot-card {
  display: grid;
  grid-template-columns: minmax(135px, 42%) minmax(0, 1fr);
  gap: 10px;
  padding: 10px 12px;
  border-radius: 11px;
  background: var(--surface, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
  min-height: 0;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.bk-slot-card:hover {
  border-color: color-mix(in srgb, #0284c7 36%, var(--border, #e2e8f0));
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
  border-right: 1px dashed var(--border, #e2e8f0);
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
  color: #0284c7;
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
  color: var(--heading, #0f172a);
  font-weight: 600;
  font-size: 12.5px;
}

.bk-slot-link :deep(.launcher-folder-mini) {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
}

.bk-slot-link:hover .bk-slot-title {
  color: #0284c7;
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
  color: var(--muted, #64748b);
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.4;
  margin-top: 6px;
}

.bk-slot-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  opacity: 0.72;
  transition: opacity 0.15s ease;
}

.bk-slot-card:hover .bk-slot-actions {
  opacity: 1;
}

.bk-mini-btn {
  height: 20px;
  min-width: 22px;
  padding: 0 5px;
  border-radius: 5px;
  border: 1px solid var(--border, #e2e8f0);
  background: var(--panel, #ffffff);
  color: var(--muted, #64748b);
  font-size: 11px;
  cursor: pointer;
}

.bk-mini-btn:hover {
  color: var(--heading, #0f172a);
  border-color: color-mix(in srgb, #0284c7 45%, var(--border, #e2e8f0));
}

.bk-mini-btn.danger:hover {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.35);
}

.bk-slot-note {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  cursor: text;
  padding: 4px 6px;
  border-radius: 7px;
  background: var(--panel, #ffffff);
  border: 1px solid transparent;
  transition: border-color 0.15s ease;
  outline: none;
}

.bk-slot-note.has-image {
  padding: 0;
  overflow: hidden;
  cursor: pointer;
}

.bk-slot-note:hover,
.bk-slot-note:focus-within {
  border-color: var(--border, #e2e8f0);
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
  top: 4px;
  right: 4px;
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
  background: #dc2626;
}

.bk-note-placeholder {
  font-size: 11.5px;
  color: var(--muted, #94a3b8);
  line-height: 1.5;
}

.bk-note-md {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text, #334155);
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
  background: var(--surface, #f1f5f9);
}

.bk-note-textarea {
  width: 100%;
  height: 100%;
  min-height: 64px;
  resize: none;
  border: 1px solid #0284c7;
  border-radius: 6px;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text, #1e293b);
  background: var(--panel, #ffffff);
  outline: none;
  box-sizing: border-box;
}

.bk-slot-empty {
  border-radius: 11px;
  border: 1.5px dashed color-mix(in srgb, var(--border, #cbd5e1) 88%, #0284c7 12%);
  background: color-mix(in srgb, var(--surface, #f8fafc) 60%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--muted, #94a3b8);
  font-size: 12px;
  min-height: 0;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.bk-slot-empty.is-drag-over,
.bk-slot-card.is-drag-over {
  border-color: #0284c7;
  background: color-mix(in srgb, #0284c7 9%, var(--panel, #ffffff));
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.18);
}

.bk-empty-num {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface, #f1f5f9);
  color: var(--muted, #64748b);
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
  background: #cbd5e1;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
}

.bk-book-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 24px;
  background: var(--surface, #f8fafc);
  border-top: 1px solid var(--border, #e2e8f0);
  flex-shrink: 0;
}

.bk-nav-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--border, #cbd5e1);
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.bk-nav-btn:hover:not(:disabled) {
  border-color: #0284c7;
  color: #0284c7;
}

.bk-nav-btn.primary {
  background: #0284c7;
  border-color: #0284c7;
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
  border: 1px solid var(--border, #e2e8f0);
  background: var(--panel, #ffffff);
  color: var(--muted, #64748b);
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
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
  font-weight: 600;
}

.bk-chapter-pill.active .dot {
  opacity: 1;
}
</style>
