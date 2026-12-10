<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import { githubHeroController as controller, githubHeroState as state } from "./hero";
import { githubStatusState as status, githubStatusController } from "./store";
import { notifications } from "../sdk/notifications";
import { starBoardData } from "./stars-board-data";
import { starBoardState } from "./stars-board-store";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import { useSectionTabDrag, type SectionTabLike } from "../bookmarks/section-tab-drag";
import { gitHubService } from "../services/github.service";
import SectionCreatePopover from "../launcher/SectionCreatePopover.vue";
import HomeGitHubMenu from "./HomeGitHubMenu.vue";
import { t } from "../i18n";
const emit = defineEmits<{
  "open-ai-settings": [];
  "open-guide": [];
}>();

const createSectionAnchor = ref<{ x: number; y: number } | null>(null);
const sectionMenuTarget = shallowRef<{ sectionName: string; x: number; y: number } | null>(null);
const canDeleteSection = computed(
  () => starBoardData.sections.filter((s) => s !== UNGROUPED_SECTION_NAME).length > 1
);

const displayHeroTitle = computed(() => {
  if (starBoardData.activeSection === UNGROUPED_SECTION_NAME) return UNGROUPED_SECTION_NAME;
  if (starBoardState.selectedFolder) return starBoardState.selectedFolder;
  return starBoardData.activeSection || state.title;
});

function handleAddSection(event: MouseEvent) {
  sectionMenuTarget.value = null;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  createSectionAnchor.value = { x: rect.left, y: rect.bottom + 6 };
}

async function saveNewSection(rawName: string) {
  const trimmed = rawName.trim();
  if (!trimmed || trimmed.length > 30 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
    throw new Error("请输入 1-30 字的板块名称，不能使用系统保留名称。");
  }
  const res = await gitHubService.createSectionDirect(trimmed);
  if (!res.ok) throw new Error(res.error || "新建板块失败。");
}

function handleSectionContextMenu(event: MouseEvent, sectionName: string) {
  event.preventDefault();
  event.stopPropagation();
  if (sectionName === UNGROUPED_SECTION_NAME) return;
  createSectionAnchor.value = null;
  sectionMenuTarget.value = { sectionName, x: event.clientX, y: event.clientY };
}

const sectionTabsRef = ref<HTMLElement | null>(null);
const sectionTabItems = computed<SectionTabLike[]>(() =>
  starBoardData.sections.map((sec) => ({
    id: sec,
    title: sec,
    movable: sec !== UNGROUPED_SECTION_NAME,
  }))
);

const tabDrag = useSectionTabDrag<SectionTabLike>({
  enabled: () => !starBoardData.loading,
  sections: () => sectionTabItems.value,
  container: () => sectionTabsRef.value,
  commit: async (move) => {
    const userSections = starBoardData.sections.filter((s) => s !== UNGROUPED_SECTION_NAME);
    const fromIdx = userSections.indexOf(move.item.id);
    if (fromIdx < 0) return;
    const next = [...userSections];
    next.splice(fromIdx, 1);
    if (move.atEnd || !move.beforeId) next.push(move.item.id);
    else {
      const toIdx = next.indexOf(move.beforeId);
      if (toIdx < 0) next.push(move.item.id);
      else next.splice(toIdx, 0, move.item.id);
    }
    await gitHubService.reorderSectionsDirect(next);
  },
});

const tabDragId = tabDrag.activeId;
const displayedSectionTabs = computed(() => tabDrag.previews.value || sectionTabItems.value);

function handleSelectSection(secId: string) {
  if (tabDrag.suppressClick()) return;
  void gitHubService.switchSection(secId);
}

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
      <span v-if="state.kind === 'all'">⭐</span>
      <span v-else-if="state.kind === 'uncategorized'">📄</span>
      <i v-else class="fo-folder-icon"></i>
    </div>
    <div class="gh-bili-heading">
      <div class="gh-hero-title-row">
        <h3 id="gh-hero-title" :title="displayHeroTitle">{{ displayHeroTitle }}</h3>

        <!-- 🌟 常用网站同款：大分组标签栏 (Tabs) -->
        <div
          ref="sectionTabsRef"
          class="gh-hero-sections-tabs"
          :class="{ 'is-tab-reordering': Boolean(tabDragId) }"
          role="tablist"
          aria-label="收藏大分组标签"
        >
          <button
            v-for="sec in displayedSectionTabs"
            :key="sec.id"
            :data-board-section="sec.id"
            type="button"
            class="gh-section-tab"
            :class="{ active: sec.id === starBoardData.activeSection, 'is-dragging-tab': tabDragId === sec.id }"
            :title="sec.id === UNGROUPED_SECTION_NAME ? '默认分区：查看未分类 GitHub 收藏' : `切换到分组「${sec.title}」；可拖动换位，右键可删除此标签`"
            @pointerdown="tabDrag.start(sec, $event)"
            @click="handleSelectSection(sec.id)"
            @contextmenu="handleSectionContextMenu($event, sec.id)"
          >
            {{ sec.title }}
          </button>
          <button
            type="button"
            class="gh-section-add-btn"
            title="新建板块"
            aria-label="新建板块"
            @click.stop="handleAddSection($event)"
          >
            ＋
          </button>
        </div>
      </div>
      <p id="gh-hero-desc">{{ state.description }}</p>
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

  <SectionCreatePopover
    v-if="createSectionAnchor"
    :anchor="createSectionAnchor"
    title="新建板块"
    placeholder="输入板块名称回车创建"
    :maxlength="30"
    :save="saveNewSection"
    @close="createSectionAnchor = null"
  />

  <HomeGitHubMenu
    v-if="sectionMenuTarget"
    :key="`${sectionMenuTarget.sectionName}:${sectionMenuTarget.x}:${sectionMenuTarget.y}`"
    :target="sectionMenuTarget"
    :can-delete-section="canDeleteSection"
    @close="sectionMenuTarget = null"
  />
</template>

<style scoped>
.gh-hero-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  min-width: 0;
}

/* The status shares the title's existing line, never a row above the repository grid. */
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

/* 🌟 大分组标签栏样式：纯血常用网站质感胶囊 pill 风格 */
.gh-hero-sections-tabs {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}
.gh-hero-sections-tabs::-webkit-scrollbar {
  display: none;
}

.gh-section-tab,
.gh-section-add-btn {
  height: 25px;
  flex: none;
  padding: 0 11px;
  border: 1px solid var(--border, rgba(0, 0, 0, 0.08));
  border-radius: 999px;
  background: var(--surface, rgba(0, 0, 0, 0.04));
  color: var(--text, #475569);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}
.gh-section-tab {
  touch-action: none;
  cursor: grab;
}
.gh-section-tab[data-board-section="未分组"] {
  cursor: pointer;
}
.gh-hero-sections-tabs.is-tab-reordering .gh-section-tab:not(.is-dragging-tab) {
  pointer-events: none;
  transition: transform 0.16s cubic-bezier(0.2, 0, 0, 1);
  will-change: transform;
}
.gh-section-tab.is-dragging-tab {
  position: relative;
  z-index: 3;
  cursor: grabbing;
  transition: none !important;
  will-change: transform;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}

.gh-section-tab:hover,
.gh-section-add-btn:hover {
  border-color: rgba(2, 132, 199, 0.4);
  background: rgba(2, 132, 199, 0.08);
  color: #0284c7;
}

.gh-section-tab.active {
  border-color: #0284c7 !important;
  background: #0284c7 !important;
  color: #ffffff !important;
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.35);
  font-weight: 700;
}

.gh-section-add-btn {
  padding: 0 8px;
  font-size: 13px;
  font-weight: 700;
}

.gh-hero-inline-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 0 1 auto;
  min-width: 0;
  max-width: min(320px, 60%);
  height: 20px;
  padding: 0 6px;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--muted);
  font-size: 10px;
  line-height: 1;
}
.gh-hero-inline-status.is-error {
  color: var(--danger, #ef4444);
  border-color: color-mix(in srgb, var(--danger, #ef4444) 35%, var(--border));
}
.gh-hero-status-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gh-hero-inline-status button {
  flex-shrink: 0;
  padding: 0 2px;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
.gh-hero-inline-status button:hover { color: var(--heading); }
.gh-hero-inline-status button:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }

.gh-github-help-btn {
  width: 32px;
  min-width: 32px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  color: var(--muted);
  border-radius: 8px;
}
.gh-github-help-btn:hover {
  color: var(--heading);
  background: var(--surface-hover, rgba(0, 0, 0, 0.06));
}
</style>
