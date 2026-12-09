<script setup lang="ts">
import type { GitHubRawRepo } from '../services/github.service';
import { formatStarDate } from './github-stars-helpers';

defineProps<{
  repo: GitHubRawRepo;
  listName: string | null;
  shelfCard?: boolean;
  isDragging?: boolean;
  isJustMoved?: boolean;
}>();

const emit = defineEmits<{
  'open-detail': [repo: GitHubRawRepo];
  'drag-start': [event: DragEvent, repo: GitHubRawRepo, fromList: string | null];
  'drag-end': [];
  'context-menu': [event: MouseEvent, repo: GitHubRawRepo, fromList: string | null];
  'remove-from-list': [fullName: string, listName: string];
}>();
</script>

<template>
  <article
    class="repo gh-card"
    :class="{ 'shelf-card': shelfCard, 'card-dragging': isDragging, 'card-just-moved': isJustMoved }"
    :data-repo-full-name="repo.full_name"
    draggable="true"
    @click="emit('open-detail', repo)"
    @dragstart="emit('drag-start', $event, repo, listName)"
    @dragend="emit('drag-end')"
    @contextmenu="emit('context-menu', $event, repo, listName)"
  >
    <button
      class="fo-card-more"
      type="button"
      aria-label="更多操作"
      title="更多操作"
      @click.stop="emit('context-menu', $event, repo, listName)"
    >⋮</button>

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
        <span v-if="!listName" class="gh-badge-folder uncat">＋ 未分类</span>
        <span v-else class="gh-badge-folder" :title="'属于列表: ' + listName">
          <i class="fo-folder-icon gh-badge-folder-ico" aria-hidden="true"></i>
          {{ listName }}
          <span
            class="btn-inline-remove"
            title="从该列表中移出"
            role="button"
            tabindex="0"
            @click.stop="emit('remove-from-list', repo.full_name, listName)"
          >×</span>
        </span>

        <!-- 折叠的 Topics 标签：最多展示前 2 个，超出显示 +N，绝对不撑大卡片 -->
        <template v-if="repo.topics && repo.topics.length">
          <span
            v-for="t in repo.topics.slice(0, 2)"
            :key="t"
            class="gh-badge-topic-chip"
            :title="'Topic: ' + t"
          >
            #{{ t }}
          </span>
          <span
            v-if="repo.topics.length > 2"
            class="gh-badge-topic-chip more"
            :title="repo.topics.slice(2).map((t: string) => '#' + t).join(' ')"
          >
            +{{ repo.topics.length - 2 }}
          </span>
        </template>
      </div>

      <p class="desc" :title="repo.description || ''">
        {{ repo.description || "暂无描述" }}
      </p>
    </div>

    <!-- 底栏元数据 -->
    <div class="meta">
      <span class="gh-stars">★ {{ repo.stargazers_count }}</span>
      <span v-if="repo.language" class="gh-lang">{{ repo.language }}</span>
      <span class="gh-updated">更新 {{ formatStarDate(repo.updated_at) }}</span>
    </div>
  </article>
</template>

<style scoped>
.gh-badge-folder-ico {
  width: 13px !important;
  height: 11px !important;
  vertical-align: -1px;
  margin-right: 2px;
}
.gh-badge-topic-chip {
  font-size: 10px;
  background: var(--panel, rgba(0, 0, 0, 0.04));
  color: var(--muted, #64748b);
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--border, rgba(0, 0, 0, 0.06));
  line-height: 1.3;
}
.gh-badge-topic-chip.more {
  background: rgba(2, 132, 199, 0.08);
  color: #0284c7;
  font-weight: 600;
  cursor: help;
}
.btn-inline-remove {
  font-size: 13px;
  font-weight: bold;
  margin-left: 4px;
  cursor: pointer;
  opacity: 0.7;
}
.btn-inline-remove:hover {
  opacity: 1;
  color: #ef4444;
}
</style>
