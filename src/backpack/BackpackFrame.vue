<script setup lang="ts">
import AppWindowFrame from "../core/AppWindowFrame.vue";
import { windowManagerController } from "../core/window-manager.store";
import { backpackModuleState } from "./module-state";

function handleClose() {
  void windowManagerController.close("backpack");
}

function handleMinimize() {
  windowManagerController.minimize("backpack");
}
</script>

<template>
  <AppWindowFrame
    id="backpack-workspace-dialog"
    window-id="backpack"
    title="资料库"
    icon="assets/nav-folder.svg"
    :visible="backpackModuleState.visible"
    :default-width="1080"
    :default-height="680"
    :min-width="720"
    :min-height="460"
    :show-maximize="false"
    custom-class="lw-backpack-window"
    @close="handleClose"
    @minimize="handleMinimize"
  >
    <template #title>
      <slot name="tabs" />
    </template>
    <slot />
  </AppWindowFrame>
</template>

<style scoped>
/* 还原 Windows 11 资源管理器顶部多标签标题栏 */
:deep(.lw-window-header) {
  height: 42px;
  padding: 7px 10px 0 12px;
  gap: 8px;
  background: color-mix(in srgb, var(--surface, #f1f5f9) 88%, var(--border, #e2e8f0));
  border-bottom: 1px solid color-mix(in srgb, var(--border, #e2e8f0) 65%, transparent);
  align-items: flex-end;
}

:deep(.lw-window-header-left) {
  flex: 1;
  min-width: 0;
  height: 100%;
  align-items: flex-end;
  gap: 0;
}

:deep(.lw-window-header-center) {
  display: none;
}

:deep(.lw-window-header-right) {
  align-self: center;
  padding-bottom: 4px;
}

:deep(.lw-window-body) {
  overflow: hidden;
  background: var(--panel, #ffffff);
}
</style>
