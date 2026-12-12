<script setup lang="ts">
import { computed, watch } from "vue";
import { githubHeroController as controller, githubHeroState as state } from "./hero";
import { githubStatusState as status, githubStatusController } from "./store";
import { notifications } from "../sdk/notifications";
import { starBoardData } from "./stars-board-data";
import { starBoardState, UNGROUPED_FOLDER_KEY } from "./stars-board-store";
import { t } from "../i18n";

const emit = defineEmits<{
  "open-ai-settings": [];
  "open-guide": [];
}>();

const isUngroupedView = computed(() => starBoardState.selectedFolder === UNGROUPED_FOLDER_KEY);

const defaultFolderName = computed(() => starBoardData.defaultFolderName || "默认");

const displayHeroTitle = computed(() => {
  if (isUngroupedView.value) return defaultFolderName.value;
  if (starBoardState.selectedFolder) return starBoardState.selectedFolder;
  return defaultFolderName.value;
});

const displayHeroDescription = computed(() => {
  if (isUngroupedView.value) {
    const ungroupedCount = starBoardData.repos.filter(
      (r) => !(starBoardData.repoListNames.get(r.full_name.toLowerCase()) || []).length
    ).length;
    const totalCount = starBoardData.total || starBoardData.repos.length;
    return `${ungroupedCount} 个默认未分组（共 ${totalCount} 个 Star 收藏）· 分组仅保存在本机`;
  }
  return state.description;
});

watch(
  () => [status.actionText, status.actionError, status.actionLabel, status.onAction] as const,
  ([text, isError, actionLabel, onAction]) => {
    if (!text) return;
    notifications.show({
      appType: "github",
      appName: "GitHub 收藏",
      title: isError ? "操作提示" : "已完成",
      message: text,
      level: isError ? "error" : "info",
      duration: isError || actionLabel ? 4200 : 2400,
      showActions: Boolean(actionLabel),
      actionLabel: actionLabel || "",
      onClick: typeof onAction === "function" ? onAction : null,
      history: false
    });
    githubStatusController.update({ actionText: "", actionError: false, actionLabel: "", onAction: null });
  },
  { immediate: true }
);
</script>

<template>
  <!-- 🌟 左侧信息区：封面与文字紧密靠拢 -->
  <div class="gh-hero-left">
    <div id="gh-hero-cover" class="gh-bili-cover">
      <i class="fo-folder-icon"></i>
    </div>
    <div class="gh-bili-heading">
      <div class="gh-hero-title-row">
        <h3 id="gh-hero-title" :title="displayHeroTitle">{{ displayHeroTitle }}</h3>
      </div>
      <p id="gh-hero-desc">{{ displayHeroDescription }}</p>
    </div>
  </div>

  <!-- 🌟 中间插槽：放置搜索栏 -->
  <div class="gh-hero-search-area">
    <slot name="search" />
  </div>

  <div class="gh-bili-actions">
    <!-- 🌟 右侧操作栏前缀：放置消息、设置按钮 -->
    <slot name="actions-prefix" />
    <button
      type="button"
      class="gh-hero-btn gh-github-help-btn"
      title="GitHub 使用手册"
      aria-label="打开 GitHub 使用手册"
      @click="emit('open-guide')"
    >?</button>
    <button id="gh-batch-toggle-btn" type="button" class="gh-hero-btn gh-batch-toggle-btn" :class="{ active: state.batchMode }" :title="t('github.hero.batchToggle')" @click="controller.toggleBatch()">
      <span class="gh-batch-btn-icon">☑</span>
      <span class="gh-batch-btn-text">{{ state.batchMode ? t('github.hero.batchBack') : t('github.hero.batch') }}</span>
    </button>
    <button id="gh-hero-add-folder-btn" type="button" class="gh-hero-btn primary" :title="t('github.hero.addFolderTitle')" @click="controller.createFolder()">{{ t('github.hero.addFolder') }}</button>
  </div>
</template>

<style scoped>
.gh-hero-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  min-width: 0;
}

.gh-hero-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  height: 27px;
}
.gh-hero-title-row h3 {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gh-hero-search-area {
  flex: 1 1 320px;
  min-width: 240px;
  max-width: 460px;
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.gh-hero-search-area :deep(.card-fullscreen-gh-search) {
  width: 100%;
  margin: 0 !important;
}

.gh-hero-search-area :deep(.gh-search-box) {
  width: 100%;
  height: 36px;
}
</style>
