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
import { ref, watch, onMounted, onBeforeUnmount } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { settingsController } from "./store";
import { windowManagerController } from "../core/window-manager.store";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { t } from "../i18n";

const SettingsView = defineResilientAsyncComponent(() => import("./SettingsView.vue"), {
  loadingText: "正在加载设置…",
  errorTitle: "设置面板加载失败（扩展可能刚刚更新）",
  onClose: () => settingsController.close()
});

// 全局设置弹窗响应式状态
const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 18 });
const state = settingsController.state;
const dialogRef = ref<HTMLDialogElement | null>(null);
const wasOpened = ref(false);

watch(() => state.isOpen, (open) => {
  if (open) wasOpened.value = true;
}, { immediate: true });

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
      settingsController.open();
    },
    onMinimize: () => {
      settingsController.minimize();
    },
    onClose: () => {
      settingsController.close();
      return true;
    }
  });
  // A deep link can arrive before the lazy dialog has registered its DOM window.
  if (state.isOpen) windowManagerController.activate("settings");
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
