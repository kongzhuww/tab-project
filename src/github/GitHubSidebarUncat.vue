<script setup lang="ts">
import { computed, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { starBoardData } from "./stars-board-data";
import { githubRepoDetailController } from "./repo-detail-store";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";

const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

const PAGE_SIZE = 16;
const page = ref(1);
const draggingFullName = ref("");
const isDropActive = ref(false);

const allUncatRepos = computed(() => {
  const list = starBoardData.repos.filter(
    (repo) => (starBoardData.repoListNames.get(repo.full_name.toLowerCase()) || []).length === 0
  );
  return [...list].sort((a, b) => {
    const ta = a.updated_at ? Date.parse(a.updated_at) : 0;
    const tb = b.updated_at ? Date.parse(b.updated_at) : 0;
    return tb - ta;
  });
});

const totalPages = computed(() => Math.max(1, Math.ceil(allUncatRepos.value.length / PAGE_SIZE)));

watch(
  () => allUncatRepos.value.length,
  () => {
    if (page.value > totalPages.value) page.value = totalPages.value;
    if (page.value < 1) page.value = 1;
  }
);

const pagedRepos = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return allUncatRepos.value.slice(start, start + PAGE_SIZE);
});

function formatStars(count?: number): string {
  const n = Number(count || 0);
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function openRepo(repo: GitHubRawRepo) {
  if (!props.active) return;
  githubRepoDetailController.open(repo.full_name, undefined, repo);
}

function onDragStart(event: DragEvent, repo: GitHubRawRepo) {
  draggingFullName.value = repo.full_name;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(REPOSITORY_DRAG_TYPE, repo.full_name);
    event.dataTransfer.setData("text/plain", `${repo.full_name}:uncategorized`);

    if (typeof document !== "undefined" && typeof event.dataTransfer.setDragImage === "function") {
      const ghost = document.createElement("div");
      ghost.className = "gh-uncat-drag-ghost";
      ghost.textContent = repo.name;
      document.body.appendChild(ghost);
      event.dataTransfer.setDragImage(ghost, 18, 16);
      requestAnimationFrame(() => ghost.remove());
    }
  }
}

function onDragEnd() {
  draggingFullName.value = "";
}

function onSidebarDragOver(event: DragEvent) {
  if (!props.active) return;
  if (!Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  isDropActive.value = true;
}

function onSidebarDragLeave(event: DragEvent) {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  isDropActive.value = false;
}

async function onSidebarDrop(event: DragEvent) {
  isDropActive.value = false;
  if (!props.active) return;
  const fullName = readRepositoryDrag(event.dataTransfer);
  if (!fullName) return;
  event.preventDefault();
  event.stopPropagation();
  await gitHubService.dropRepositoryIntoFolder(fullName, gitHubService.UNCAT);
}
</script>

<template>
  <div
    class="gh-uncat-sidebar"
    :class="{ 'is-drop-active': isDropActive }"
    @dragover="onSidebarDragOver"
    @dragleave="onSidebarDragLeave"
    @drop="onSidebarDrop"
  >
    <div v-if="isDropActive" class="gh-uncat-drop-banner" aria-hidden="true">
      释放以移回未分组
    </div>

    <TransitionGroup name="gh-uncat-item" tag="div" class="gh-uncat-list">
      <div
        v-for="repo in pagedRepos"
        :key="repo.full_name"
        class="gh-uncat-card"
        :class="{ 'is-dragging': draggingFullName === repo.full_name }"
        draggable="true"
        :title="`${repo.full_name}${repo.description ? '\n' + repo.description : ''}`"
        @dragstart="onDragStart($event, repo)"
        @dragend="onDragEnd"
        @click="openRepo(repo)"
      >
        <img
          v-if="repo.owner?.avatar_url"
          :src="repo.owner.avatar_url"
          alt=""
          class="gh-uncat-avatar"
          draggable="false"
          loading="lazy"
          decoding="async"
        />
        <span v-else class="gh-uncat-avatar-fallback">
          <AppIcon name="github" :size="12" />
        </span>

        <div class="gh-uncat-copy">
          <strong class="gh-uncat-name">{{ repo.name }}</strong>
          <span class="gh-uncat-meta">
            <span>{{ repo.owner?.login || repo.full_name.split('/')[0] }}</span>
            <span v-if="repo.stargazers_count">· ★ {{ formatStars(repo.stargazers_count) }}</span>
          </span>
        </div>
      </div>

      <p v-if="!pagedRepos.length" key="empty" class="gh-uncat-empty">
        全部 Star 已分类完成
      </p>
    </TransitionGroup>

    <div v-if="totalPages > 1" class="gh-uncat-pager">
      <button
        type="button"
        class="gh-uncat-page-btn"
        :disabled="page <= 1"
        aria-label="上一页"
        @click="page = Math.max(1, page - 1)"
      >‹</button>
      <span class="gh-uncat-page-text">{{ page }} / {{ totalPages }}</span>
      <button
        type="button"
        class="gh-uncat-page-btn"
        :disabled="page >= totalPages"
        aria-label="下一页"
        @click="page = Math.min(totalPages, page + 1)"
      >›</button>
    </div>
  </div>
</template>

<style scoped>
.gh-uncat-sidebar {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  height: 100%;
  border-radius: 10px;
  border: 1px solid transparent;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}
.gh-uncat-sidebar.is-drop-active {
  border-color: var(--window-focus-color, #0ea5e9);
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 8%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--window-focus-color, #0ea5e9) 24%, transparent);
}
.gh-uncat-drop-banner {
  flex-shrink: 0;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px dashed var(--window-focus-color, #0ea5e9);
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 12%, var(--panel));
  color: var(--window-focus-color, #0ea5e9);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
}
.gh-uncat-item-move {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.gh-uncat-item-enter-active {
  transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.gh-uncat-item-leave-active {
  transition: opacity 0.15s ease, transform 0.16s ease;
}
.gh-uncat-item-enter-from,
.gh-uncat-item-leave-to {
  opacity: 0;
  transform: translateX(-8px) scale(0.96);
}
.gh-uncat-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-right: 2px;
}
.gh-uncat-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--panel);
  cursor: grab;
  user-select: none;
  transition: border-color 0.14s ease, background-color 0.14s ease, transform 0.14s ease;
}
.gh-uncat-card:hover {
  border-color: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 42%, var(--border));
  background: var(--surface-hover, var(--surface));
}
.gh-uncat-card:active {
  cursor: grabbing;
}
.gh-uncat-card.is-dragging {
  opacity: 0.42;
  transform: scale(0.97);
  border-style: dashed;
  border-color: var(--window-focus-color, #0ea5e9);
}
:global(.gh-uncat-drag-ghost) {
  position: fixed;
  top: -1000px;
  left: -1000px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--window-focus-color, #0ea5e9);
  background: var(--panel, #ffffff);
  color: var(--heading, #0f172a);
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16);
  pointer-events: none;
  z-index: 9999;
}
.gh-uncat-avatar {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
}
.gh-uncat-avatar-fallback {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: var(--surface);
  color: var(--muted);
}
.gh-uncat-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}
.gh-uncat-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--heading);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}
.gh-uncat-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}
.gh-uncat-empty {
  margin: 12px 4px;
  text-align: center;
  font-size: 11.5px;
  color: var(--muted);
}
.gh-uncat-pager {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-top: 4px;
  border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
}
.gh-uncat-page-btn {
  width: 24px;
  height: 22px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--heading);
  font-size: 13px;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.gh-uncat-page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.gh-uncat-page-text {
  font-size: 11px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
</style>
