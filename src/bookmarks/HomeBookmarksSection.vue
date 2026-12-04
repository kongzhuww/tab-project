<script setup lang="ts">
import { ref } from "vue";
import BookmarkBoard from "./BookmarkBoard.vue";
import LauncherAiHotCard from "../launchers/LauncherAiHotCard.vue";
import LauncherBookGuideDialog from "../launchers/LauncherBookGuideDialog.vue";
import { homePrefsState } from "../launcher/home-prefs-state";

const isGuideOpen = ref(false);
function openGuide() {
  isGuideOpen.value = true;
}
function closeGuide() {
  isGuideOpen.value = false;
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
    </header>

    <BookmarkBoard header-target="#bookmark-board-header" />
  </section>

  <!-- 媒体卡片宿主区 -->
  <div class="launcher-media-stack">
    <LauncherAiHotCard v-if="homePrefsState.showHomeNews" />
  </div>

  <!-- 书签看板使用手册（双页立体翻页书本） -->
  <LauncherBookGuideDialog :open="isGuideOpen" @close="closeGuide" />
</template>

<style scoped>
.launcher-sites { background: color-mix(in srgb, var(--panel) calc(var(--sites-opacity, .94) * 100%), transparent) !important; backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important; border-color: var(--border) !important; }
.launcher-sites-head { flex-wrap: wrap; border-color: var(--border); }
</style>
