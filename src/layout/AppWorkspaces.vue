<script setup lang="ts">
import { ref, onMounted } from "vue";
import { homePrefsState } from "../launcher/home-prefs.store";
import DockCardModuleHost from "../modules/DockCardModuleHost.vue";
import { fullscreenCardState } from "../core/fullscreen-cards.store";

// 若刷新前已在全屏卡片（如 Todoist），首屏直接就绪，零延迟同步挂载；否则空闲时预热
const isDailyReady = ref(Boolean(fullscreenCardState.activeId));

onMounted(() => {
  if (isDailyReady.value) return;
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    window.requestIdleCallback(() => { isDailyReady.value = true; }, { timeout: 80 });
  } else {
    setTimeout(() => { isDailyReady.value = true; }, 40);
  }
});
</script>

<template>
  <div class="logicweaver-workspaces-layer">
    <!-- 原位模块宿主：空闲时准备容器，加载时机由各卡片注册策略保留。 -->
    <main id="daily-section" class="wrap" v-if="isDailyReady">
      <!-- b站插件 -->
      <div id="vue-bili-favorites-root" :hidden="fullscreenCardState.activeId !== 'daily-bilibili'" :inert="fullscreenCardState.activeId !== 'daily-bilibili'">
        <DockCardModuleHost id="daily-bilibili" />
      </div>

      <!-- AI HOT -->
      <div id="vue-aihot-root" :hidden="fullscreenCardState.activeId !== 'daily-aihot'" :inert="fullscreenCardState.activeId !== 'daily-aihot'">
        <DockCardModuleHost id="daily-aihot" />
      </div>

      <!-- Agent 全屏工作台 -->
      <div id="vue-multica-root" :hidden="fullscreenCardState.activeId !== 'multica'"><DockCardModuleHost id="multica" /></div>

      <!-- GitHub 综合仪表盘（纯血 Vue 3 统一卡片工作台） -->
      <div id="vue-github-root" :hidden="fullscreenCardState.activeId !== 'card-github'" :inert="fullscreenCardState.activeId !== 'card-github'"><DockCardModuleHost id="card-github" /></div>



    </main>
  </div>
</template>

<style scoped>
/* Keep the component mounted, but hard-hide its entire host when another card is active. */
#vue-bili-favorites-root[hidden], #vue-aihot-root[hidden], #vue-github-root[hidden], #vue-multica-root[hidden] { display: none !important; }
</style>
