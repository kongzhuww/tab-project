<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue";
import AppIcon from "../components/AppIcon.vue";
import HomeGitHubStarsBoard from "./HomeGitHubStarsBoard.vue";
import { clockState } from "../clock/store";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { getGlassSurfaceProps } from "../toolkit";

const props = defineProps<{
  matrixStyle?: Record<string, string>;
  matrixCols?: number;
  matrixRows?: number;
}>();

const GitHubStarsLauncherDialog = defineAsyncComponent(() => import("./GitHubStarsLauncherDialog.vue"));

const githubGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 18 });
const githubMergedStyle = computed(() => ({
  ...githubGlass.style,
  "--lw-glass-opacity-scale": "calc(var(--github-opacity, 0.94) / 0.94)",
  fontFamily: getHomeWidgetFontFamily("home-github"),
  ...(clockState.bottom.isCustomColor ? { color: clockState.bottom.colorHex } : {}),
  ...(props.matrixStyle || {}),
}));

const isLauncherOpen = ref(false);
function toggleLauncher() {
  isLauncherOpen.value = !isLauncherOpen.value;
}
function closeLauncher() {
  isLauncherOpen.value = false;
}
</script>

<template>
  <section
    class="launcher-group launcher-sites launcher-github"
    data-hero-widget="github"
    :data-widget-skin="getWidgetSkin('home-github')"
    :class="githubGlass.class"
    :style="githubMergedStyle"
    :data-matrix-cols="matrixCols"
    :data-matrix-rows="matrixRows"
    aria-label="星标看板"
  >
    <header class="launcher-group-head launcher-sites-head" @pointerdown.stop>
      <div id="github-board-header" class="launcher-page-tabs"></div>

      <div class="launcher-sites-actions">
        <button
          class="launcher-page-launch"
          :class="{ active: isLauncherOpen }"
          type="button"
          title="星标启动台：分组管理与整理仓库"
          aria-label="打开星标管理启动台"
          :aria-expanded="isLauncherOpen"
          @click="toggleLauncher"
        >
          <AppIcon name="grid" :size="13" />
        </button>
      </div>
    </header>

    <HomeGitHubStarsBoard header-target="#github-board-header" />
  </section>

  <GitHubStarsLauncherDialog
    v-if="isLauncherOpen"
    :open="isLauncherOpen"
    @close="closeLauncher"
  />
</template>

<style scoped>
.launcher-sites-head { flex-wrap: wrap; border-color: var(--border); }
.launcher-sites-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; flex: none; }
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
.launcher-page-launch:hover,
.launcher-page-launch.active {
  background: var(--brand-accent, #0284c7);
  color: #ffffff;
  border-color: var(--brand-accent, #0284c7);
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
  transform: translateY(-1px);
}
</style>
