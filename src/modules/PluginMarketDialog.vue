<script setup lang="ts">
import { ref, watch, nextTick } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
import { useWindowDraggable } from "../core/useWindowDraggable";
import { pluginMarketController } from "./market-store";
import PluginMarketPanel from "./PluginMarketPanel.vue";
import { t } from "../i18n";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 14 });
const state = pluginMarketController.state;
const topbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-height")) || 48;
const width = Math.min(920, Math.max(1, window.innerWidth - 40));
const { panelRef: windowRef, headerRef, initialStyle, onHeaderPointerDown, onHeaderClickCapture, restoreSavedPosition } = useWindowDraggable({
  windowId: "market",
  managed: false,
  defaultWidth: width,
  defaultHeight: Math.min(680, Math.max(260, window.innerHeight - topbarHeight - 110)),
  defaultLeft: window.innerWidth - width - 20,
  defaultTop: topbarHeight + 12,
  active: () => state.isOpen,
  onFocus: () => windowRef.value?.focus({ preventScroll: true })
});
let openVersion = 0;
watch(() => state.isOpen, async open => {
  const version = ++openVersion;
  if (!open) return;
  await nextTick();
  if (!state.isOpen || version !== openVersion) return;
  restoreSavedPosition();
  windowRef.value?.focus({ preventScroll: true });
}, { immediate: true });

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && state.isOpen) {
    e.preventDefault();
    e.stopPropagation();
    pluginMarketController.close();
  }
}
</script>

<template>
  <div
    v-if="state.isOpen"
    ref="windowRef"
    class="plugin-market-window"
    :class="modalGlass.class"
    :style="[modalGlass.style, initialStyle]"
    :aria-busy="state.isSaving"
    role="dialog"
    aria-modal="false"
    :aria-label="t('market.dialogLabel')"
    tabindex="-1"
    @keydown="handleKeydown"
  >
    <header ref="headerRef" class="pm-header" @pointerdown="onHeaderPointerDown" @click.capture="onHeaderClickCapture">
      <div class="pm-header-left">
        <div class="pm-kind-tabs">
          <button
            type="button"
            class="pm-kind-tab"
            :class="{ active: state.kindFilter === 'plugin' }"
            @click="pluginMarketController.setKindFilter('plugin')"
          >
            {{ t('market.tab.plugins') }}
          </button>
          <button
            type="button"
            class="pm-kind-tab"
            :class="{ active: state.kindFilter === 'module' }"
            @click="pluginMarketController.setKindFilter('module')"
          >
            {{ t('market.tab.modules') }}
          </button>
        </div>
      </div>
      <button
        type="button"
        class="pm-close-btn"
        title="关闭 (Esc)"
        aria-label="关闭"
        @click="pluginMarketController.close()"
      >
        <AppIcon name="close" :size="15" />
      </button>
    </header>

    <PluginMarketPanel />
  </div>
</template>
