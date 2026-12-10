<script setup lang="ts">
import { computed, useAttrs, type CSSProperties } from "vue";
import { useContextMenu } from "../../core/useContextMenu";
import { getGlassSurfaceProps } from "../../toolkit";

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    anchor?: { x: number; y: number } | null;
    placement?: "above" | "below";
    align?: "start" | "center";
    gap?: number;
    teleport?: boolean;
    radius?: number;
    minWidth?: number | string;
    zIndex?: number;
    role?: string;
    ariaLabel?: string;
    overflowVisible?: boolean;
  }>(),
  {
    visible: true,
    anchor: null,
    placement: "below",
    align: "start",
    gap: 0,
    teleport: false,
    radius: 11,
    minWidth: 168,
    zIndex: 100020,
    role: "menu",
    ariaLabel: undefined,
    overflowVisible: false,
  }
);

const emit = defineEmits<{
  close: [];
}>();

const attrs = useAttrs();
const passthroughAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const menuGlass = computed(() =>
  getGlassSurfaceProps({ role: "menu", active: true, radius: props.radius })
);

const { menuRef, style: managedStyle } = useContextMenu({
  visible: () => Boolean(props.visible && props.anchor),
  anchor: () => props.anchor || { x: 0, y: 0 },
  get placement() {
    return props.placement;
  },
  get align() {
    return props.align;
  },
  get gap() {
    return props.gap;
  },
  dismiss: () => emit("close"),
});

const menuLeft = computed(() => Number.parseFloat(String(managedStyle.value.left || 0)));
const menuTop = computed(() => Number.parseFloat(String(managedStyle.value.top || 0)));

const resolvedStyle = computed<CSSProperties[]>(() => {
  const styles: CSSProperties[] = [
    menuGlass.value.style,
    {
      minWidth: typeof props.minWidth === "number" ? `${props.minWidth}px` : props.minWidth,
      zIndex: props.zIndex,
    },
  ];
  if (props.anchor) {
    styles.push(managedStyle.value);
  }
  if (props.overflowVisible) {
    styles.push({ overflowX: "visible", overflowY: "visible" });
  }
  if (attrs.style) {
    styles.push(attrs.style as CSSProperties);
  }
  return styles;
});

defineExpose({
  el: menuRef,
  menuLeft,
  menuTop,
});
</script>

<template>
  <Teleport to="body" :disabled="!teleport">
    <div
      v-if="visible"
      ref="menuRef"
      :role="role"
      :aria-label="ariaLabel"
      class="lw-context-menu"
      :class="[menuGlass.class, attrs.class]"
      :style="resolvedStyle"
      v-bind="passthroughAttrs"
      @contextmenu.prevent.stop
    >
      <slot :menu-left="menuLeft" :menu-top="menuTop" />
    </div>
  </Teleport>
</template>

<style scoped>
.lw-context-menu {
  position: fixed;
  padding: 5px;
  border-radius: 11px;
  border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
  background: var(--panel, #ffffff);
  color: var(--text, #1e293b);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12.5px;
  user-select: none;
  box-sizing: border-box;
  animation: lwContextMenuPop 0.14s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes lwContextMenuPop {
  from {
    opacity: 0;
    transform: translateY(4px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.lw-context-menu :deep(.lw-ctx-header) {
  padding: 5px 10px 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted, #64748b);
  border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.08));
  margin-bottom: 2px;
}

.lw-context-menu :deep(.lw-ctx-item) {
  width: 100%;
  box-sizing: border-box;
  border: none;
  border-radius: 7px;
  padding: 7px 10px;
  background: transparent;
  color: var(--text, #1e293b);
  font-family: inherit;
  font-size: 12.5px;
  line-height: 1.3;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.lw-context-menu :deep(.lw-ctx-item:hover:not(:disabled)) {
  background: var(--surface-hover, rgba(2, 132, 199, 0.1));
  color: var(--heading, #0f172a);
}

.lw-context-menu :deep(.lw-ctx-item:disabled) {
  opacity: 0.45;
  cursor: not-allowed;
}

.lw-context-menu :deep(.lw-ctx-item.danger) {
  color: #ef4444;
}

.lw-context-menu :deep(.lw-ctx-item.danger:hover:not(:disabled)) {
  background: rgba(239, 68, 68, 0.11);
  color: #dc2626;
}

.lw-context-menu :deep(.lw-ctx-sep) {
  height: 1px;
  margin: 4px 4px;
  background: var(--border, rgba(15, 23, 42, 0.1));
}
</style>
