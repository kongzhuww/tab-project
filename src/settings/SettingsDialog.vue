<template>
  <dialog
    id="settings-dialog"
    ref="dialogRef"
    class="settings-dialog"
    :class="modalGlass.class"
    :style="modalGlass.style"
    :open="state.isOpen || undefined"
  >
    <div class="settings-dialog-shell">
      <div class="settings-dialog-body">
        <SettingsView v-if="state.isOpen || wasOpened" :active="state.isOpen" />
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { settingsController } from "./store";
import { LogicWeaverDomFreezer, windowManagerController } from "../core/window-manager.store";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { t } from "../i18n";

const SettingsView = defineResilientAsyncComponent(() => import("./SettingsView.vue"), {
  loadingText: "正在加载设置…",
  errorTitle: "设置面板加载失败（扩展可能刚刚更新）",
  delay: 0,
  onClose: () => settingsController.close()
});

// 全局设置弹窗响应式状态
const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 18 });
const state = settingsController.state;
const dialogRef = ref<HTMLDialogElement | null>(null);
const wasOpened = ref(false);

function ensureDialogThawed(): void {
  const dialogEl = dialogRef.value;
  if (dialogEl) {
    dialogEl.hidden = false;
    dialogEl.removeAttribute("hidden");
    dialogEl.classList.remove("workspace-frozen");
    dialogEl.removeAttribute("data-frozen");
    dialogEl.inert = false;
    if (dialogEl.style.display === "none") dialogEl.style.display = "";
  }
  LogicWeaverDomFreezer.thaw("settings");
}

watch(
  () => state.isOpen,
  async (open) => {
    if (open) {
      wasOpened.value = true;
      ensureDialogThawed();
      await nextTick();
      ensureDialogThawed();
      if (dialogRef.value) {
        windowManagerController.activate("settings");
      }
      return;
    }
    dialogRef.value?.classList.remove("workspace-focused");
    if (windowManagerController.getSnapshot().activeId === "settings") {
      windowManagerController.releaseFocus("settings");
    }
  },
  { immediate: true }
);

onMounted(() => {
  settingsController.setMounted(true);
  const dialogEl = dialogRef.value;

  // 注册到 WindowManager
  windowManagerController.register({
    id: "settings",
    title: t("common.settings"),
    icon: "settings",
    element: dialogEl,
    getElement: () => dialogRef.value,
    onActivate: () => {
      if (!state.isOpen) settingsController.open();
      ensureDialogThawed();
    },
    onMinimize: () => {
      if (state.isOpen) settingsController.minimize();
    },
    onClose: () => {
      if (state.isOpen) settingsController.close();
      return true;
    }
  });
  if (state.isOpen) {
    ensureDialogThawed();
    windowManagerController.activate("settings");
  }
});

onBeforeUnmount(() => {
  windowManagerController.unregister("settings");
  settingsController.setMounted(false);
});
</script>

<style scoped>
.settings-dialog-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.settings-dialog-body {
  flex: 1;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
