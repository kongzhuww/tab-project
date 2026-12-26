<script setup lang="ts">
import { computed } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
import { useContextMenu } from "../sdk/interactions";
import { dockLifecycleController } from "./dock-lifecycle.store";
import { dockState } from "./store";
import { notificationController } from "../notifications/store";
import { pluginMarketController } from "../modules/market-store";
import { webPluginController } from "../modules/web-plugin-store";
import { t } from "../i18n";

export interface ContextTarget {
  type: "tool" | "card" | "home";
  id: string;
  title: string;
  icon?: string;
  emoji?: string;
  url?: string;
  x: number;
  y: number;
}

const props = defineProps<{
  target: ContextTarget | null;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "action", action: string, target: ContextTarget): void;
}>();

const menuGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 10 });

const isRunning = computed(() => {
  if (!props.target || props.target.type !== "tool") return false;
  return dockLifecycleController.isRunning(props.target.id);
});

const isVisible = computed(() => {
  if (!props.target || props.target.type !== "tool") return false;
  return dockLifecycleController.isVisible(props.target.id);
});

const { menuRef, style: menuStyle } = useContextMenu({
  visible: () => Boolean(props.target),
  anchor: () => props.target || { x: 0, y: 0 },
  placement: dockState.position === "top" ? "below" : "above",
  align: "center", gap: 12,
  dismiss: () => emit("close")
});

function handleOpen() {
  if (!props.target) return;
  dockLifecycleController.openApp(props.target.id);
  emit("close");
}

function handleHide() {
  if (!props.target) return;
  dockLifecycleController.hideApp(props.target.id);
  emit("close");
}

async function handleReload() {
  if (!props.target) return;
  await dockLifecycleController.reloadApp(props.target.id);
  emit("close");
}

async function handleQuit() {
  if (!props.target) return;
  const target = props.target;
  const result = await dockLifecycleController.quitApp(target.id);
  if (result?.ok === false) { emit("close"); return; }
  notificationController.show({
    appName: target.title,
    title: t("dock.quitDone"),
    subtitle: t("dock.quitSubtitle"),
    icon: target.icon || "assets/icon-48.png",
    duration: 2800
  });
  emit("close");
}

async function handleRemoveFromDock() {
  if (!props.target) return;
  const target = props.target;
  if (target.id.startsWith("web-plugin-")) {
    webPluginController.toggleEnabled(target.id.slice("web-plugin-".length));
    emit("close");
    return;
  }
  const saving = pluginMarketController.uninstall(target.id);
  emit("close");
  if (!await saving) {
    notificationController.show({
      appName: target.title,
      title: "入口停用未确认",
      subtitle: pluginMarketController.state.errorMessage || "请打开模块管理核对当前启用状态",
      icon: target.icon || "assets/icon-48.png",
      duration: 4000
    });
  }
}

function handleExternalOpen() {
  if (!props.target) return;
  const urls: Record<string, string> = {
    "daily-bilibili": "https://www.bilibili.com",
    "card-github": "https://github.com"
  };
  const url = urls[props.target.id] || "https://www.bilibili.com";
  window.open(url, "_blank");
  emit("close");
}

</script>

<template>
  <Teleport to="body">
    <div
      v-if="target"
      ref="menuRef"
      role="group"
      :aria-label="`${target.title}操作`"
      class="dock-context-menu"
      :class="menuGlass.class"
      :style="[menuGlass.style, menuStyle]"
      @click.stop
      @contextmenu.prevent
    >
      <!-- 菜单顶部 Header -->
      <div class="dock-menu-head">
        <div class="dock-menu-title">
          <img v-if="target.icon" class="dock-menu-icon" :src="target.icon" :alt="target.title" />
          <span v-else-if="target.emoji" class="dock-menu-emoji">{{ target.emoji }}</span>
          <strong>{{ target.title }}</strong>
        </div>
        <span v-if="target.type === 'tool'" class="dock-status-tag" :class="{ 'is-running': isRunning }">
          <span class="dock-status-dot"></span>
          {{ isRunning ? t("dock.menu.running") : t("dock.menu.notStarted") }}
        </span>
      </div>

      <div class="dock-menu-divider"></div>

      <!-- 工具类专属菜单 -->
      <template v-if="target.type === 'tool'">
        <button
          v-if="!isVisible"
          type="button"
          class="dock-menu-item"
          @click="handleOpen"
        >
          <span class="dock-menu-symbol"><AppIcon name="external-link" :size="14" /></span>
          <span>{{ t("dock.menu.openWindow") }}</span>
        </button>

        <button
          v-else
          type="button"
          class="dock-menu-item"
          @click="handleHide"
        >
          <span class="dock-menu-symbol"><AppIcon name="minus" :size="14" /></span>
          <span>{{ t("dock.menu.hideWindow") }}</span>
        </button>

        <button
          type="button"
          class="dock-menu-item"
          @click="handleReload"
        >
          <span class="dock-menu-symbol"><AppIcon name="refresh" :size="14" /></span>
          <div class="dock-menu-text">
            <span>{{ t("dock.menu.reloadApp") }}</span>
            <small>{{ t("dock.menu.reloadSub") }}</small>
          </div>
        </button>

        <div class="dock-menu-divider"></div>

        <button
          type="button"
          class="dock-menu-item"
          @click="handleRemoveFromDock"
        >
          <span class="dock-menu-symbol"><AppIcon name="pin" :size="14" /></span>
          <div class="dock-menu-text">
            <span>{{ t("dock.menu.removeFromDock") }}</span>
            <small>{{ t("dock.menu.removeSub") }}</small>
          </div>
        </button>

        <button
          type="button"
          class="dock-menu-item item-danger"
          @click="handleQuit"
        >
          <span class="dock-menu-symbol"><AppIcon name="close" :size="14" /></span>
          <div class="dock-menu-text">
            <span>{{ t("dock.menu.quitApp") }}</span>
            <small>{{ t("dock.menu.quitSub") }}</small>
          </div>
        </button>
      </template>

      <!-- 卡片类快捷菜单 -->
      <template v-else-if="target.type === 'card'">
        <button
          type="button"
          class="dock-menu-item"
          @click="handleExternalOpen"
        >
          <span class="dock-menu-symbol"><AppIcon name="external-link" :size="14" /></span>
          <span>{{ t("dock.menu.openOfficial") }}</span>
        </button>
      </template>

      <template v-else>
        <button
          type="button"
          class="dock-menu-item"
          @click="emit('close')"
        >
          <span class="dock-menu-symbol"><AppIcon name="home" :size="14" /></span>
          <span>返回常用主页</span>
        </button>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.dock-context-menu {
  position: fixed;
  z-index: 999999;
  min-width: 180px;
  padding: 6px;
  animation: dockMenuPop 0.16s cubic-bezier(0.16, 1, 0.3, 1);
  color: var(--text);
  font-size: 13px;
  user-select: none;
}

@keyframes dockMenuPop {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.dock-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px 6px 6px;
}
.dock-menu-title {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dock-menu-icon {
  width: 16px;
  height: 16px;
  object-fit: contain;
}
.dock-menu-emoji {
  font-size: 14px;
}
.dock-menu-title strong {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
}

.dock-status-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--muted, var(--dim));
  background: var(--surface-hover);
  padding: 2px 6px;
  border-radius: 4px;
}
.dock-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
}
.dock-status-tag.is-running {
  color: var(--tp-status-success-fg);
  background: rgba(16, 185, 129, 0.12);
}
.dock-status-tag.is-running .dock-status-dot {
  background: var(--brand-success);
  box-shadow: 0 0 6px var(--brand-success);
}

.dock-menu-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.dock-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border: none;
  background: transparent;
  color: var(--text);
  border-radius: 6px;
  cursor: pointer;
  text-align: left;
  transition: background-color .12s, color .12s;
  font-size: 13px;
}
.dock-menu-item:hover:not(:disabled) {
  background: var(--surface-hover);
}
.dock-menu-item:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.dock-menu-symbol {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--muted, var(--dim));
  flex-shrink: 0;
}
.dock-menu-text {
  display: flex;
  flex-direction: column;
}
.dock-menu-text small {
  font-size: 10px;
  color: var(--muted, var(--dim));
  margin-top: -1px;
}

.dock-menu-item.item-danger:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.12);
  color: var(--tp-surface-danger);
}
.dock-menu-item.item-danger:hover:not(:disabled) .dock-menu-symbol,
.dock-menu-item.item-danger:hover:not(:disabled) small {
  color: var(--tp-surface-danger);
}

html[data-theme^="astra-"] .dock-context-menu {
  animation-timing-function: var(--astra-ease-out);
  .dock-menu-item { border-radius: var(--astra-radius-sm); }
  .dock-menu-item:not(.item-danger, :disabled):is(:hover, :focus-visible) {
    background: var(--astra-menu-active);
    color: var(--astra-menu-active-text);
    .dock-menu-symbol, small { color: inherit; }
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    .dock-menu-item { transition: none; }
  }
}
</style>
