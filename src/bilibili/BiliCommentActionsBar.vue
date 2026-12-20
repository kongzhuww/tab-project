<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    timeStr?: string;
    likeCount?: number;
    likeAction?: number;
    busy?: boolean;
    compact?: boolean;
  }>(),
  {
    timeStr: "",
    likeCount: 0,
    likeAction: 0,
    busy: false,
    compact: false
  }
);

const emit = defineEmits<{
  toggleLike: [];
  toggleDislike: [];
  reply: [event: MouseEvent];
}>();

const formattedLikes = computed(() => {
  const count = Number(props.likeCount || 0);
  if (count <= 0) return "";
  if (count >= 10000) return `${(count / 10000).toFixed(1).replace(/\.0$/, "")}万`;
  return String(count);
});
</script>

<template>
  <div class="bili-comment-actions-bar" :class="{ 'is-compact': compact }">
    <span v-if="timeStr" class="bili-comment-action-time">{{ timeStr }}</span>

    <button
      type="button"
      class="bili-comment-action-btn"
      :class="{ 'is-liked': likeAction === 1 }"
      :disabled="busy"
      title="点赞"
      @click.stop="emit('toggleLike')"
    >
      <svg viewBox="0 0 24 24" class="bili-comment-action-icon" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M7 10v11M2.5 10h3.2v11H2.5zM7 10l3.7-6.7a1.65 1.65 0 0 1 2.95.55c.28.68.2 1.46-.03 2.15L12.6 9h6.35a2 2 0 0 1 1.98 2.28l-1.08 7A2 2 0 0 1 17.87 20H7" />
      </svg>
      <span v-if="formattedLikes" class="bili-comment-action-num">{{ formattedLikes }}</span>
    </button>

    <button
      type="button"
      class="bili-comment-action-btn"
      :class="{ 'is-disliked': likeAction === 2 }"
      :disabled="busy"
      title="点踩"
      @click.stop="emit('toggleDislike')"
    >
      <svg viewBox="0 0 24 24" class="bili-comment-action-icon" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17 14V3M21.5 14h-3.2V3h3.2zM17 14l-3.7 6.7a1.65 1.65 0 0 1-2.95-.55 3.6 3.6 0 0 1 .03-2.15L11.4 15H5.05a2 2 0 0 1-1.98-2.28l1.08-7A2 2 0 0 1 6.13 4H17" />
      </svg>
    </button>

    <button
      type="button"
      class="bili-comment-action-btn is-reply"
      title="回复评论"
      @click.stop="emit('reply', $event)"
    >
      回复
    </button>
  </div>
</template>

<style scoped>
.bili-comment-actions-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 5px;
  font-size: 11px;
  line-height: 1.4;
  color: var(--muted, #9499a0);
  user-select: none;
  -webkit-user-select: none;
}

.bili-comment-actions-bar.is-compact {
  gap: 10px;
  margin-top: 3px;
  font-size: 10px;
}

.bili-comment-action-time {
  color: var(--dim, #9499a0);
  font-variant-numeric: tabular-nums;
}

.bili-comment-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 2px;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: inherit;
  line-height: 1.3;
  cursor: pointer;
  transition: color 0.14s ease, opacity 0.14s ease;
}

.bili-comment-action-btn:hover:not(:disabled) {
  color: #00aeec;
}

.bili-comment-action-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.bili-comment-action-btn.is-liked {
  color: #00aeec;
  font-weight: 600;
}

.bili-comment-action-btn.is-liked .bili-comment-action-icon {
  fill: rgba(0, 174, 236, 0.16);
}

.bili-comment-action-btn.is-disliked {
  color: var(--tp-status-rose);
}

.bili-comment-action-btn.is-disliked .bili-comment-action-icon {
  fill: rgba(244, 63, 94, 0.14);
}

.bili-comment-action-icon {
  width: 13.5px;
  height: 13.5px;
  flex-shrink: 0;
}

.bili-comment-actions-bar.is-compact .bili-comment-action-icon {
  width: 12px;
  height: 12px;
}

.bili-comment-action-num {
  font-variant-numeric: tabular-nums;
}
</style>
