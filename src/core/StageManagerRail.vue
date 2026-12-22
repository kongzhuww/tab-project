<script setup lang="ts">
import { computed, type Directive } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { isIconName } from "../icons";
import { stageManagerPosition } from "./stage-manager-position";
import {
  getMinimizedWindowSnapshot,
  windowManagerController,
  windowManagerState,
  type MinimizedWindowItem
} from "./window-manager.store";

const minimizedWindows = computed(() => windowManagerState.minimizedWindows);
const railPosition = computed(() => stageManagerPosition.value);
const isRightEdge = computed(() => railPosition.value === "right");
const isHorizontal = computed(() => railPosition.value === "top" || railPosition.value === "bottom");

const cardWidth = computed(() => {
  const count = minimizedWindows.value.length;
  if (count >= 7) return 146;
  if (count >= 5) return 160;
  return 178;
});

function isImageIcon(icon?: string): boolean {
  if (!icon) return false;
  return icon.includes("/") || icon.endsWith(".svg") || icon.endsWith(".png") || icon.endsWith(".webp");
}

function getCardMetrics(item: MinimizedWindowItem): { width: number; height: number; scale: number } {
  const width = cardWidth.value;
  const ratio = Number.isFinite(item.aspectRatio) ? Math.max(1.08, Math.min(1.9, item.aspectRatio)) : 1.5;
  const maxHeight = minimizedWindows.value.length >= 6 ? 104 : 138;
  const minHeight = minimizedWindows.value.length >= 6 ? 82 : 98;
  const height = Math.max(minHeight, Math.min(maxHeight, Math.round(width / ratio)));
  const srcW = item.sourceWidth > 40 ? item.sourceWidth : 960;
  const srcH = item.sourceHeight > 40 ? item.sourceHeight : Math.round(srcW / ratio);
  const scale = Math.max(width / srcW, height / srcH);
  return { width, height, scale };
}

function getCardStyle(item: MinimizedWindowItem): Record<string, string> {
  const { width, height } = getCardMetrics(item);
  return {
    "--stage-accent": item.accentColor || "#0284c7",
    "--stage-card-w": `${width}px`,
    "--stage-card-h": `${height}px`
  };
}

function getSnapshotStageStyle(item: MinimizedWindowItem): Record<string, string> {
  const { scale } = getCardMetrics(item);
  const srcW = item.sourceWidth > 40 ? item.sourceWidth : 960;
  const srcH = item.sourceHeight > 40 ? item.sourceHeight : 640;
  return {
    width: `${srcW}px`,
    height: `${srcH}px`,
    transform: `scale(${scale.toFixed(5)})`
  };
}

function hasSnapshot(item: MinimizedWindowItem): boolean {
  return item.snapshotVersion > 0 && Boolean(getMinimizedWindowSnapshot(item.id));
}

function mountSnapshot(host: HTMLElement, bindingValue: { id: string; version: number }) {
  const prevKey = host.dataset.stageMountedKey || "";
  const nextKey = `${bindingValue.id}:${bindingValue.version}`;
  if (prevKey === nextKey && host.childNodes.length > 0) return;

  const snap = getMinimizedWindowSnapshot(bindingValue.id);
  if (!snap) {
    host.replaceChildren();
    host.dataset.stageMountedKey = "";
    return;
  }

  host.replaceChildren(snap.element);
  host.dataset.stageMountedKey = nextKey;

  if (snap.scrollOffsets.length > 0 && typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      for (const offset of snap.scrollOffsets) {
        const target = host.querySelector(`[data-stage-scroll-idx="${offset.index}"]`) as HTMLElement | null;
        if (!target) continue;
        target.scrollTop = offset.top;
        target.scrollLeft = offset.left;
      }
    });
  }
}

const vStageSnapshot: Directive<HTMLElement, { id: string; version: number }> = {
  mounted(el, binding) {
    mountSnapshot(el, binding.value);
  },
  updated(el, binding) {
    mountSnapshot(el, binding.value);
  },
  beforeUnmount(el) {
    el.replaceChildren();
    delete el.dataset.stageMountedKey;
  }
};

function handleRestore(id: string) {
  windowManagerController.restore(id);
}

function handleClose(id: string) {
  void windowManagerController.close(id);
}
</script>

<template>
  <aside
    v-if="minimizedWindows.length > 0"
    class="stage-manager-rail"
    :class="[
      `is-${railPosition}-edge`,
      { 'is-right-edge': isRightEdge, 'is-horizontal': isHorizontal, 'is-compact': minimizedWindows.length >= 6 }
    ]"
    aria-label="已最小化窗口侧边栏"
  >
    <TransitionGroup name="stage-card" tag="div" class="stage-rail-stack">
      <div
        v-for="item in minimizedWindows"
        :key="item.id"
        class="stage-card"
        :style="getCardStyle(item)"
        role="button"
        tabindex="0"
        :title="`恢复「${item.title}」`"
        :aria-label="`恢复窗口：${item.title}`"
        @click="handleRestore(item.id)"
        @keydown.enter.prevent="handleRestore(item.id)"
        @keydown.space.prevent="handleRestore(item.id)"
      >
        <!-- 真实缩小窗口界面画布 -->
        <div class="stage-mini-window">
          <div
            v-if="hasSnapshot(item)"
            class="stage-snapshot-viewport"
            aria-hidden="true"
          >
            <div
              class="stage-snapshot-stage"
              :style="getSnapshotStageStyle(item)"
              v-stage-snapshot="{ id: item.id, version: item.snapshotVersion }"
            />
          </div>

          <!-- 无 DOM 快照时的保底迷你预览 -->
          <div v-else class="stage-fallback-preview" aria-hidden="true">
            <div class="stage-fallback-chrome">
              <span class="stage-fallback-title">{{ item.title }}</span>
            </div>
            <div class="stage-fallback-body">
              <span class="stage-fallback-bar is-lead" />
              <span class="stage-fallback-bar" />
              <span class="stage-fallback-bar is-short" />
            </div>
          </div>

          <!-- 悬停扫光提亮层 -->
          <span class="stage-mini-sheen" aria-hidden="true" />

          <!-- 悬停浮现的窗口标题胶囊 -->
          <span class="stage-hover-label" aria-hidden="true">{{ item.title }}</span>

          <!-- 悬停浮现的完整关闭按钮（位于卡片内部右上角，永不裁切） -->
          <button
            type="button"
            class="stage-card-close"
            :title="`关闭「${item.title}」`"
            :aria-label="`关闭窗口：${item.title}`"
            @click.stop="handleClose(item.id)"
          >
            <AppIcon name="close" :size="11" />
          </button>
        </div>

        <!-- 左下角 macOS 台前调度圆角矩形应用角标 -->
        <span class="stage-app-badge" aria-hidden="true">
          <img
            v-if="isImageIcon(item.icon)"
            :src="item.icon"
            class="stage-app-badge-img"
            alt=""
          />
          <AppIcon
            v-else-if="isIconName(item.icon)"
            :name="item.icon"
            :size="18"
            class="stage-app-badge-ico"
          />
          <span v-else class="stage-app-badge-glyph">{{ item.icon }}</span>
        </span>
      </div>
    </TransitionGroup>
  </aside>
</template>

<style scoped>
.stage-manager-rail {
  position: fixed;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 1050;
  padding: 10px 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  pointer-events: none;
  overflow: visible;
}

.stage-manager-rail.is-right-edge {
  left: auto;
  right: 16px;
  align-items: flex-end;
}

.stage-manager-rail.is-top-edge {
  left: 50%;
  top: 14px;
  bottom: auto;
  transform: translateX(-50%);
  padding: 0 10px;
  flex-direction: row;
  align-items: flex-start;
}

.stage-manager-rail.is-bottom-edge {
  left: 50%;
  top: auto;
  bottom: 14px;
  transform: translateX(-50%);
  padding: 0 10px;
  flex-direction: row;
  align-items: flex-end;
}

/* 共享单一 3D 视点，直接作用于每个 .stage-card 子节点，还原 macOS 台前调度真实透视斜角 */
.stage-rail-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
  perspective: 520px;
  perspective-origin: 0% 50%;
  overflow: visible;
}

.stage-manager-rail.is-compact .stage-rail-stack {
  gap: 12px;
}

.stage-manager-rail.is-right-edge .stage-rail-stack {
  perspective-origin: 100% 50%;
}

.stage-manager-rail.is-horizontal .stage-rail-stack {
  flex-direction: row;
  align-items: center;
}

.stage-manager-rail.is-top-edge .stage-rail-stack {
  perspective-origin: 50% 0%;
}

.stage-manager-rail.is-bottom-edge .stage-rail-stack {
  perspective-origin: 50% 100%;
}

.stage-card {
  position: relative;
  width: var(--stage-card-w, 178px);
  height: var(--stage-card-h, 118px);
  pointer-events: auto;
  cursor: pointer;
  outline: none;
  transform-origin: left center;
  transform: rotateY(26deg) scale(0.95);
  opacity: 0.92;
  filter: brightness(0.92) saturate(0.95);
  transition:
    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.22s ease,
    opacity 0.22s ease;
  will-change: transform, filter;
}

.stage-manager-rail.is-right-edge .stage-card {
  transform-origin: right center;
  transform: rotateY(-26deg) scale(0.95);
}

.stage-manager-rail.is-top-edge .stage-card {
  transform-origin: center top;
  transform: rotateX(-24deg) scale(0.95);
}

.stage-manager-rail.is-bottom-edge .stage-card {
  transform-origin: center bottom;
  transform: rotateX(24deg) scale(0.95);
}

/* 悬停某张卡片时，其余卡片轻微后倾收暗，凸显当前选中窗口 */
.stage-rail-stack:has(.stage-card:hover) .stage-card:not(:hover) {
  opacity: 0.72;
  filter: brightness(0.84) saturate(0.88);
  transform: rotateY(30deg) scale(0.91);
}

.stage-manager-rail.is-right-edge .stage-rail-stack:has(.stage-card:hover) .stage-card:not(:hover) {
  transform: rotateY(-30deg) scale(0.91);
}

.stage-manager-rail.is-top-edge .stage-rail-stack:has(.stage-card:hover) .stage-card:not(:hover) {
  transform: rotateX(-28deg) scale(0.91);
}

.stage-manager-rail.is-bottom-edge .stage-rail-stack:has(.stage-card:hover) .stage-card:not(:hover) {
  transform: rotateX(28deg) scale(0.91);
}

/* macOS 台前调度悬停反馈：轻盈前倾摆正、放大并明显变亮 */
.stage-card:hover,
.stage-card:focus-visible {
  z-index: 6;
  opacity: 1;
  filter: brightness(1.09) saturate(1.06);
  transform: rotateY(7deg) translateX(14px) scale(1.09);
}

.stage-manager-rail.is-right-edge .stage-card:hover,
.stage-manager-rail.is-right-edge .stage-card:focus-visible {
  transform: rotateY(-7deg) translateX(-14px) scale(1.09);
}

.stage-manager-rail.is-top-edge .stage-card:hover,
.stage-manager-rail.is-top-edge .stage-card:focus-visible {
  transform: rotateX(-6deg) translateY(14px) scale(1.09);
}

.stage-manager-rail.is-bottom-edge .stage-card:hover,
.stage-manager-rail.is-bottom-edge .stage-card:focus-visible {
  transform: rotateX(6deg) translateY(-14px) scale(1.09);
}

.stage-card:active {
  transform: rotateY(5deg) translateX(11px) scale(1.04);
}

.stage-manager-rail.is-right-edge .stage-card:active {
  transform: rotateY(-5deg) translateX(-11px) scale(1.04);
}

.stage-manager-rail.is-top-edge .stage-card:active {
  transform: rotateX(-4deg) translateY(11px) scale(1.04);
}

.stage-manager-rail.is-bottom-edge .stage-card:active {
  transform: rotateX(4deg) translateY(-11px) scale(1.04);
}

/* 缩略窗口外壳 */
.stage-mini-window {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 11px;
  overflow: hidden;
  background: var(--panel);
  border: 1px solid color-mix(in srgb, var(--border) 88%, rgba(255, 255, 255, 0.4));
  box-shadow:
    0 14px 30px rgba(15, 23, 42, 0.24),
    0 3px 8px rgba(15, 23, 42, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.42);
  transition: box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease;
}

.stage-card:hover .stage-mini-window,
.stage-card:focus-visible .stage-mini-window {
  border-color: color-mix(in srgb, var(--stage-accent, #0284c7) 48%, rgba(255, 255, 255, 0.92));
  box-shadow:
    0 22px 46px rgba(15, 23, 42, 0.3),
    0 0 0 1.5px rgba(255, 255, 255, 0.72),
    0 0 26px -4px color-mix(in srgb, var(--stage-accent, #0284c7) 42%, transparent);
}

/* 真实缩小窗口画布容器 */
.stage-snapshot-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  contain: strict;
}

.stage-snapshot-stage {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
  pointer-events: none;
  user-select: none;
}

.stage-snapshot-stage :deep([data-stage-snapshot="true"]),
.stage-snapshot-stage :deep([data-stage-snapshot="true"] *) {
  pointer-events: none !important;
  user-select: none !important;
  animation: none !important;
  transition: none !important;
}

.stage-snapshot-stage :deep(.stage-mini-iframe-placeholder) {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  background: var(--surface);
  color: var(--muted);
  font-size: 28px;
  font-weight: 600;
}

/* 无 DOM 快照时的保底视图 */
.stage-fallback-preview {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--panel);
}
.stage-fallback-chrome {
  height: 22px;
  padding: 0 9px;
  display: flex;
  align-items: center;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.stage-fallback-title {
  font-size: 10px;
  font-weight: 600;
  color: var(--heading);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.stage-fallback-body {
  flex: 1;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.stage-fallback-bar {
  height: 6px;
  width: 82%;
  border-radius: 999px;
  background: color-mix(in srgb, var(--muted) 26%, transparent);
}
.stage-fallback-bar.is-lead {
  width: 60%;
  background: color-mix(in srgb, var(--stage-accent, #0284c7) 40%, var(--muted));
}
.stage-fallback-bar.is-short {
  width: 46%;
}

/* 悬停玻璃扫光层 */
.stage-mini-sheen {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(
    122deg,
    rgba(255, 255, 255, 0.34) 0%,
    rgba(255, 255, 255, 0.1) 36%,
    transparent 64%
  );
  opacity: 0.14;
  transition: opacity 0.22s ease;
}

.stage-card:hover .stage-mini-sheen,
.stage-card:focus-visible .stage-mini-sheen {
  opacity: 0.85;
}

/* 悬停浮现窗口名提示胶囊 */
.stage-hover-label {
  position: absolute;
  right: 7px;
  bottom: 6px;
  max-width: calc(100% - 42px);
  z-index: 3;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--heading);
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  border: 1px solid color-mix(in srgb, var(--border) 80%, rgba(255, 255, 255, 0.5));
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.16);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  transform: translateY(4px);
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-manager-rail.is-right-edge .stage-hover-label {
  right: auto;
  left: 7px;
}

.stage-card:hover .stage-hover-label,
.stage-card:focus-visible .stage-hover-label {
  opacity: 1;
  transform: translateY(0);
}

/* 左下角 macOS 圆角矩形应用角标 */
.stage-app-badge {
  position: absolute;
  left: -8px;
  bottom: -6px;
  z-index: 4;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--panel);
  border: 1px solid color-mix(in srgb, var(--border) 76%, rgba(255, 255, 255, 0.65));
  box-shadow:
    0 6px 16px rgba(15, 23, 42, 0.26),
    0 1px 3px rgba(15, 23, 42, 0.14);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease;
}

.stage-manager-rail.is-right-edge .stage-app-badge {
  left: auto;
  right: -8px;
}

.stage-card:hover .stage-app-badge,
.stage-card:focus-visible .stage-app-badge {
  transform: scale(1.08) translateY(-1px);
  box-shadow:
    0 10px 22px rgba(15, 23, 42, 0.3),
    0 0 0 1px color-mix(in srgb, var(--stage-accent, #0284c7) 32%, transparent);
}

.stage-app-badge-img {
  width: 22px;
  height: 22px;
  object-fit: contain;
}
.stage-app-badge-ico {
  color: var(--stage-accent, #0284c7);
}
.stage-app-badge-glyph {
  font-size: 17px;
  line-height: 1;
}

/* 完整显示的悬停关闭按钮（内嵌于右上角，绝不被外框裁切） */
.stage-card-close {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 5;
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--border) 85%, rgba(255, 255, 255, 0.6));
  background: color-mix(in srgb, var(--panel) 92%, transparent);
  color: var(--heading);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transform: scale(0.82);
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22);
  transition:
    opacity 0.18s ease,
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.stage-manager-rail.is-right-edge .stage-card-close {
  right: auto;
  left: 6px;
}

.stage-card:hover .stage-card-close,
.stage-card:focus-within .stage-card-close {
  opacity: 1;
  transform: scale(1);
}

.stage-card-close:hover {
  background: var(--tp-control-danger);
  border-color: var(--tp-control-danger);
  color: #ffffff;
}

/* 进出场过渡动效 */
.stage-card-enter-active,
.stage-card-leave-active {
  transition:
    opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-card-move {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-card-enter-from,
.stage-card-leave-to {
  opacity: 0;
  transform: rotateY(26deg) translateX(32px) scale(0.8);
}

.stage-manager-rail.is-right-edge .stage-card-enter-from,
.stage-manager-rail.is-right-edge .stage-card-leave-to {
  transform: rotateY(-26deg) translateX(-32px) scale(0.8);
}

@media (prefers-reduced-motion: reduce) {
  .stage-card,
  .stage-mini-window,
  .stage-app-badge,
  .stage-card-close,
  .stage-hover-label,
  .stage-card-enter-active,
  .stage-card-leave-active,
  .stage-card-move {
    transition: none !important;
  }
}
</style>
