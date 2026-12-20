<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { AppIcon, WindowControls } from "../sdk/ui";
import { imageViewerState as state, imageViewerController as controller } from "./image-viewer-store";
import { notificationController } from "../notifications/store";
import { windowManagerController } from "../core/window-manager.store";
import { fetchWithTimeout } from "../core/http-timeout";
import { sendRuntimeMessage } from "../core/runtime-protocol";

const windowRef = ref<HTMLElement | null>(null);
const pos = ref<{ x: number; y: number }>({ x: 100, y: 80 });
const winSize = ref<{ width: number; height: number }>({ width: 640, height: 460 });

// 窗口顶栏拖拽
let isWindowDragging = false;
let startMouseX = 0;
let startMouseY = 0;
let startPosX = 0;
let startPosY = 0;

// 窗口右下角自由缩放尺寸
let isWindowResizing = false;
let resizeStartX = 0;
let resizeStartY = 0;
let resizeInitialW = 0;
let resizeInitialH = 0;
const userResizedWindow = ref(false);

// 画布平移 (Pan) 状态（仅放大时可平移，缩小时自动居中）
const panX = ref(0);
const panY = ref(0);
const isPanning = ref(false);
let photoDragStartX = 0;
let photoDragStartY = 0;
let photoInitialPanX = 0;
let photoInitialPanY = 0;

// 保存到文件夹下拉
interface FolderOption { id: string; name: string; depth: number; }
const saveMenuOpen = ref(false);
const saveFolders = ref<FolderOption[]>([]);
const loadingFolders = ref(false);
const savingFolderId = ref<string | null>(null);

const HEADER_H = 42;
const CANVAS_PAD = 24;

function adaptWindowToImage(nw: number, nh: number) {
  if (!nw || !nh) return;
  if (userResizedWindow.value) {
    resetPanAndZoom();
    return;
  }
  const winW = typeof window !== "undefined" ? window.innerWidth : 1920;
  const winH = typeof window !== "undefined" ? window.innerHeight : 1080;
  const MIN_W = 460;
  const MIN_H = 320;
  const MAX_W = Math.max(MIN_W, Math.min(Math.round(winW * 0.82), 1120));
  const MAX_H = Math.max(MIN_H, Math.min(Math.round(winH * 0.82), 760));

  const maxContentW = MAX_W - CANVAS_PAD * 2;
  const maxContentH = MAX_H - HEADER_H - CANVAS_PAD * 2;

  let targetW = nw;
  let targetH = nh;
  if (targetW > maxContentW || targetH > maxContentH) {
    const scale = Math.min(maxContentW / targetW, maxContentH / targetH);
    targetW = Math.round(targetW * scale);
    targetH = Math.round(targetH * scale);
  }

  const finalW = Math.max(MIN_W, Math.min(MAX_W, targetW + CANVAS_PAD * 2));
  const finalH = Math.max(MIN_H, Math.min(MAX_H, targetH + HEADER_H + CANVAS_PAD * 2));

  winSize.value = { width: finalW, height: finalH };
  pos.value = {
    x: Math.max(16, Math.round((winW - finalW) / 2)),
    y: Math.max(20, Math.round((winH - finalH) / 2)),
  };
  resetPanAndZoom();
}

watch(
  () => state.isOpen,
  (open) => {
    saveMenuOpen.value = false;
    savingFolderId.value = null;
    if (open) {
      userResizedWindow.value = false;
      resetPanAndZoom();
      if (state.naturalWidth && state.naturalHeight) {
        adaptWindowToImage(state.naturalWidth, state.naturalHeight);
      } else {
        const winW = typeof window !== "undefined" ? window.innerWidth : 1920;
        const winH = typeof window !== "undefined" ? window.innerHeight : 1080;
        const initW = Math.min(640, winW - 48);
        const initH = Math.min(460, winH - 64);
        winSize.value = { width: initW, height: initH };
        pos.value = {
          x: Math.max(16, Math.round((winW - initW) / 2)),
          y: Math.max(20, Math.round((winH - initH) / 2)),
        };
      }
    }
  },
  { immediate: true }
);

watch(
  () => state.src,
  () => {
    saveMenuOpen.value = false;
    panX.value = 0;
    panY.value = 0;
    isPanning.value = false;
  }
);

// 缩小回 <= 100% 时自动居中，避免图片偏出画面
watch(
  () => state.zoom,
  (z) => {
    if (z <= 1) {
      panX.value = 0;
      panY.value = 0;
    } else {
      clampPan();
    }
  }
);

function clampPan() {
  const maxX = Math.max(0, Math.round((winSize.value.width * (state.zoom - 1)) / 2 + 120));
  const maxY = Math.max(0, Math.round(((winSize.value.height - HEADER_H) * (state.zoom - 1)) / 2 + 120));
  panX.value = Math.max(-maxX, Math.min(maxX, panX.value));
  panY.value = Math.max(-maxY, Math.min(maxY, panY.value));
}

// 顶栏拖拽移动窗口
function onHeaderPointerDown(e: PointerEvent) {
  if ((e.target as HTMLElement).closest("button, a, input, .viewer-save-popover")) return;
  const header = e.currentTarget as HTMLElement;
  try { header.setPointerCapture(e.pointerId); } catch {}
  isWindowDragging = true;
  startMouseX = e.clientX;
  startMouseY = e.clientY;
  startPosX = pos.value.x;
  startPosY = pos.value.y;
}
function onHeaderPointerMove(e: PointerEvent) {
  if (!isWindowDragging) return;
  pos.value = {
    x: Math.max(10 - winSize.value.width + 120, Math.min(window.innerWidth - 120, startPosX + (e.clientX - startMouseX))),
    y: Math.max(8, Math.min(window.innerHeight - HEADER_H - 8, startPosY + (e.clientY - startMouseY))),
  };
}
function onHeaderPointerUp(e: PointerEvent) {
  if (!isWindowDragging) return;
  isWindowDragging = false;
  try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
}

// 右下角自由调节窗口尺寸
function onResizePointerDown(e: PointerEvent) {
  e.preventDefault();
  e.stopPropagation();
  const handle = e.currentTarget as HTMLElement;
  try { handle.setPointerCapture(e.pointerId); } catch {}
  isWindowResizing = true;
  userResizedWindow.value = true;
  resizeStartX = e.clientX;
  resizeStartY = e.clientY;
  resizeInitialW = winSize.value.width;
  resizeInitialH = winSize.value.height;
}
function onResizePointerMove(e: PointerEvent) {
  if (!isWindowResizing) return;
  const maxW = Math.max(460, window.innerWidth - pos.value.x - 12);
  const maxH = Math.max(320, window.innerHeight - pos.value.y - 12);
  winSize.value = {
    width: Math.max(460, Math.min(maxW, resizeInitialW + (e.clientX - resizeStartX))),
    height: Math.max(320, Math.min(maxH, resizeInitialH + (e.clientY - resizeStartY))),
  };
  if (state.zoom > 1) clampPan();
}
function onResizePointerUp(e: PointerEvent) {
  if (!isWindowResizing) return;
  isWindowResizing = false;
  try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
}

// 画布内拖拽平移（仅在放大 > 100% 时平移）
function onViewportPointerDown(e: PointerEvent) {
  if ((e.target as HTMLElement).closest("button, a")) return;
  if (e.button !== 0) return;
  saveMenuOpen.value = false;
  if (state.zoom <= 1) return;
  const vp = e.currentTarget as HTMLElement;
  try { vp.setPointerCapture(e.pointerId); } catch {}
  isPanning.value = true;
  photoDragStartX = e.clientX;
  photoDragStartY = e.clientY;
  photoInitialPanX = panX.value;
  photoInitialPanY = panY.value;
}
function onViewportPointerMove(e: PointerEvent) {
  if (!isPanning.value) return;
  panX.value = photoInitialPanX + (e.clientX - photoDragStartX);
  panY.value = photoInitialPanY + (e.clientY - photoDragStartY);
  clampPan();
}
function onViewportPointerUp(e: PointerEvent) {
  if (!isPanning.value) return;
  isPanning.value = false;
  try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
}

function resetPanAndZoom() {
  controller.resetZoom();
  panX.value = 0;
  panY.value = 0;
  isPanning.value = false;
}

function onViewportDoubleClick() {
  if (state.zoom !== 1 || state.rotation !== 0 || panX.value !== 0 || panY.value !== 0) {
    resetPanAndZoom();
  } else {
    controller.setZoom(2.0);
  }
}

const imageTransformStyle = computed(() => ({
  transform: `translate3d(${panX.value}px, ${panY.value}px, 0px) rotate(${state.rotation}deg) scale(${state.zoom})`,
  transition: isPanning.value ? "none" : "transform 0.16s cubic-bezier(0.16, 1, 0.3, 1)",
}));

function handleImageLoad(e: Event) {
  const img = e.target as HTMLImageElement;
  if (!state.isOpen || img.getAttribute("src") !== state.src) return;
  const nw = img.naturalWidth || 400;
  const nh = img.naturalHeight || 300;
  controller.setDimensions(nw, nh);
  adaptWindowToImage(nw, nh);
}

function onWheel(e: WheelEvent) {
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.15 : -0.15;
  controller.setZoom(state.zoom + delta);
}

async function toggleSaveFolderMenu() {
  if (saveMenuOpen.value) {
    saveMenuOpen.value = false;
    return;
  }
  saveMenuOpen.value = true;
  loadingFolders.value = true;
  try {
    const mod = await import("../background/context-sticker");
    const list = await mod.listContextStickerFolders();
    saveFolders.value = list.length ? list : [{ id: "默认", name: "默认", depth: 0 }];
  } catch {
    saveFolders.value = [{ id: "默认", name: "默认", depth: 0 }];
  } finally {
    loadingFolders.value = false;
  }
}

async function saveCurrentImageToFolder(folderId: string) {
  if (!state.src || savingFolderId.value) return;
  savingFolderId.value = folderId;
  try {
    let folderName: string | undefined;
    try {
      const [{ saveContextSticker }, { detectStickerImageType }] = await Promise.all([
        import("../background/context-sticker"),
        import("../stickers/image-transfer"),
      ]);
      const normalized = state.src.replace(/^http:\/\/([^/]*(?:hdslb\.com|bilibili\.com)\/)/i, "https://$1");
      const resp = await fetchWithTimeout(normalized, { credentials: "omit", referrerPolicy: "no-referrer", timeoutMs: 15000 });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      let blob = await resp.blob();
      const header = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
      const ascii = String.fromCharCode(...header);
      let ext: string;
      let mime: string;
      if (ascii.includes("ftypavif") || ascii.includes("ftypavis") || blob.type === "image/avif") {
        const bitmap = await createImageBitmap(blob);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
          const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
          if (!png) throw new Error("AVIF 转 PNG 失败");
          blob = png;
          ext = "png";
          mime = "image/png";
        } finally {
          bitmap.close();
        }
      } else {
        [ext, mime] = await detectStickerImageType(blob);
        if (blob.type !== mime) blob = new Blob([blob], { type: mime });
      }
      const saved = await saveContextSticker(blob, ext, { folder: folderId, name: state.alt || undefined });
      folderName = saved.folderName;
    } catch (localErr) {
      const bgRes = await sendRuntimeMessage({
        type: "stickers:save-url-to-folder",
        url: state.src,
        folder: folderId,
        name: state.alt || undefined,
      });
      if (bgRes?.ok) folderName = bgRes.folderName;
      else throw new Error(bgRes?.error || (localErr instanceof Error ? localErr.message : "图片保存失败"));
    }
    notificationController.show({
      appName: "表情包",
      title: "已保存到文件夹",
      message: `图片已保存到「${folderName || folderId || "默认"}」`,
      level: "success",
      duration: 2500,
      history: false,
    });
    saveMenuOpen.value = false;
  } catch (err: any) {
    notificationController.show({
      appName: "表情包",
      title: "保存图片失败",
      message: err instanceof Error ? err.message : String(err || "保存失败"),
      level: "error",
      duration: 3200,
      history: false,
    });
  } finally {
    savingFolderId.value = null;
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!state.isOpen) return;
  if (e.key === "Escape") {
    if (saveMenuOpen.value) saveMenuOpen.value = false;
    else controller.close();
  } else if (e.key === "ArrowLeft" && state.galleryCount > 1) {
    e.preventDefault();
    controller.prev();
  } else if (e.key === "ArrowRight" && state.galleryCount > 1) {
    e.preventDefault();
    controller.next();
  } else if (e.key === "+" || e.key === "=") {
    controller.zoomIn();
  } else if (e.key === "-") {
    controller.zoomOut();
  } else if (e.key === "0") {
    resetPanAndZoom();
  }
}

const isMinimized = ref(false);
const IMAGE_VIEWER_WINDOW_ID = "image-viewer";

function registerImageWindow() {
  windowManagerController.register({
    id: IMAGE_VIEWER_WINDOW_ID,
    title: "图片查看器",
    icon: "🖼️",
    getElement: () => windowRef.value,
    onActivate: () => {
      isMinimized.value = false;
    },
    onMinimize: () => {
      isMinimized.value = true;
    },
    onClose: () => {
      isMinimized.value = false;
      controller.close();
      return true;
    },
  });
}

function handleMinimize() {
  registerImageWindow();
  windowManagerController.minimize(IMAGE_VIEWER_WINDOW_ID);
}

watch(
  () => [state.isOpen, state.src] as const,
  ([open]) => {
    if (open && isMinimized.value) {
      isMinimized.value = false;
      void windowManagerController.activate(IMAGE_VIEWER_WINDOW_ID);
    }
    if (!open) {
      isMinimized.value = false;
    }
  }
);

onMounted(() => {
  registerImageWindow();
  window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  windowManagerController.unregister(IMAGE_VIEWER_WINDOW_ID, () => windowRef.value);
  window.removeEventListener("keydown", handleKeydown);
  controller.close();
});
</script>

<template>
  <Teleport to="body">
    <div v-if="state.isOpen" v-show="!isMinimized" class="floating-img-overlay">
      <div
        ref="windowRef"
        class="floating-img-window"
        :style="{
          position: 'fixed',
          left: `${pos.x}px`,
          top: `${pos.y}px`,
          width: `${winSize.width}px`,
          height: `${winSize.height}px`,
          margin: '0'
        }"
        role="dialog"
        aria-modal="false"
        aria-label="统一图片查看器"
      >
        <!-- 顶部工具栏 -->
        <header
          class="floating-img-header"
          @pointerdown="onHeaderPointerDown"
          @pointermove="onHeaderPointerMove"
          @pointerup="onHeaderPointerUp"
          @pointercancel="onHeaderPointerUp"
        >
          <div class="floating-img-title">
            <svg class="floating-img-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <rect x="2" y="2.5" width="12" height="11" rx="2" />
              <circle cx="5.8" cy="6" r="1.1" fill="currentColor" stroke="none" />
              <path d="m2.5 11.5 3.2-3 2.5 2.4 2.1-2 3.2 2.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span class="floating-img-name" :title="state.alt">{{ state.alt }}</span>
            <span v-if="state.galleryCount > 1" class="floating-img-badge">
              {{ state.galleryIndex + 1 }} / {{ state.galleryCount }}
            </span>
            <span v-if="state.naturalWidth" class="floating-img-dimen">
              {{ state.naturalWidth }} × {{ state.naturalHeight }}
            </span>
          </div>

          <div class="floating-img-actions">
            <button type="button" class="floating-tool-btn" title="缩小 (-)" @click="controller.zoomOut">−</button>
            <span class="floating-zoom-tag">{{ Math.round(state.zoom * 100) }}%</span>
            <button type="button" class="floating-tool-btn" title="放大 (+)" @click="controller.zoomIn">+</button>
            <button type="button" class="floating-tool-btn text-btn" title="适应窗口并居中 (0)" @click="resetPanAndZoom">适应</button>
            <button type="button" class="floating-tool-btn" title="顺时针旋转 90°" @click="controller.rotateRight"><AppIcon name="refresh" :size="14" /></button>

            <div class="floating-divider" />

            <!-- 保存到文件夹 -->
            <div v-if="state.canSaveToFolder" class="viewer-save-wrap">
              <button
                type="button"
                class="floating-action-btn"
                title="保存到表情包文件夹"
                @click.stop="toggleSaveFolderMenu"
              >
                <AppIcon name="folder" :size="13" /> 保存
              </button>
              <div v-if="saveMenuOpen" class="viewer-save-popover" @click.stop>
                <div class="viewer-save-head">保存到文件夹</div>
                <div v-if="loadingFolders" class="viewer-save-status">正在读取文件夹…</div>
                <div v-else class="viewer-save-list">
                  <button
                    v-for="folder in saveFolders"
                    :key="folder.id"
                    type="button"
                    class="viewer-save-item"
                    :disabled="Boolean(savingFolderId)"
                    :style="{ paddingLeft: `${10 + Math.min(folder.depth, 4) * 12}px` }"
                    @click="saveCurrentImageToFolder(folder.id)"
                  >
                    <span class="viewer-save-ico"><template v-if="folder.depth > 0">↳ </template><AppIcon name="folder" :size="13" /></span>
                    <span class="viewer-save-name">{{ folder.name }}</span>
                    <span v-if="savingFolderId === folder.id" class="viewer-save-busy">保存中…</span>
                  </button>
                </div>
              </div>
            </div>

            <button type="button" class="floating-action-btn" title="复制图片到剪贴板" @click="controller.copyImage">
              <AppIcon name="copy" :size="13" /> 复制
            </button>
            <WindowControls
              :show-minimize="true"
              :show-close="true"
              minimize-title="最小化到左侧"
              close-title="关闭 (Esc)"
              @minimize="handleMinimize"
              @close="controller.close"
            />
          </div>
        </header>

        <!-- 画布视口 -->
        <div
          class="floating-img-viewport"
          :class="{ 'can-pan': state.zoom > 1, 'is-grabbing': isPanning }"
          @wheel="onWheel"
          @dblclick="onViewportDoubleClick"
          @pointerdown="onViewportPointerDown"
          @pointermove="onViewportPointerMove"
          @pointerup="onViewportPointerUp"
          @pointercancel="onViewportPointerUp"
        >
          <button
            v-if="state.galleryCount > 1"
            type="button"
            class="floating-nav-btn prev"
            title="上一张 (←)"
            @click.stop="controller.prev()"
          >‹</button>

          <div class="floating-img-canvas">
            <div v-if="state.loading" class="floating-img-loading">正在加载原图…</div>
            <img
              v-else-if="state.src"
              :key="state.src"
              :src="state.src"
              :alt="state.alt"
              class="floating-render-img"
              :style="imageTransformStyle"
              referrerpolicy="no-referrer"
              @load="handleImageLoad"
            />
          </div>

          <button
            v-if="state.galleryCount > 1"
            type="button"
            class="floating-nav-btn next"
            title="下一张 (→)"
            @click.stop="controller.next()"
          >›</button>
        </div>

        <!-- 右下角尺寸调节手柄 -->
        <div
          class="floating-resize-handle"
          title="拖拽调整窗口大小"
          @pointerdown="onResizePointerDown"
          @pointermove="onResizePointerMove"
          @pointerup="onResizePointerUp"
          @pointercancel="onResizePointerUp"
        />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* 全局零遮罩无模态看图层 */
.floating-img-overlay {
  position: fixed;
  inset: 0;
  z-index: 100010;
  background: transparent !important;
  pointer-events: none;
}

.floating-img-window {
  pointer-events: auto;
  position: fixed;
  background: var(--panel);
  border-radius: 12px;
  border: 1px solid var(--border);
  box-shadow: 0 20px 56px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  user-select: none;
  color: var(--text);
  animation: viewer-pop 0.16s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes viewer-pop {
  from { opacity: 0; transform: scale(0.97); }
  to { opacity: 1; transform: scale(1); }
}

/* 顶部标题栏 */
.floating-img-header {
  height: 42px;
  padding: 0 10px 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  cursor: grab;
  flex-shrink: 0;
  position: relative;
  z-index: 6;
}
.floating-img-header:active {
  cursor: grabbing;
}

.floating-img-title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}
.floating-img-svg {
  width: 15px;
  height: 15px;
  color: var(--brand-accent, #0284c7);
  flex-shrink: 0;
}
.floating-img-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.floating-img-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  color: var(--brand-accent, #0284c7);
  flex-shrink: 0;
}
.floating-img-dimen {
  font-size: 11px;
  color: var(--muted);
  background: var(--panel);
  border: 1px solid var(--border);
  padding: 1px 6px;
  border-radius: 4px;
  white-space: nowrap;
  flex-shrink: 0;
}

.floating-img-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.floating-tool-btn,
.floating-action-btn {
  height: 26px;
  min-width: 26px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
.floating-tool-btn:hover,
.floating-action-btn:hover {
  border-color: var(--brand-accent, #0284c7);
  color: var(--brand-accent, #0284c7);
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.08));
}
.floating-tool-btn.text-btn {
  font-size: 11.5px;
}

.floating-zoom-tag {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
  min-width: 38px;
  text-align: center;
}

.floating-divider {
  width: 1px;
  height: 16px;
  background: var(--border);
  margin: 0 3px;
}

.floating-close-btn {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 13px;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.floating-close-btn:hover {
  background: rgba(239, 68, 68, 0.12);
  color: var(--tp-control-danger);
}

/* 保存到文件夹下拉 */
.viewer-save-wrap {
  position: relative;
}
.viewer-save-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  min-width: 196px;
  max-width: 248px;
  padding: 5px;
  border-radius: 9px;
  background: var(--panel);
  border: 1px solid var(--border);
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.viewer-save-head {
  padding: 4px 8px 3px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}
.viewer-save-status {
  padding: 8px;
  font-size: 12px;
  color: var(--muted);
}
.viewer-save-list {
  max-height: 210px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.viewer-save-item {
  width: 100%;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  padding: 6px 8px;
  display: flex;
  align-items: center;
  gap: 7px;
  text-align: left;
  cursor: pointer;
}
.viewer-save-item:hover:not(:disabled) {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.1));
  color: var(--brand-accent, #0284c7);
}
.viewer-save-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.viewer-save-busy {
  font-size: 11px;
  color: var(--brand-accent, #0284c7);
}

/* 视口画布 */
.floating-img-viewport {
  flex: 1;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 16px;
  box-sizing: border-box;
  background: var(--surface);
  cursor: default;
}
.floating-img-viewport.can-pan {
  cursor: grab;
}
.floating-img-viewport.is-grabbing {
  cursor: grabbing;
}

.floating-img-canvas {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.floating-img-loading {
  font-size: 13px;
  color: var(--muted);
}

.floating-render-img {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 4px;
  transform-origin: center center;
  will-change: transform;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: auto;
}

/* 多图切换箭头 */
.floating-nav-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 4;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--heading);
  font-size: 22px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.14);
  transition: transform 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.floating-nav-btn:hover {
  border-color: var(--brand-accent, #0284c7);
  color: var(--brand-accent, #0284c7);
  transform: translateY(-50%) scale(1.06);
}
.floating-nav-btn.prev { left: 12px; }
.floating-nav-btn.next { right: 12px; }

/* 右下角调节手柄 */
.floating-resize-handle {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 16px;
  height: 16px;
  cursor: nwse-resize;
  z-index: 8;
}
.floating-resize-handle::after {
  content: "";
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 7px;
  height: 7px;
  border-right: 2px solid var(--muted);
  border-bottom: 2px solid var(--muted);
  opacity: 0.45;
  border-radius: 1px;
}
</style>
