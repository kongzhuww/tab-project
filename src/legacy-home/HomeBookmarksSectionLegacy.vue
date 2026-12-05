<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue";
import BookmarkBoard from "../bookmarks/BookmarkBoard.vue";
import LauncherAiHotCard from "./LauncherAiHotCardLegacy.vue";
import LauncherBookGuideDialog from "../launchers/LauncherBookGuideDialog.vue";
import { homePrefsState } from "../launcher/home-prefs-state";

const BookmarkLauncherDialog = defineAsyncComponent(() => import("../bookmarks/BookmarkLauncherDialog.vue"));

const isGuideOpen = ref(false);
const isLauncherOpen = ref(false);
function openGuide() {
  isGuideOpen.value = true;
}
function closeGuide() {
  isGuideOpen.value = false;
}
function toggleLauncher() {
  isLauncherOpen.value = !isLauncherOpen.value;
}
function closeLauncher() {
  isLauncherOpen.value = false;
}
</script>

<template>
  <section
    class="launcher-group launcher-sites size-large"
    :class="{ 'home-module-hidden': !homePrefsState.showSites }"
    :aria-hidden="!homePrefsState.showSites"
    :inert="!homePrefsState.showSites"
  >
    <header class="launcher-group-head launcher-sites-head" @pointerdown.stop>
      <div id="bookmark-board-header" class="launcher-page-tabs"></div>

      <div class="launcher-sites-actions">
        <!-- 问号左侧：Dawn 风格分类与网站添加启动台入口 -->
        <button
          class="launcher-page-launch"
          :class="{ active: isLauncherOpen }"
          type="button"
          title="分类启动台：分类管理与添加网站"
          aria-label="打开分类启动台"
          :aria-expanded="isLauncherOpen"
          @click="toggleLauncher"
        >
          <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true">
            <rect x="2" y="2" width="5" height="5" rx="1.2" />
            <rect x="9" y="2" width="5" height="5" rx="1.2" />
            <rect x="2" y="9" width="5" height="5" rx="1.2" />
            <rect x="9" y="9" width="5" height="5" rx="1.2" />
          </svg>
        </button>

        <!-- 固定吸附在最右侧的使用指南按钮 -->
        <button
          class="launcher-page-help"
          type="button"
          title="使用指南：如何创建文件夹与整理书签"
          aria-label="使用指南与技巧"
          @click="openGuide"
        >
          ?
        </button>
      </div>
    </header>

    <BookmarkBoard header-target="#bookmark-board-header" />
  </section>

  <!-- 媒体卡片宿主区 -->
  <div class="launcher-media-stack">
    <LauncherAiHotCard v-if="homePrefsState.showHomeNews" />
  </div>

  <!-- 书签看板使用手册（双页立体翻页书本） -->
  <LauncherBookGuideDialog :open="isGuideOpen" @close="closeGuide" />

  <!-- Dawn 风格分类启动台窗口（懒加载、无遮罩） -->
  <BookmarkLauncherDialog v-if="isLauncherOpen" :open="isLauncherOpen" @close="closeLauncher" />
</template>

<style scoped>
.launcher-sites { background: color-mix(in srgb, var(--panel) calc(var(--sites-opacity, .94) * 100%), transparent) !important; backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important; border-color: var(--border) !important; }
.launcher-sites-head { flex-wrap: wrap; border-color: var(--border); }
.launcher-sites-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; flex: none; }
.launcher-sites-actions .launcher-page-help { margin-left: 0; }
.launcher-page-launch {
  width: 27px;
  height: 27px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  background: var(--surface, #ffffff);
  color: var(--muted, #64748b);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all 0.15s ease;
  flex: none;
}
.launcher-page-launch:hover,
.launcher-page-launch.active {
  background: var(--primary, #0284c7);
  color: #ffffff;
  border-color: var(--primary, #0284c7);
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
  transform: translateY(-1px);
}
</style>
