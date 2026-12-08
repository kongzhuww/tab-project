<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import BookmarkBoard from "./BookmarkBoard.vue";
import LauncherAiHotCard from "../launcher/LauncherAiHotCard.vue";
import LauncherBookGuideDialog from "../launcher/LauncherBookGuideDialog.vue";
import { homePrefsState, normalizeHomeBottomOrder, type HomeBottomModuleId } from "../launcher/home-prefs-state";
import { pluginMarketController } from "../modules/market-store";
import { clockState } from "../clock/store";
import { getGlassSurfaceProps } from "../toolkit";

const sitesGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 18 });
const sitesTypographyStyle = computed(() => ({
  ...sitesGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--sites-opacity, 0.94) / 0.94)",
  fontFamily: clockState.bottom.fontFamily,
  ...(clockState.bottom.isCustomColor ? { color: clockState.bottom.colorHex } : {}),
}));

const BookmarkLauncherDialog = defineAsyncComponent(() => import("./BookmarkLauncherDialog.vue"));
const GitHubStarsLauncherDialog = defineAsyncComponent(() => import("../github/GitHubStarsLauncherDialog.vue"));
const HomeGitHubStarsBoard = defineAsyncComponent(() => import("../github/HomeGitHubStarsBoard.vue"));
const HomeTodoistCard = defineAsyncComponent(() => import("../todoist/HomeTodoistCard.vue"));

const showBottomMedia = computed(() => pluginMarketController.isInstalled("daily-aihot") && homePrefsState.showHomeNews);
const showBottomTodo = computed(() => pluginMarketController.isInstalled("todoist") && homePrefsState.showTodo);
const activeBottomOrder = computed<HomeBottomModuleId[]>(() =>
  normalizeHomeBottomOrder(homePrefsState.bottomOrder).filter((id) => {
    if (id === "sites") return homePrefsState.showSites;
    if (id === "media") return showBottomMedia.value;
    return showBottomTodo.value;
  }),
);
function bottomColumnStyle(id: HomeBottomModuleId): Record<string, string> {
  if (activeBottomOrder.value.length < 2) return {};
  const col = activeBottomOrder.value.indexOf(id) + 1;
  if (col <= 0) return {};
  return { gridColumn: String(col), gridRow: "1" };
}
const sitesMergedStyle = computed(() => ({
  ...sitesTypographyStyle.value,
  ...bottomColumnStyle("sites"),
}));

const HOME_SITES_BOARD_MODE_KEY = "lw_home_sites_board_mode";
type HomeSitesBoardMode = "bookmarks" | "github";

function readInitialSitesBoardMode(): HomeSitesBoardMode {
  try {
    return localStorage.getItem(HOME_SITES_BOARD_MODE_KEY) === "github" ? "github" : "bookmarks";
  } catch {
    return "bookmarks";
  }
}

const sitesBoardMode = ref<HomeSitesBoardMode>(readInitialSitesBoardMode());
const canSwitchToGitHub = computed(
  () => pluginMarketController.isInstalled("card-github") && homePrefsState.showHomeGitHub
);
const effectiveBoardMode = computed<HomeSitesBoardMode>(() =>
  canSwitchToGitHub.value ? sitesBoardMode.value : "bookmarks"
);

function toggleSitesBoardMode() {
  const next: HomeSitesBoardMode = effectiveBoardMode.value === "github" ? "bookmarks" : "github";
  sitesBoardMode.value = next;
  try {
    localStorage.setItem(HOME_SITES_BOARD_MODE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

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
    :class="[sitesGlass.class, { 'home-module-hidden': !homePrefsState.showSites }]"
    :style="sitesMergedStyle"
    :aria-hidden="!homePrefsState.showSites"
    :inert="!homePrefsState.showSites"
  >
    <header class="launcher-group-head launcher-sites-head" @pointerdown.stop>
      <div id="bookmark-board-header" class="launcher-page-tabs"></div>

      <div class="launcher-sites-actions">
        <!-- 启动台左侧：在书签视图与 GitHub Star 收藏夹视图之间切换 -->
        <button
          v-if="canSwitchToGitHub"
          class="launcher-page-switch"
          :class="{ active: effectiveBoardMode === 'github' }"
          type="button"
          :title="effectiveBoardMode === 'github' ? '切换回首页书签' : '切换到 GitHub 收藏夹'"
          :aria-label="effectiveBoardMode === 'github' ? '切换回首页书签' : '切换到 GitHub 收藏夹'"
          :aria-pressed="effectiveBoardMode === 'github'"
          @click="toggleSitesBoardMode"
        >
          <AppIcon name="github" :size="13" />
        </button>

        <!-- 问号左侧：Dawn 风格分类与网站添加启动台入口 -->
        <button
          class="launcher-page-launch"
          :class="{ active: isLauncherOpen }"
          type="button"
          :title="effectiveBoardMode === 'github' ? '星标启动台：分组管理与整理仓库' : '书签启动台：文件夹管理与添加网站'"
          :aria-label="effectiveBoardMode === 'github' ? '打开星标管理启动台' : '打开文件夹启动台'"
          :aria-expanded="isLauncherOpen"
          @click="toggleLauncher"
        >
          <AppIcon name="grid" :size="13" />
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

    <BookmarkBoard v-if="effectiveBoardMode === 'bookmarks'" header-target="#bookmark-board-header" />
    <HomeGitHubStarsBoard v-else header-target="#bookmark-board-header" />
  </section>

  <!-- 媒体卡片宿主区 -->
  <div v-if="showBottomMedia" class="launcher-media-stack" :style="bottomColumnStyle('media')">
    <LauncherAiHotCard />
  </div>

  <!-- Todoist 主页底部模块（仅在插件启用且开关开启时显示） -->
  <HomeTodoistCard v-if="showBottomTodo" :style="bottomColumnStyle('todo')" />

  <!-- 书签看板使用手册（双页立体翻页书本） -->
  <LauncherBookGuideDialog :open="isGuideOpen" @close="closeGuide" />

  <!-- Dawn 风格分类启动台窗口（懒加载、无遮罩；GitHub 模式下切换为星标管理） -->
  <GitHubStarsLauncherDialog
    v-if="isLauncherOpen && effectiveBoardMode === 'github'"
    :open="isLauncherOpen"
    @close="closeLauncher"
  />
  <BookmarkLauncherDialog
    v-else-if="isLauncherOpen"
    :open="isLauncherOpen"
    @close="closeLauncher"
  />
</template>

<style scoped>
.launcher-sites-head { flex-wrap: wrap; border-color: var(--border); }
.launcher-sites-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; flex: none; }
.launcher-sites-actions .launcher-page-help { margin-left: 0; }
.launcher-page-switch,
.launcher-page-launch {
  width: 26px;
  height: 26px;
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
.launcher-page-switch:hover,
.launcher-page-switch.active,
.launcher-page-launch:hover,
.launcher-page-launch.active {
  background: var(--window-focus-color, var(--primary, #0284c7));
  color: #ffffff;
  border-color: var(--window-focus-color, var(--primary, #0284c7));
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
  transform: translateY(-1px);
}
</style>
