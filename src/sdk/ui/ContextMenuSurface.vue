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
  padding: var(--tp-surface-menu-pad);
  border-radius: var(--lw-glass-radius, var(--tp-surface-menu-radius));
  border: 1px solid var(--tp-surface-overlay-border);
  background: var(--tp-surface-overlay-bg);
  color: var(--text);
  box-shadow: var(--tp-surface-menu-shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--tp-control-sm);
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

html[data-theme^="astra-"] .lw-context-menu {
  background: var(--astra-popover);
  border-radius: var(--astra-radius-md);
  box-shadow: var(--astra-menu-shadow);
  animation-timing-function: var(--astra-ease-out);
  @media (prefers-reduced-motion: reduce) { animation: none; }
}
</style>
