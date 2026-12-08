<template>
  <div class="sfp-accordion" role="region" :aria-label="`${label} 功能预览`">
    <div class="sfp-meta-bar">
      <span class="sfp-scope-tag" :class="meta.scopeClass">{{ meta.scopeText }}</span>
      <span class="sfp-summary">{{ meta.summary }}</span>
    </div>

    <!-- 1. 导航轮盘 / 工具轮盘：直接读取真实启用项，还原环形轮盘与中心悬浮球 -->
    <div v-if="toolId === 'nav-wheel' || toolId === 'toolbox'" class="sfp-wheel-layout">
      <div class="sfp-wheel-canvas" aria-hidden="true">
        <div class="sfp-wheel-ring">
          <button
            v-for="sector in previewSectors"
            :key="sector.id"
            type="button"
            class="sfp-wheel-sector"
            :class="{ active: hoveredSector?.id === sector.id }"
            :style="{ left: `${sector.x}px`, top: `${sector.y}px` }"
            tabindex="-1"
            @mouseenter="hoveredSector = sector"
            @mouseleave="hoveredSector = null"
          >
            <span class="sfp-wheel-sector-icon">
              <img v-if="isImageIcon(sector.icon)" :src="sector.icon" alt="" />
              <template v-else>{{ sector.icon || "🔗" }}</template>
            </span>
            <span class="sfp-wheel-sector-label">{{ sector.title }}</span>
          </button>

          <div class="sfp-wheel-hub" :class="{ active: Boolean(hoveredSector) }">
            <span class="sfp-wheel-hub-icon">
              <img v-if="hoveredSector && isImageIcon(hoveredSector.icon)" :src="hoveredSector.icon" alt="" />
              <template v-else>{{ hoveredSector ? hoveredSector.icon : (toolId === 'toolbox' ? '🧰' : '🧭') }}</template>
            </span>
            <strong class="sfp-wheel-hub-title">
              {{ hoveredSector ? hoveredSector.title : (toolId === 'toolbox' ? '工具轮盘' : '快捷轮盘') }}
            </strong>
            <span class="sfp-wheel-hub-desc">
              {{ hoveredSector ? (hoveredSector.desc || '点击即可打开') : '移动鼠标选择' }}
            </span>
          </div>
        </div>
      </div>

      <div class="sfp-wheel-info">
        <div class="sfp-info-heading">
          {{ toolId === "toolbox" ? "当前已启用工具扇区" : "当前轮盘包含入口" }}（{{ previewSectors.length }}）
        </div>
        <div v-if="previewSectors.length" class="sfp-chip-list">
          <span
            v-for="sector in previewSectors"
            :key="sector.id"
            class="sfp-item-chip"
            :class="{ active: hoveredSector?.id === sector.id }"
            @mouseenter="hoveredSector = sector"
            @mouseleave="hoveredSector = null"
          >
            {{ sector.title }}
          </span>
        </div>
        <p v-else class="sfp-empty-tip">暂无已启用的独立组件，前往「01 组件库」启用后会自动出现在此轮盘。</p>
      </div>
    </div>

    <!-- 2. 设置 -->
    <div v-else-if="toolId === 'settings'" class="sfp-stage">
      <div class="sfp-mini-window">
        <div class="sfp-settings-mock">
          <div class="sfp-settings-rail">
            <span class="sfp-rail-item">01 组件</span>
            <span class="sfp-rail-item">02 商店</span>
            <span class="sfp-rail-item active">03 快捷键</span>
            <span class="sfp-rail-item">05 壁纸</span>
          </div>
          <div class="sfp-settings-pane">
            <span class="sfp-line wide" />
            <div class="sfp-line-pair">
              <span class="sfp-pill-box" />
              <span class="sfp-pill-box" />
            </div>
            <span class="sfp-line medium" />
          </div>
        </div>
      </div>
    </div>

    <!-- 4. 聚焦搜索栏 -->
    <div v-else-if="toolId === 'search'" class="sfp-stage">
      <div class="sfp-search-mock">
        <div class="sfp-search-box-mock">
          <AppIcon name="search" :size="13" class="sfp-search-icon" />
          <span class="sfp-search-text">输入关键词检索</span>
          <span class="sfp-search-caret" />
          <span class="sfp-search-engine">Web / B站 / GitHub</span>
        </div>
        <div class="sfp-search-hints">
          <span class="sfp-hint-pill">匹配历史与书签</span>
          <span class="sfp-hint-pill">点击左侧图标切换源</span>
        </div>
      </div>
    </div>

    <!-- 5. todoist 任务看板 -->
    <div v-else-if="toolId === 'todoist'" class="sfp-stage">
      <div class="sfp-mini-window">
        <div class="sfp-mini-bar">
          <span class="sfp-mini-dot accent" />
          <span class="sfp-mini-title">Todoist 任务看板</span>
          <span class="sfp-mini-pill">待办 / 日历</span>
        </div>
        <div class="sfp-todo-cols">
          <div class="sfp-todo-col">
            <div class="sfp-todo-item done"><span class="sfp-check">✓</span><span class="sfp-line wide" /></div>
            <div class="sfp-todo-item"><span class="sfp-check" /><span class="sfp-line medium" /></div>
          </div>
          <div class="sfp-todo-cal">
            <span class="sfp-cal-head">日程联动</span>
            <div class="sfp-cal-dots"><i v-for="d in 6" :key="d" /></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 6. 网易云模块 -->
    <div v-else-if="toolId === 'music'" class="sfp-stage">
      <div class="sfp-mini-window">
        <div class="sfp-music-top">
          <div class="sfp-music-list">
            <span class="sfp-line wide" />
            <span class="sfp-line medium" />
          </div>
        </div>
        <div class="sfp-music-bar">
          <span class="sfp-music-cover" />
          <div class="sfp-music-meta">
            <span class="sfp-line wide" />
            <span class="sfp-music-track"><i /></span>
          </div>
          <span class="sfp-music-play">▶</span>
        </div>
      </div>
    </div>

    <!-- 7. 表情库 -->
    <div v-else-if="toolId === 'stickers'" class="sfp-stage">
      <div class="sfp-mini-window">
        <div class="sfp-mini-bar">
          <span class="sfp-mini-dot" />
          <span class="sfp-mini-title">表情库 · 4 列紧凑分页</span>
        </div>
        <div class="sfp-sticker-grid">
          <span v-for="item in ['😀', '🥳', '✨', '🎯', '🐱', '🔥', '💡', '🎉']" :key="item" class="sfp-sticker-cell">{{ item }}</span>
        </div>
      </div>
    </div>

    <!-- 8. 浏览器侧边栏 -->
    <div v-else-if="toolId === 'open-side-panel'" class="sfp-stage">
      <div class="sfp-browser-mock">
        <div class="sfp-browser-page">
          <span class="sfp-browser-url">https://example.com</span>
          <span class="sfp-line wide" />
          <span class="sfp-line medium" />
        </div>
        <div class="sfp-browser-sidebar">
          <span class="sfp-sidebar-badge">右侧侧边栏</span>
          <span class="sfp-line wide" />
          <span class="sfp-line short" />
        </div>
      </div>
    </div>

    <!-- 9. 回到新标签页 -->
    <div v-else-if="toolId === 'focus-newtab'" class="sfp-stage">
      <div class="sfp-browser-mock is-tab-focus">
        <div class="sfp-tabstrip">
          <span class="sfp-tab">普通网页 A</span>
          <span class="sfp-tab">普通网页 B</span>
          <span class="sfp-tab active">↪ 新标签页</span>
        </div>
        <div class="sfp-tabstrip-body">
          <span class="sfp-line medium" />
          <span class="sfp-line short" />
        </div>
      </div>
    </div>

    <!-- 10. 通用模块兜底 -->
    <div v-else class="sfp-stage">
      <div class="sfp-mini-window">
        <div class="sfp-mini-bar">
          <span class="sfp-mini-dot accent" />
          <span class="sfp-mini-title">{{ label }}</span>
        </div>
        <div class="sfp-settings-pane">
          <span class="sfp-line wide" />
          <span class="sfp-line medium" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getNavWheelPreviewItems } from "../nav-wheel/runtime";
import { pluginMarketController } from "../modules/market-store";

interface PreviewSector {
  id: string;
  title: string;
  desc: string;
  icon: string;
  x: number;
  y: number;
}

const props = defineProps<{
  toolId: string;
  label: string;
}>();

const hoveredSector = ref<PreviewSector | null>(null);

const META_MAP: Record<string, { scopeText: string; scopeClass: string; summary: string }> = {
  "nav-wheel": {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "在光标周围展开环形导航轮盘，快速切换常用功能页面与快捷书签。",
  },
  toolbox: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "展开工具轮盘，集中唤出你在「01 组件库」中启用的独立模块窗口。",
  },
  settings: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "一键打开或关闭扩展设置弹窗（外观、组件、快捷键与同步等）。",
  },
  search: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "自动滚动到首页搜索框、聚焦并全选当前文字，直接输入即可搜索。",
  },
  todoist: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "唤出、置顶或最小化 Todoist 任务看板与日历联动浮窗。",
  },
  music: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "唤出、置顶或最小化网易云音乐播放器窗口。",
  },
  stickers: {
    scopeText: "新标签页内",
    scopeClass: "is-local",
    summary: "打开或收起表情包辅助窗口，按分类浏览并一键复制。",
  },
  "open-side-panel": {
    scopeText: "浏览器全局",
    scopeClass: "is-global",
    summary: "在任意普通网页右侧呼出或收起覆盖式侧边栏；点击右侧按键槽可去浏览器设置改键。",
  },
  "focus-newtab": {
    scopeText: "浏览器全局",
    scopeClass: "is-global",
    summary: "从当前正在浏览的任意网页快速切回（或新建）扩展新标签页；需在浏览器快捷键页修改。",
  },
};

const meta = computed(() => META_MAP[props.toolId] || {
  scopeText: "新标签页内",
  scopeClass: "is-local",
  summary: `快速打开、切换或收起「${props.label}」对应功能窗口。`,
});

const previewSectors = computed<PreviewSector[]>(() => {
  if (props.toolId !== "nav-wheel" && props.toolId !== "toolbox") return [];
  // Track pluginMarketController.state.installedIds so enabling/disabling modules updates the preview live.
  void pluginMarketController.state.installedIds.length;
  const raw = getNavWheelPreviewItems(props.toolId === "toolbox" ? "tools" : "main");
  const count = raw.length;
  if (!count) return [];
  const center = 84;
  const orbit = count > 8 ? 58 : 54;
  return raw.map((item, idx) => {
    const angle = (-90 + (360 / count) * idx) * (Math.PI / 180);
    return {
      id: item.id,
      title: item.title,
      desc: item.desc,
      icon: item.icon,
      x: Math.round(center + Math.cos(angle) * orbit),
      y: Math.round(center + Math.sin(angle) * orbit),
    };
  });
});

function isImageIcon(icon: string | undefined): boolean {
  if (!icon) return false;
  return (
    icon.endsWith(".svg") ||
    icon.endsWith(".png") ||
    icon.endsWith(".ico") ||
    icon.endsWith(".webp") ||
    icon.endsWith(".jpg") ||
    icon.startsWith("assets/") ||
    icon.startsWith("http://") ||
    icon.startsWith("https://") ||
    icon.startsWith("data:")
  );
}
</script>

<style scoped>
.sfp-accordion {
  padding: 9px 11px 11px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel, var(--surface)) 72%, transparent);
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
}

.sfp-meta-bar {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
}

.sfp-scope-tag {
  flex-shrink: 0;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
}

.sfp-scope-tag.is-local {
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 14%, transparent);
  color: var(--window-focus-color, #0ea5e9);
  border: 1px solid color-mix(in srgb, var(--window-focus-color, #0ea5e9) 32%, transparent);
}

.sfp-scope-tag.is-global {
  background: rgba(16, 185, 129, 0.14);
  color: #059669;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

:global(html[data-theme="dark"]) .sfp-scope-tag.is-global {
  color: #34d399;
}

.sfp-summary {
  flex: 1;
  min-width: 150px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--text);
}

/* 轮盘实时微缩预览 */
.sfp-wheel-layout {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.sfp-wheel-canvas {
  width: 168px;
  height: 168px;
  flex-shrink: 0;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: linear-gradient(155deg, rgba(59, 130, 246, 0.24), rgba(14, 165, 233, 0.16));
  position: relative;
  overflow: hidden;
  display: grid;
  place-items: center;
}

.sfp-wheel-ring {
  position: relative;
  width: 168px;
  height: 168px;
  background: radial-gradient(circle, rgba(30, 41, 59, 0.62) 0%, rgba(15, 23, 42, 0.36) 64%, transparent 72%);
}

.sfp-wheel-hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 58px;
  height: 58px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--panel, #ffffff);
  border: 2px solid var(--window-focus-color, #0ea5e9);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4px;
  box-sizing: border-box;
  text-align: center;
  pointer-events: none;
  z-index: 2;
}

.sfp-wheel-hub-icon {
  font-size: 13px;
  line-height: 1;
  display: grid;
  place-items: center;
}

.sfp-wheel-hub-icon img {
  width: 14px;
  height: 14px;
  object-fit: contain;
}

.sfp-wheel-hub-title {
  margin-top: 2px;
  font-size: 8.5px;
  font-weight: 700;
  line-height: 1.1;
  color: var(--heading);
  max-width: 50px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sfp-wheel-hub-desc {
  font-size: 7px;
  line-height: 1.1;
  color: var(--muted, var(--dim));
  max-width: 48px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sfp-wheel-sector {
  position: absolute;
  width: 40px;
  height: 40px;
  transform: translate(-50%, -50%);
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--panel, #ffffff);
  box-shadow: 0 3px 8px rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 2px;
  cursor: default;
  transition: transform 0.15s ease, border-color 0.15s ease;
}

.sfp-wheel-sector.active {
  transform: translate(-50%, -50%) scale(1.08);
  border-color: var(--window-focus-color, #0ea5e9);
}

.sfp-wheel-sector-icon {
  font-size: 14px;
  line-height: 1;
  display: grid;
  place-items: center;
}

.sfp-wheel-sector-icon img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}

.sfp-wheel-sector-label {
  font-size: 7px;
  line-height: 1;
  color: var(--heading);
  max-width: 36px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sfp-wheel-info {
  flex: 1;
  min-width: 120px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sfp-info-heading {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--heading);
}

.sfp-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.sfp-item-chip {
  padding: 2px 7px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel, var(--surface));
  color: var(--text);
  font-size: 10px;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.sfp-item-chip.active {
  border-color: var(--window-focus-color, #0ea5e9);
  color: var(--window-focus-color, #0ea5e9);
}

.sfp-empty-tip {
  margin: 0;
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--muted, var(--dim));
}

/* 其余功能缩略结构卡 */
.sfp-stage {
  display: flex;
  flex-direction: column;
}

.sfp-mini-window {
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel, var(--surface));
  overflow: hidden;
}

.sfp-mini-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.sfp-mini-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted, #94a3b8);
}

.sfp-mini-dot.accent {
  background: var(--window-focus-color, #0ea5e9);
}

.sfp-mini-title {
  font-size: 10px;
  font-weight: 600;
  color: var(--heading);
  flex: 1;
}

.sfp-mini-pill {
  font-size: 9px;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--border);
  color: var(--muted, var(--dim));
}

.sfp-line {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text) 16%, transparent);
}
.sfp-line.wide { width: 78%; }
.sfp-line.medium { width: 56%; }
.sfp-line.short { width: 42%; }

.sfp-settings-mock {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  min-height: 70px;
}
.sfp-settings-rail {
  padding: 6px;
  border-right: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.sfp-rail-item {
  font-size: 9px;
  padding: 2px 5px;
  border-radius: 4px;
  color: var(--muted, var(--dim));
}
.sfp-rail-item.active {
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 14%, transparent);
  color: var(--window-focus-color, #0ea5e9);
  font-weight: 600;
}
.sfp-settings-pane {
  padding: 9px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.sfp-line-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.sfp-pill-box {
  height: 16px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.sfp-search-mock {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 9px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel, var(--surface));
}
.sfp-search-box-mock {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 999px;
  border: 1.5px solid var(--window-focus-color, #0ea5e9);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 16%, transparent);
  background: var(--surface);
}
.sfp-search-icon {
  color: var(--window-focus-color, #0ea5e9);
}
.sfp-search-text {
  font-size: 10px;
  color: var(--heading);
}
.sfp-search-caret {
  width: 1.5px;
  height: 11px;
  background: var(--window-focus-color, #0ea5e9);
}
.sfp-search-engine {
  margin-left: auto;
  font-size: 9px;
  color: var(--muted, var(--dim));
}
.sfp-search-hints {
  display: flex;
  gap: 5px;
}
.sfp-hint-pill {
  font-size: 9.5px;
  padding: 2px 7px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
}

.sfp-todo-cols {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.9fr);
  gap: 8px;
  padding: 8px 9px;
}
.sfp-todo-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sfp-todo-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.sfp-check {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  font-size: 8px;
  color: var(--window-focus-color, #0ea5e9);
}
.sfp-todo-cal {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 5px 6px;
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sfp-cal-head {
  font-size: 9px;
  font-weight: 600;
  color: var(--heading);
}
.sfp-cal-dots {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
}
.sfp-cal-dots i {
  height: 8px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 22%, transparent);
}

.sfp-music-top {
  padding: 8px 9px;
}
.sfp-music-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sfp-music-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 9px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}
.sfp-music-cover {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 35%, transparent);
  flex-shrink: 0;
}
.sfp-music-meta {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sfp-music-track {
  display: block;
  height: 3px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}
.sfp-music-track i {
  display: block;
  width: 45%;
  height: 100%;
  background: var(--window-focus-color, #0ea5e9);
}
.sfp-music-play {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--window-focus-color, #0ea5e9);
  color: #ffffff;
  font-size: 9px;
  display: grid;
  place-items: center;
}

.sfp-sticker-grid {
  padding: 7px 9px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.sfp-sticker-cell {
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: grid;
  place-items: center;
  font-size: 12px;
}

.sfp-browser-mock {
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel, var(--surface));
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.9fr);
  min-height: 68px;
}
.sfp-browser-mock.is-tab-focus {
  grid-template-columns: 1fr;
}
.sfp-browser-page {
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sfp-browser-url {
  font-size: 9px;
  color: var(--muted, var(--dim));
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.sfp-browser-sidebar {
  padding: 8px 9px;
  border-left: 2px solid var(--window-focus-color, #0ea5e9);
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 8%, var(--surface));
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sfp-sidebar-badge {
  font-size: 9.5px;
  font-weight: 600;
  color: var(--window-focus-color, #0ea5e9);
}

.sfp-tabstrip {
  display: flex;
  gap: 4px;
  padding: 6px 8px 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.sfp-tab {
  font-size: 9px;
  padding: 3px 8px;
  border-radius: 5px 5px 0 0;
  color: var(--muted, var(--dim));
  border: 1px solid transparent;
  border-bottom: 0;
}
.sfp-tab.active {
  background: var(--panel, #ffffff);
  border-color: var(--window-focus-color, #0ea5e9);
  color: var(--window-focus-color, #0ea5e9);
  font-weight: 600;
}
.sfp-tabstrip-body {
  padding: 8px 9px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
