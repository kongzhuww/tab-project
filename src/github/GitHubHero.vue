<script setup lang="ts">
import { computed, watch } from "vue";
import { githubBatchBarState } from "./batch-bar";
import { githubHeroController as controller } from "./hero";
import { githubStatusState as status, githubStatusController } from "./store";
import { WorkspaceFolderCover } from "../sdk/ui";
import { notifications } from "../sdk/notifications";
import { starBoardData } from "./stars-board-data";
import { starBoardState, UNGROUPED_FOLDER_KEY } from "./stars-board-store";
import { t } from "../i18n";

const props = defineProps<{
  hasCollection: boolean;
  titleOverride?: string;
  batchDisabled?: boolean;
  batchDisabledTitle?: string;
}>();

const isUngroupedView = computed(() => starBoardState.selectedFolder === UNGROUPED_FOLDER_KEY);

const defaultFolderName = computed(() => starBoardData.defaultFolderName || "默认");

const displayHeroTitle = computed(() => {
  if (props.titleOverride) return props.titleOverride;
  if (isUngroupedView.value) return defaultFolderName.value;
  if (starBoardState.selectedFolder) return starBoardState.selectedFolder;
  return defaultFolderName.value;
});

watch(
  () => [props.hasCollection, status.actionText, status.actionError, status.actionLabel, status.onAction] as const,
  ([hasCollection, text, isError, actionLabel, onAction]) => {
    if (!hasCollection || !text) return;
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
  <div v-if="props.hasCollection" class="gh-hero-left">
    <WorkspaceFolderCover id="gh-hero-cover" class="gh-bili-cover" />
    <div class="gh-bili-heading">
      <div class="gh-hero-title-row">
        <h3 id="gh-hero-title" :title="displayHeroTitle">{{ displayHeroTitle }}</h3>
      </div>
    </div>
  </div>

  <!-- 🌟 中间插槽：放置搜索栏 -->
  <div class="gh-hero-search-area">
    <slot name="search" />
  </div>

  <div v-if="props.hasCollection" class="gh-bili-actions">
    <!-- 🌟 右侧操作栏前缀：放置消息、设置按钮 -->
    <slot name="actions-prefix" />
    <button
      id="gh-batch-toggle-btn"
      type="button"
      class="gh-batch-toggle-btn"
      :class="{ active: !props.batchDisabled && githubBatchBarState.active }"
      :aria-pressed="!props.batchDisabled && githubBatchBarState.active"
      :disabled="props.batchDisabled"
      :title="props.batchDisabled ? (props.batchDisabledTitle || '当前视图暂不支持批量操作') : t('github.hero.batchToggle')"
      @click="!props.batchDisabled && controller.toggleBatch()"
    >
      <span class="gh-batch-btn-text">{{ !props.batchDisabled && githubBatchBarState.active ? t('github.hero.batchBack') : t('github.hero.batch') }}</span>
    </button>
  </div>
</template>
