<script setup lang="ts">
import { computed, defineAsyncComponent, defineComponent, h, onBeforeUnmount, watch } from "vue";
import "./builtins";
import { getDockModule } from "./registry";
import { appMountedState, runningAppsState, dockLifecycleController } from "../dock/dock-lifecycle.store";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { syncFullscreenPresentation } from "../core/fullscreen-presentation";
import { pageLifecycle } from "../core/page-lifecycle";
const props = defineProps<{ id: string }>();
// Each keyed host occupies the exact original card slot and adds no layout wrapper.
const module = getDockModule(props.id);
if (!module || module.presentation !== "card") throw new Error("Unknown registered workspace card");
const definition = module;
// The workspace host itself is created only after the existing idle-ready gate.
// Keep legacy eager cards mounted without opening them or loading their services here.
if (definition.mountPolicy === "workspace-ready") dockLifecycleController.markRunning(definition.id);
watch(definition.lifecycle.isVisible, visible => {
  if (visible) dockLifecycleController.markRunning(definition.id);
}, { immediate: true, flush: "sync" });
const mounted = computed(() => Boolean(appMountedState[definition.id]));

function handleBackHome() {
  try {
    definition.lifecycle.hide();
  } catch {}
  if (fullscreenCardState.activeId === definition.id || fullscreenCardState.activeId === (definition as any).rootId) {
    fullscreenCardState.activeId = null;
  }
  dockLifecycleController.hideApp(definition.id);
  syncFullscreenPresentation(fullscreenCardState.activeId);
}

function handleReload() {
  void dockLifecycleController.reloadApp(definition.id);
}

function handleRefresh() {
  if (typeof window !== "undefined") window.location.reload();
}

const view = defineAsyncComponent({
  loader: async () => {
    const startedAt = performance.now();
    try {
      const component = await definition.loadView();
      pageLifecycle.recordModuleTiming(definition.id, performance.now() - startedAt, true);
      return component;
    } catch (err) {
      pageLifecycle.recordModuleTiming(definition.id, performance.now() - startedAt, false);
      throw err;
    }
  },
  onError(error, retry, fail, attempts) {
    if (attempts <= 2) {
      setTimeout(retry, attempts * 300);
    } else {
      fail();
    }
  },
  errorComponent: defineComponent({
    setup: () => () => definition.lifecycle.isVisible() ? h("section", { class: "card wide card-fullscreen", role: "alert" }, [
      h("h2", definition.title),
      h("p", "工作区未能加载。可以先重试；如果扩展已更新，请保存其他工作后刷新标签页。"),
      h("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
        h("button", {
          type: "button",
          style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
          onClick: handleRefresh
        }, "⟳ 刷新标签页 (加载最新版)"),
        h("button", {
          type: "button",
          style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
          onClick: handleReload
        }, "↻ 重新加载模块"),
        h("button", {
          type: "button",
          style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
          onClick: handleBackHome
        }, "返回首页")
      ])
    ]) : null
  })
});
onBeforeUnmount(() => {
  handleBackHome();
  runningAppsState.delete(definition.id);
  delete appMountedState[definition.id];
});
</script>
<template>
  <component :is="view" v-if="mounted" :key="dockLifecycleController.getRenderKey(definition.id)" />
</template>
