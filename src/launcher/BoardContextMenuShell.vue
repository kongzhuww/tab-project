<script setup lang="ts">
import { computed } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import LauncherMenuTitle from "./LauncherMenuTitle.vue";
import { useContextMenu } from "../sdk/interactions";

const props = withDefaults(
  defineProps<{
    anchor: { x: number; y: number };
    locked?: boolean;
    editing?: boolean;
    flyoutOpen?: boolean;
    error?: string;
    showTitleEditor?: boolean;
    title?: string;
    fallbackTitle?: string;
    titleEditing?: boolean;
    titleDraft?: string;
    titleBusy?: boolean;
    titleRevision?: number;
    titleFailed?: boolean;
    titleMessage?: string;
    titleMaxlength?: number;
  }>(),
  {
    locked: false,
    editing: false,
    flyoutOpen: false,
    error: "",
    showTitleEditor: false,
    title: "",
    fallbackTitle: "",
    titleEditing: false,
    titleDraft: "",
    titleBusy: false,
    titleRevision: 0,
    titleFailed: false,
    titleMessage: "",
    titleMaxlength: 100,
  }
);

const emit = defineEmits<{
  close: [];
  "start-title": [];
  "commit-title": [];
  "cancel-title": [];
  "update:titleDraft": [value: string];
}>();

const canDismiss = computed(() => !props.locked && !props.editing);
defineExpose({ canDismiss });

function dismiss() {
  if (!canDismiss.value) return;
  emit("close");
}

const { menuRef, style } = useContextMenu({
  visible: () => true,
  anchor: () => props.anchor,
  dismiss,
});

const menuGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 12 });
const menuStyle = computed(() => ({
  ...menuGlass.style,
  ...style.value,
  overflowX: props.flyoutOpen ? ("visible" as const) : ("hidden" as const),
  overflowY: props.flyoutOpen ? ("visible" as const) : ("auto" as const),
}));

const menuLeft = computed(() => Number.parseFloat(String(style.value.left || 0)));
const menuTop = computed(() => Number.parseFloat(String(style.value.top || 0)));
</script>

<template>
  <Teleport to="body">
    <div
      ref="menuRef"
      class="folder-menu bookmark-board-menu"
      :class="menuGlass.class"
      role="menu"
      :style="menuStyle"
      @pointerdown.stop
      @contextmenu.prevent.stop
      @click.capture="locked && ($event.preventDefault(), $event.stopPropagation())"
    >
      <LauncherMenuTitle
        v-if="showTitleEditor"
        :title="title"
        :editing="titleEditing"
        :draft="titleDraft"
        :busy="titleBusy"
        :revision="titleRevision"
        :failed="titleFailed"
        :message="titleMessage"
        :maxlength="titleMaxlength"
        @update:draft="emit('update:titleDraft', $event)"
        @start="emit('start-title')"
        @commit="emit('commit-title')"
        @cancel="emit('cancel-title')"
      >
        <slot name="title-extra" />
      </LauncherMenuTitle>
      <p v-else-if="fallbackTitle" :title="fallbackTitle">{{ fallbackTitle }}</p>

      <span v-if="error" class="board-menu-error" role="status">{{ error }}</span>

      <slot :menu-left="menuLeft" :menu-top="menuTop" />
    </div>
  </Teleport>
</template>

<style scoped>
.board-menu-error {
  display: block;
  margin: 4px;
  font-size: 11px;
  color: var(--muted);
}
</style>
