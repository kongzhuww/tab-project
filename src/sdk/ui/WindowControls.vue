<script setup lang="ts">
import { computed } from "vue";
import AppIcon from "../../components/AppIcon.vue";
import { t } from "../../i18n";

const props = withDefaults(
  defineProps<{
    showMinimize?: boolean;
    showMaximize?: boolean;
    showClose?: boolean;
    isMaximized?: boolean;
    disabled?: boolean;
    size?: "sm" | "md";
    minimizeId?: string;
    maximizeId?: string;
    closeId?: string;
    minimizeTitle?: string;
    maximizeTitle?: string;
    closeTitle?: string;
  }>(),
  {
    showMinimize: false,
    showMaximize: false,
    showClose: true,
    isMaximized: false,
    disabled: false,
    size: "md",
    minimizeId: undefined,
    maximizeId: undefined,
    closeId: undefined,
    minimizeTitle: "",
    maximizeTitle: "",
    closeTitle: ""
  }
);

const emit = defineEmits<{
  minimize: [];
  maximize: [];
  close: [];
}>();

const resolvedMinimizeTitle = computed(() => props.minimizeTitle || t("window.minimize"));
const resolvedMaximizeTitle = computed(
  () => props.maximizeTitle || (props.isMaximized ? t("window.restore") : t("window.maximize"))
);
const resolvedCloseTitle = computed(() => props.closeTitle || t("window.closeWindow"));
const iconSize = computed(() => (props.size === "sm" ? 13 : 14));
const maxIconSize = computed(() => (props.size === "sm" ? 12 : 13));
</script>

<template>
  <div class="lw-window-controls" :class="[`is-${size}`]">
    <button
      v-if="showMinimize"
      :id="minimizeId"
      type="button"
      class="lw-win-btn lw-win-minimize no-drag"
      :disabled="disabled"
      :title="resolvedMinimizeTitle"
      :aria-label="resolvedMinimizeTitle"
      @pointerdown.stop
      @click.stop="emit('minimize')"
    >
      <AppIcon name="minus" :size="iconSize" />
    </button>
    <button
      v-if="showMaximize"
      :id="maximizeId"
      type="button"
      class="lw-win-btn lw-win-maximize no-drag"
      :disabled="disabled"
      :title="resolvedMaximizeTitle"
      :aria-label="resolvedMaximizeTitle"
      @pointerdown.stop
      @click.stop="emit('maximize')"
    >
      <AppIcon :name="isMaximized ? 'restore' : 'maximize'" :size="maxIconSize" />
    </button>
    <button
      v-if="showClose"
      :id="closeId"
      type="button"
      class="lw-win-btn lw-win-close no-drag"
      :disabled="disabled"
      :title="resolvedCloseTitle"
      :aria-label="resolvedCloseTitle"
      @pointerdown.stop
      @click.stop="emit('close')"
    >
      <AppIcon name="close" :size="iconSize" />
    </button>
  </div>
</template>

<style scoped>
.lw-window-controls {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.lw-window-controls .lw-win-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  margin: 0;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted, #64748b);
  cursor: pointer;
  line-height: 1;
  touch-action: auto;
  flex-shrink: 0;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    border-color 0.15s ease,
    transform 0.12s ease;
}

.lw-window-controls.is-sm .lw-win-btn {
  width: 24px;
  height: 24px;
  border-radius: 6px;
}

.lw-window-controls .lw-win-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--heading, #0f172a) 8%, transparent);
  color: var(--heading, #0f172a);
}

.lw-window-controls .lw-win-btn.lw-win-close:hover:not(:disabled) {
  background: #ef4444;
  border-color: #ef4444;
  color: #ffffff;
}

.lw-window-controls .lw-win-btn:active:not(:disabled) {
  transform: scale(0.93);
}

.lw-window-controls .lw-win-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.lw-window-controls .lw-win-btn:focus-visible {
  outline: 2px solid color-mix(in srgb, #0284c7 65%, transparent);
  outline-offset: 1px;
}
</style>
