<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useWindowDraggable } from "../../core/useWindowDraggable";
import { t } from "../../i18n";
import { attachNestedWheelScroll, getGlassSurfaceProps, type GlassSurfaceBindings } from "../../toolkit";
import WindowControls from "./WindowControls.vue";

const props = withDefaults(
  defineProps<{
    open?: boolean;
    windowId: string;
    storageKey?: string;
    title?: string;
    subtitle?: string;
    ariaLabel?: string;
    ariaBusy?: boolean;
    defaultWidth?: number;
    defaultHeight?: number;
    defaultLeft?: number;
    defaultTop?: number;
    minWidth?: number;
    minHeight?: number;
    resizable?: boolean;
    draggable?: boolean;
    teleport?: boolean;
    radius?: number;
    zIndex?: number;
    closeOnEsc?: boolean;
    closeOnOutside?: boolean;
    outsideIgnoreSelector?: string;
    closeDisabled?: boolean;
    closeTitle?: string;
    closeLabel?: string;
    glass?: GlassSurfaceBindings;
    shellClass?: string | Record<string, boolean> | Array<string | Record<string, boolean>>;
    headerClass?: string;
    bodyClass?: string;
    footerClass?: string;
    noBodyPadding?: boolean;
    showHeader?: boolean;
  }>(),
  {
    open: true,
    storageKey: undefined,
    title: "",
    subtitle: "",
    ariaLabel: undefined,
    ariaBusy: false,
    defaultWidth: 560,
    defaultHeight: 480,
    defaultLeft: undefined,
    defaultTop: undefined,
    minWidth: 340,
    minHeight: 240,
    resizable: false,
    draggable: true,
    teleport: true,
    zIndex: 100000,
    closeOnEsc: true,
    closeOnOutside: false,
    outsideIgnoreSelector: "",
    closeDisabled: false,
    closeTitle: undefined,
    closeLabel: undefined,
    glass: undefined,
    shellClass: undefined,
    headerClass: "",
    bodyClass: "",
    footerClass: "",
    noBodyPadding: false,
    showHeader: true,
  }
);

const emit = defineEmits<{
  close: [];
}>();

const fallbackGlass = computed(() =>
  getGlassSurfaceProps({ role: "modal", active: true, radius: props.radius })
);
const effectiveGlass = computed(() => props.glass || fallbackGlass.value);

const {
  panelRef,
  headerRef,
  initialStyle,
  isDragging,
  isResizing,
  stopInteractions,
  bringToFront,
  onHeaderPointerDown,
  onHeaderClickCapture,
  onResizePointerDown,
  restoreSavedPosition,
} = useWindowDraggable({
  windowId: props.windowId,
  storageKey: props.storageKey,
  managed: false,
  resizable: props.resizable,
  defaultWidth: props.defaultWidth,
  defaultHeight: props.defaultHeight,
  defaultLeft: props.defaultLeft,
  defaultTop: props.defaultTop,
  minWidth: props.minWidth,
  minHeight: props.minHeight,
  active: () => props.open && props.draggable,
  onFocus: () => panelRef.value?.focus({ preventScroll: true }),
});

const bodyRef = ref<HTMLElement | null>(null);
let detachWheel: (() => void) | null = null;
let openVersion = 0;
watch(
  () => props.open,
  async (isOpen) => {
    const version = ++openVersion;
    detachWheel?.();
    detachWheel = null;
    if (!isOpen) return;
    await nextTick();
    if (!props.open || version !== openVersion) return;
    if (bodyRef.value && typeof attachNestedWheelScroll === "function") {
      detachWheel = attachNestedWheelScroll(bodyRef.value);
    }
    if (props.draggable) {
      restoreSavedPosition();
      bringToFront();
    }
    panelRef.value?.focus({ preventScroll: true });
  },
  { immediate: true }
);

function requestClose() {
  if (props.closeDisabled) return;
  emit("close");
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (!props.open || !props.closeOnEsc || props.closeDisabled) return;
  if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
  if (event.defaultPrevented) return;
  event.preventDefault();
  event.stopPropagation();
  requestClose();
}

function handleDocumentPointerDown(event: PointerEvent) {
  if (!props.open || !props.closeOnOutside || props.closeDisabled) return;
  const panel = panelRef.value;
  if (!panel) return;
  if (event.composedPath().includes(panel)) return;
  const target = event.target as HTMLElement | null;
  if (
    target?.closest(
      ".lw-select-dropdown, .custom-select-dropdown, .lw-context-menu, .tdp-popover, .todoist-date-picker-popover"
    )
  ) {
    return;
  }
  if (props.outsideIgnoreSelector && target?.closest(props.outsideIgnoreSelector)) {
    return;
  }
  requestClose();
}

onMounted(() => {
  window.addEventListener("keydown", handleDocumentKeydown);
  document.addEventListener("pointerdown", handleDocumentPointerDown, true);
});

onBeforeUnmount(() => {
  detachWheel?.();
  detachWheel = null;
  window.removeEventListener("keydown", handleDocumentKeydown);
  document.removeEventListener("pointerdown", handleDocumentPointerDown, true);
});

function focus() {
  panelRef.value?.focus({ preventScroll: true });
}

defineExpose({
  panelRef,
  headerRef,
  isDragging,
  isResizing,
  stopInteractions,
  bringToFront,
  onHeaderPointerDown,
  onHeaderClickCapture,
  restoreSavedPosition,
  focus,
});
</script>

<template>
  <Teleport to="body" :disabled="!teleport">
    <aside
      v-if="open"
      ref="panelRef"
      class="lw-modal-shell"
      :class="[effectiveGlass.class, shellClass, { 'is-dragging': isDragging }]"
      :style="[effectiveGlass.style, draggable ? initialStyle : {}, { zIndex }]"
      role="dialog"
      aria-modal="false"
      :aria-label="ariaLabel || title || undefined"
      :aria-busy="ariaBusy || undefined"
      tabindex="-1"
    >
      <header
        v-if="showHeader"
        ref="headerRef"
        class="lw-modal-header"
        :class="[headerClass, { 'is-draggable': draggable }]"
        @pointerdown="draggable && onHeaderPointerDown($event)"
        @click.capture="draggable && onHeaderClickCapture($event)"
      >
        <div class="lw-modal-header-left">
          <slot name="header-left">
            <div v-if="title || subtitle" class="lw-modal-title-group">
              <strong v-if="title" class="lw-modal-title">{{ title }}</strong>
              <small v-if="subtitle" class="lw-modal-subtitle">{{ subtitle }}</small>
            </div>
          </slot>
        </div>

        <div v-if="$slots['header-center']" class="lw-modal-header-center" @pointerdown.stop>
          <slot name="header-center" />
        </div>

        <div class="lw-modal-header-actions" @pointerdown.stop>
          <slot name="header-actions" />
          <WindowControls
            :show-close="true"
            :disabled="closeDisabled"
            :close-title="closeTitle ?? t('common.closeEsc')"
            :close-label="closeLabel ?? t('common.close')"
            @close="requestClose"
          />
        </div>
      </header>

      <div
        ref="bodyRef"
        class="lw-modal-body"
        :class="[bodyClass, { 'no-padding': noBodyPadding }]"
      >
        <slot :is-dragging="isDragging" :is-resizing="isResizing" />
      </div>

      <footer v-if="$slots.footer" class="lw-modal-footer" :class="footerClass">
        <slot name="footer" />
      </footer>

      <template v-if="resizable">
        <i class="lw-modal-resize n" aria-hidden="true" @pointerdown="onResizePointerDown($event, 'n')"></i>
        <i class="lw-modal-resize e" aria-hidden="true" @pointerdown="onResizePointerDown($event, 'e')"></i>
        <i class="lw-modal-resize s" aria-hidden="true" @pointerdown="onResizePointerDown($event, 's')"></i>
        <i class="lw-modal-resize w" aria-hidden="true" @pointerdown="onResizePointerDown($event, 'w')"></i>
      </template>
    </aside>
  </Teleport>
</template>

<style scoped>
.lw-modal-shell {
  position: fixed;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--lw-glass-radius, var(--tp-surface-modal-radius));
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-overlay-bg);
  color: var(--text);
  box-shadow: var(--tp-surface-modal-shadow);
  outline: none;
  box-sizing: border-box;
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 16px);
}

.lw-modal-shell:focus-visible,
.lw-modal-shell.is-dragging {
  border-color: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 55%, var(--tp-surface-overlay-border));
  box-shadow:
    var(--tp-surface-modal-shadow),
    0 0 0 1px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 40%, transparent);
}

.lw-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: var(--tp-surface-header-pad-y) var(--tp-surface-header-pad-x);
  border-bottom: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-header-bg);
  flex: none;
  user-select: none;
}

.lw-modal-header.is-draggable {
  cursor: grab;
}

.lw-modal-header.is-draggable:active {
  cursor: grabbing;
}

.lw-modal-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.lw-modal-header-center {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  flex-shrink: 1;
}

.lw-modal-header-actions {
  display: flex;
  align-items: center;
  gap: var(--tp-control-gap-md);
  flex: none;
}

.lw-modal-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.lw-modal-title {
  font-size: var(--tp-text-section);
  font-weight: 700;
  color: var(--heading);
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lw-modal-subtitle {
  font-size: var(--tp-text-muted);
  color: var(--muted);
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lw-modal-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--tp-surface-modal-pad);
  display: flex;
  flex-direction: column;
}

.lw-modal-body.no-padding {
  padding: 0;
  overflow: hidden;
}

.lw-modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--tp-control-gap-md);
  padding: 10px var(--tp-surface-header-pad-x);
  border-top: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-header-bg);
  flex: none;
}

.lw-modal-resize {
  position: absolute;
  z-index: 5;
}
.lw-modal-resize.n { top: 0; left: 10px; right: 10px; height: 5px; cursor: ns-resize; }
.lw-modal-resize.s { bottom: 0; left: 10px; right: 10px; height: 5px; cursor: ns-resize; }
.lw-modal-resize.e { top: 10px; right: 0; bottom: 10px; width: 5px; cursor: ew-resize; }
.lw-modal-resize.w { top: 10px; left: 0; bottom: 10px; width: 5px; cursor: ew-resize; }
</style>
