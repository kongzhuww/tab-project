<script setup lang="ts">
import type { GitHubRawRepo } from '../services/github.service';
import { AppIcon } from '../sdk/ui';
import { formatStarDate } from './github-stars-helpers';

const props = defineProps<{
  repo: GitHubRawRepo;
  listName: string | null;
  shelfCard?: boolean;
  isDragging?: boolean;
  isJustMoved?: boolean;
  batchMode?: boolean;
  selected?: boolean;
}>();

const emit = defineEmits<{
  'open-detail': [repo: GitHubRawRepo];
  'drag-start': [event: DragEvent, repo: GitHubRawRepo, fromList: string | null];
  'drag-end': [];
  'context-menu': [event: MouseEvent, repo: GitHubRawRepo, fromList: string | null];
  'remove-from-list': [fullName: string, listName: string];
  'toggle-select': [fullName: string];
}>();

function handleCardClick(): void {
  if (props.batchMode) {
    emit('toggle-select', props.repo.full_name);
    return;
  }
  emit('open-detail', props.repo);
}
</script>

<template>
  <article
    class="repo gh-card"
    :class="{ 'shelf-card': shelfCard, 'card-dragging': isDragging, 'card-just-moved': isJustMoved, 'batch-selected': batchMode && selected }"
    :data-repo-full-name="repo.full_name"
    :draggable="!batchMode"
    @click="handleCardClick"
    @dragstart="emit('drag-start', $event, repo, listName)"
    @dragend="emit('drag-end')"
    @contextmenu="emit('context-menu', $event, repo, listName)"
  >
    <label
      v-if="batchMode"
      class="gh-batch-check"
      title="选择此仓库"
      @click.stop
    >
      <input
        type="checkbox"
        :checked="Boolean(selected)"
        @change="emit('toggle-select', repo.full_name)"
      />
      <span><AppIcon name="check" :size="12" /></span>
    </label>
    <button
      v-else
      class="fo-card-more"
      type="button"
      aria-label="更多操作"
      title="更多操作"
      @click.stop="emit('context-menu', $event, repo, listName)"
    ><AppIcon name="more-vertical" :size="14" /></button>

    <!-- 头部：头像 + 仓库名 (owner/name) -->
    <div class="gh-card-head">
      <img
        class="gh-owner-avatar"
        :src="repo.owner?.avatar_url || 'assets/github-star.svg'"
        alt=""
        loading="lazy"
        referrerpolicy="no-referrer"
        @error="($event.target as HTMLImageElement).src = 'assets/github-star.svg'"
      >
      <a
        :href="repo.html_url"
        target="_blank"
        rel="noreferrer"
        class="name"
        :title="repo.full_name"
        @click.stop
      >
        <span class="owner">{{ repo.owner?.login || repo.full_name.split('/')[0] }}/</span>{{ repo.name }}
      </a>
    </div>

    <!-- 卡片内容 -->
    <div class="gh-card-body">
      <div class="gh-card-badges">
        <span v-if="!listName" class="gh-badge-folder uncat">未分类</span>
        <span v-else class="gh-badge-folder" :title="'属于列表: ' + listName">
          <i class="fo-folder-icon gh-badge-folder-ico" aria-hidden="true"></i>
          <span class="gh-badge-folder-label">{{ listName }}</span>
          <span
            class="btn-inline-remove"
            title="从该列表中移出"
            role="button"
            tabindex="0"
            @click.stop="emit('remove-from-list', repo.full_name, listName)"
          ><AppIcon name="close" :size="10" /></span>
        </span>
      </div>

      <p class="desc" :title="repo.description || ''">
        {{ repo.description || "暂无描述" }}
      </p>
    </div>

    <!-- 底栏元数据 -->
    <div class="meta">
      <span class="gh-stars">★ {{ (repo.stargazers_count ?? 0).toLocaleString() }}</span>
      <span v-if="repo.language" class="gh-lang" :title="repo.language">{{ repo.language }}</span>
      <time v-if="repo.updated_at" class="gh-updated" :datetime="repo.updated_at">更新 {{ formatStarDate(repo.updated_at) }}</time>
    </div>
  </article>
</template>

<style scoped>
.gh-card-head {
  min-height: 20px;
  line-height: 18px;
}
.gh-card-head .gh-owner-avatar { box-sizing: border-box; }
.gh-card-body {
  margin: 0;
  gap: 3px;
}
.gh-card-badges {
  flex: none;
  flex-wrap: nowrap;
  margin: 0;
}
.repo.gh-card .desc {
  flex: none;
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.repo.gh-card .meta {
  margin-top: 0 !important;
  padding-top: 4px;
  border-top: 1px solid var(--border);
  gap: 8px;
  color: var(--muted);
  line-height: 15px;
}
.gh-stars,
.gh-updated {
  flex: none;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.gh-stars { color: var(--heading); font-weight: 600; }
.gh-lang {
  position: relative;
  min-width: 0;
  overflow: hidden;
  padding-inline-start: 8px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gh-lang::before {
  content: "";
  position: absolute;
  inset-block-start: calc(50% - 1.5px);
  inset-inline-start: 0;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--dim);
}
.gh-updated { margin-inline-start: auto; }
.gh-badge-folder {
  box-sizing: border-box;
  min-height: 17px;
  padding: 0 6px;
  line-height: 15px;
  max-width: 100%;
  min-width: 0;
  white-space: nowrap;
}
.gh-badge-folder-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gh-badge-folder-ico {
  width: 13px !important;
  height: 11px !important;
  vertical-align: -1px;
  margin-right: 2px;
  flex-shrink: 0;
}
.btn-inline-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
  cursor: pointer;
  opacity: 0.7;
  flex-shrink: 0;
}
.btn-inline-remove:hover {
  opacity: 1;
  color: #ef4444;
}
.gh-batch-check {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 4;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: 1.5px solid var(--border-strong, rgba(148, 163, 184, 0.55));
  background: var(--panel, #ffffff);
  color: transparent;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}
.gh-batch-check input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.repo.gh-card.batch-selected {
  border-color: #0284c7 !important;
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.24) !important;
}
.repo.gh-card.batch-selected .gh-batch-check {
  border-color: #0284c7;
  background: #0284c7;
  color: #ffffff;
}
</style>
