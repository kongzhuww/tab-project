<template>
  <article
    class="todoist-board-task"
    :class="{
      completed: task.completed,
      'has-custom-color': !!task.customColorHex,
      editing: isEditing,
      'dragging-task': !preview && draggingTaskId === task.id,
      'drop-before': dragOverTaskId === task.id && !dragAfterTask,
      'drop-after': dragOverTaskId === task.id && dragAfterTask,
      'saving-position': movingTaskId === task.id,
      'todoist-task-preview': preview,
      'drag-origin-hidden': draggingTaskId === task.id && !preview && hasDragOverCol
    }"
    :style="task.customColorHex ? { '--task-custom-color': task.customColorHex } : {}"
    :data-task-id="preview ? undefined : task.id"
    :aria-hidden="preview || undefined"
    :tabindex="preview ? -1 : 0"
    :title="cardTitle"
    :draggable="!preview && !task.completed && !boardLoading && !movingTaskId && !moveNeedsRefresh && !isEditing && !task.id.startsWith('optimistic-')"
    @dragstart="$emit('dragstart', $event); dragTask($event, task)"
    @dragend="$emit('dragend')"
    @dragover.stop.prevent="$emit('dragover', $event)"
    @drop.stop.prevent="$emit('drop', $event)"
    @dblclick="onCardDblClick($event)"
    @click="onCardClick($event)"
    @contextmenu.prevent.stop="$emit('contextmenu', $event)"
  >
    <button
      type="button"
      class="todoist-board-check"
      :class="{ checked: task.completed }"
      :disabled="preview || movingTaskId === task.id"
      :title="task.completed ? '撤销完成' : '完成任务'"
      :aria-label="(task.completed ? '撤销完成：' : '完成：') + task.content"
      @click.stop="$emit('toggle-check')"
    ></button>

    <div class="todoist-board-task-main">
      <span v-if="movingTaskId === task.id" class="todoist-position-pending" role="status">保存中</span>

      <div v-if="repos.length" class="todoist-card-repo-strip">
        <button
          v-for="repo in repos"
          :key="repo.fullName"
          type="button"
          class="todoist-card-repo-btn"
          :title="'关联 GitHub 仓库：' + repo.fullName + ' · 点击在插件内查看详情'"
          @click.stop="openGitHubRepo(repo.fullName)"
        >
          <span class="repo-badge-icon">🐙</span>
          <span class="repo-badge-name">{{ repo.fullName }}</span>
        </button>
      </div>

      <div v-if="videos.length" class="todoist-card-repo-strip bili-strip">
        <button
          v-for="v in videos"
          :key="v.bvid"
          type="button"
          class="todoist-card-repo-btn bili-btn"
          :title="'关联 B站 视频：' + v.title + ' · 点击立即播放'"
          @click.stop="openBiliVideo(v)"
        >
          <span class="repo-badge-icon">📺</span>
          <span class="repo-badge-name">{{ v.title }}</span>
        </button>
      </div>

      <div v-if="webSites.length" class="todoist-card-repo-strip web-strip">
        <button
          v-for="s in webSites"
          :key="s.url"
          type="button"
          class="todoist-card-repo-btn web-btn"
          :title="'关联网页：' + (s.title || s.url) + ' · 点击直接打开'"
          @click.stop="openTaskWebSite(s.url)"
        >
          <span class="repo-badge-icon">🌐</span>
          <span class="repo-badge-name">{{ s.title || s.url }}</span>
        </button>
      </div>

      <textarea
        v-if="isEditing"
        ref="editingInputRef"
        v-model="editingText"
        class="todoist-task-editor"
        rows="2"
        aria-label="编辑任务名称"
        @keydown="onEditorKeyDown($event)"
        @blur="finishEditing(true)"
        @click.stop
      ></textarea>

      <p v-else class="todoist-board-task-title todoist-task-content">{{ task.content || "未命名任务" }}</p>

      <p v-if="cleanDesc" class="todoist-board-task-description">{{ cleanDesc }}</p>

      <div v-if="hasMeta" class="todoist-board-task-meta">
        <span
          v-if="task.startDate && !task.dueDate"
          class="todoist-board-due start-only"
          :title="`开始时间：${task.startDate}`"
        >
          🛫 自 {{ formatMonthDayTime(task.startDate) }} 起
        </span>
        <span
          v-else-if="task.startDate && task.dueDate"
          class="todoist-board-due date-range"
          :title="`时间区间：${task.startDate} 至 ${task.dueDate}`"
        >
          ⏱ {{ formatMonthDayTime(task.startDate) }} ~ {{ formatMonthDayTime(task.dueDate) }}
        </span>
        <span
          v-else-if="task.dueText"
          class="todoist-board-due"
          :class="{ recurring: task.isRecurring }"
          :title="task.isRecurring ? `循环任务：${task.dueString || task.dueText}` : undefined"
        >{{ task.isRecurring ? '↻ ' : '▣ ' }}{{ task.dueText }}</span>
        <span
          v-for="lbl in (task.labels || []).slice(0, 3)"
          :key="lbl"
          class="todoist-board-label"
        >◇ {{ lbl }}</span>
        <span
          v-if="task.timedDeadlineText"
          class="todoist-board-timer"
          :title="(task.timedDurationMinutes || 0) + '分钟时间限制'"
        >⏱ {{ task.timedDeadlineText }}</span>
        <span
          v-if="task.extraCountText"
          class="todoist-board-extra"
        >{{ task.extraCountText }}</span>
      </div>

      <div
        v-if="displayThumb"
        class="todoist-card-thumb-wrap"
        :title="thumbFailed ? '点击重新加载图片' : '点击在小窗查看大图'"
        @click.stop="thumbFailed ? retryCardImage() : openCardImage(displayThumb)"
      >
        <div v-if="thumbFailed" class="todoist-card-thumb-fallback">图片加载失败 · 点击重试</div>
        <img
          v-else
          :key="`${displayThumb}#${thumbRetryKey}`"
          :src="displayThumb"
          class="todoist-card-thumb"
          alt="任务照片"
          loading="lazy"
          referrerpolicy="no-referrer"
          @load="onThumbLoad"
          @error="onThumbError"
        />
        <span class="todoist-card-img-badge">🖼️ 附件照片</span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { dragTask } from '../layout/hanging-rail';
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { isImeKey } from "./task-keyboard";
import type { TodoistTaskItem } from "./task-list-store";
import { todoistInspectorController } from "./inspector-store";
import { todoistService } from "../services/todoist.service";
import { images } from "../sdk/images";
import { formatMonthDayTime } from "./task-date-helper";
import { getTaskRepositoryLinks } from "./repository-links";
import { getTaskBiliVideoLinks, type BiliVideoLink } from "./bili-video-links";
import { getTaskWebSiteLinks } from "./web-site-links";
import { githubRepoDetailController } from "../github/repo-detail-store";
import { biliMiniPlayerController } from "../bilibili/mini-player-store";

const props = defineProps<{
  task: TodoistTaskItem;
  preview: boolean;
  isEditing: boolean;
  draggingTaskId: string | null;
  dragOverTaskId: string | null;
  dragAfterTask: boolean;
  hasDragOverCol: boolean;
  movingTaskId: string | null;
  boardLoading: boolean;
  moveNeedsRefresh: boolean;
  cardTitle: string;
  repoLinksVersion: number;
}>();

const emit = defineEmits<{
  dragstart: [event: DragEvent];
  dragend: [];
  dragover: [event: DragEvent];
  drop: [event: DragEvent];
  contextmenu: [event: MouseEvent];
  "toggle-check": [];
  "start-edit": [];
  "finish-edit": [save: boolean, newText: string];
}>();

const editingInputRef = ref<HTMLTextAreaElement | null>(null);
const editingText = ref("");

watch(
  () => props.isEditing,
  (editing) => {
    if (!editing) return;
    editingText.value = props.task.content;
    void nextTick(() => {
      if (editingInputRef.value) {
        editingInputRef.value.focus();
        editingInputRef.value.select();
      }
    });
  },
  { immediate: true }
);

const parsedDescription = computed(() => {
  const source = props.task.description || props.task._taskRaw?.description || "";
  const thumb = source.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1] || null;
  return {
    thumb,
    text: source.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim(),
  };
});

const cleanDesc = computed(() => parsedDescription.value.text);
const thumb = computed(() => parsedDescription.value.thumb);

const repos = computed(() => {
  void props.repoLinksVersion;
  return getTaskRepositoryLinks(props.task.id, props.task.description);
});
const videos = computed(() => {
  void props.repoLinksVersion;
  return getTaskBiliVideoLinks(props.task.id, props.task.description, props.task.content);
});
const webSites = computed(() => {
  void props.repoLinksVersion;
  return getTaskWebSiteLinks(props.task.id, props.task.description, props.task.content);
});

const hasMeta = computed(() =>
  Boolean(
    props.task.startDate ||
    props.task.dueText ||
    (props.task.labels && props.task.labels.length > 0) ||
    props.task.timedDeadlineText ||
    props.task.extraCountText
  )
);

function onCardDblClick(event: MouseEvent) {
  if (props.task.completed) return;
  const target = event.target as HTMLElement;
  if (target && target.closest("button,input,textarea,select,a")) return;
  if (props.movingTaskId === props.task.id) return;
  emit("start-edit");
}

function finishEditing(save: boolean) {
  if (!props.isEditing) return;
  emit("finish-edit", save, editingText.value.trim());
}

function onEditorKeyDown(event: KeyboardEvent) {
  if (isImeKey(event)) return;
  if (event.key === "Enter") {
    if (!event.shiftKey) {
      event.preventDefault();
      finishEditing(true);
    }
  } else if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    finishEditing(false);
  }
}

function onCardClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (target?.closest(".todoist-board-check, .todoist-task-actions, textarea, input, button")) return;
  void todoistInspectorController.openTask(props.task.id, props.task);
}

const thumbRetryCount = ref(0);
const thumbRetryKey = ref(0);
const thumbFailed = ref(false);
const refreshedThumbUrl = ref<string | null>(null);
let thumbRefreshAttempted = false;
let thumbRetryTimer: ReturnType<typeof setTimeout> | null = null;

const displayThumb = computed(() => refreshedThumbUrl.value || thumb.value);

function clearThumbRetryTimer() {
  if (thumbRetryTimer) {
    clearTimeout(thumbRetryTimer);
    thumbRetryTimer = null;
  }
}

watch(thumb, () => {
  clearThumbRetryTimer();
  thumbRetryCount.value = 0;
  thumbFailed.value = false;
  refreshedThumbUrl.value = null;
  thumbRefreshAttempted = false;
  thumbRetryKey.value += 1;
});

function onThumbLoad() {
  clearThumbRetryTimer();
  thumbRetryCount.value = 0;
  thumbFailed.value = false;
}

async function tryRefreshExpiredThumb(): Promise<boolean> {
  if (thumbRefreshAttempted || !props.task.id) return false;
  thumbRefreshAttempted = true;
  try {
    const comments = await todoistService.getComments(String(props.task.id));
    if (!Array.isArray(comments)) return false;
    for (const c of comments) {
      const attUrl = String((c as any)?.file_attachment?.file_url || (c as any)?.attachment?.file_url || "").trim();
      if (attUrl && attUrl !== displayThumb.value) {
        refreshedThumbUrl.value = attUrl;
        thumbRetryCount.value = 0;
        thumbFailed.value = false;
        thumbRetryKey.value += 1;
        return true;
      }
    }
  } catch {
    // 单任务评论刷新失败时保持降级占位
  }
  return false;
}

function onThumbError() {
  clearThumbRetryTimer();
  if (thumbRetryCount.value === 0) {
    thumbRetryCount.value = 1;
    thumbRetryTimer = setTimeout(() => {
      void tryRefreshExpiredThumb().then((refreshed) => {
        if (!refreshed) thumbRetryKey.value += 1;
      });
    }, 500);
    return;
  }
  if (thumbRetryCount.value < 2) {
    thumbRetryCount.value += 1;
    thumbRetryTimer = setTimeout(() => {
      thumbRetryKey.value += 1;
    }, 1800);
    return;
  }
  thumbFailed.value = true;
}

function retryCardImage() {
  clearThumbRetryTimer();
  thumbRetryCount.value = 0;
  thumbRefreshAttempted = false;
  thumbFailed.value = false;
  void tryRefreshExpiredThumb().then((refreshed) => {
    if (!refreshed) thumbRetryKey.value += 1;
  });
}

onUnmounted(clearThumbRetryTimer);

function openCardImage(url: string) {
  if (url) images.open({ source: url, title: props.task.content || "任务照片" });
}

function openTaskWebSite(url: string) {
  if (url) window.open(url, "_blank", "noopener,noreferrer");
}

function openBiliVideo(v: BiliVideoLink) {
  biliMiniPlayerController.openVideo({
    bvid: v.bvid,
    aid: v.aid ? String(v.aid) : undefined,
    title: v.title,
    author: v.author,
    cover: v.cover,
    url: v.url,
  });
}

function openGitHubRepo(fullName: string) {
  githubRepoDetailController.open(fullName);
}
</script>

<style scoped>
.todoist-card-repo-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 5px;
}
.todoist-card-repo-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--heading);
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
  box-sizing: border-box;
}
.todoist-card-repo-btn.bili-btn:hover {
  background: rgba(2, 132, 199, 0.08);
  color: var(--brand-accent);
  border-color: var(--brand-accent);
}
.todoist-card-repo-btn .repo-badge-icon {
  font-size: 11.5px;
  line-height: 1;
  flex-shrink: 0;
}
.todoist-card-repo-btn .repo-badge-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1 1 auto;
}
.todoist-card-repo-btn.web-btn {
  background: rgba(14, 165, 233, 0.08);
  border-color: rgba(14, 165, 233, 0.2);
  color: var(--brand-accent);
}
.todoist-card-repo-btn.web-btn:hover {
  background: rgba(14, 165, 233, 0.16);
  border-color: var(--brand-accent);
}
.todoist-board-task.dragging-task { opacity: 1; border-style: dashed; transform: none; transition: none; }
.todoist-board-task.drop-before::before, .todoist-board-task.drop-after::after {
  content: ""; position: absolute; left: 0; right: 0; height: 2px;
  border-radius: 2px; background: var(--primary); pointer-events: none;
}
.todoist-board-task.drop-before::before { top: 0; }
.todoist-board-task.drop-after::after { bottom: 0; }
.todoist-board-task.saving-position { border-color: var(--primary); }
.todoist-board-task.todoist-task-preview {
  opacity: .65; border: 1px dashed var(--primary); background: var(--panel);
  pointer-events: none; content-visibility: visible;
}
.todoist-board-task.drag-origin-hidden {
  height: 0; min-height: 0; padding: 0; margin: 0; border-width: 0;
  overflow: hidden; opacity: 0; pointer-events: none; contain-intrinsic-size: 0 0;
}
.todoist-position-pending {
  float: right; margin-left: 6px; color: var(--muted); font-size: 10px; line-height: 16px;
}
.todoist-card-thumb-wrap {
  margin: 6px 0 4px;
  position: relative;
  border-radius: 6px;
  overflow: hidden;
  max-height: 100px;
  border: 1px solid var(--border);
  background: var(--surface-hover);
}
.todoist-card-thumb {
  width: 100%;
  height: 90px;
  object-fit: cover;
  display: block;
}
.todoist-card-thumb-fallback {
  height: 90px;
  display: grid;
  place-items: center;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.todoist-card-img-badge {
  position: absolute;
  bottom: 4px;
  right: 4px;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}
</style>
