<template>
  <TodoistTaskModalShell
    :open="Boolean(state.isOpen && video)"
    window-id="bili-video-task-modal"
    dialog-label="创建 B站 视频任务"
    badge-icon="play"
    badge-label="视频任务"
    badge-variant="bili"
    subtitle="关联当前 B站 视频"
    outside-ignore-selector=".fo-context-menu"
    :glass="modalGlass"
    :saving="isSubmitting"
    :error="error"
    :selected-project-id="selectedProjectId"
    :selected-section-id="selectedSectionId"
    :project-options="projectOptions"
    :section-options="sectionOptions"
    :loading-projects="loadingProjects"
    :loading-sections="loadingSections"
    v-model:content="content"
    v-model:description="description"
    v-model:due-date="dueDate"
    v-model:due-time="dueTime"
    content-placeholder="关于这个视频要做什么？"
    description-placeholder="记录视频亮点、时间戳或待办笔记（可选）"
    local-note="任务提交至 Todoist，并在本机与该 B站 视频双向关联。"
    @update:selected-project-id="selectedProjectId = $event"
    @update:selected-section-id="selectedSectionId = $event"
    @project-change="onProjectChange"
    @section-change="onSectionChange"
    @time-validity="timeValid = $event"
    @close="controller.close"
    @submit="submit"
  >
    <template #before-preview>
      <section v-if="loadingLinkedTasks || visibleLinkedTasks.length > 0" class="bili-linked-tasks-section">
        <div class="bili-linked-header">
          <strong>关联任务</strong>
          <button
            type="button"
            class="bili-refresh-link-btn"
            :disabled="loadingLinkedTasks"
            @click="loadLinkedTasks"
          >
            {{ loadingLinkedTasks ? "读取中…" : "刷新" }}
          </button>
        </div>
        <ul v-if="visibleLinkedTasks.length" class="bili-linked-list">
          <li v-for="entry in visibleLinkedTasks" :key="entry.id" class="bili-linked-item">
            <button
              type="button"
              class="bili-complete-circle-btn"
              title="标记为完成"
              @click="completeLinkedTask(entry)"
            >
              ○
            </button>
            <div class="bili-linked-meta">
              <span
                class="bili-linked-name"
                :title="entry.task?.content || entry.id"
                @click="openTodoistTask(entry.id)"
              >
                {{ entry.task?.content || `任务 #${entry.id}` }}
              </span>
              <small v-if="entry.task?.due?.date" class="bili-linked-due">
                📅 {{ entry.task.due.date }}
              </small>
            </div>
          </li>
        </ul>
        <p v-else-if="!loadingLinkedTasks" class="bili-no-linked">暂无未完成的关联任务</p>
      </section>
    </template>

    <template #preview>
      <div v-if="video" class="bili-video-reference">
        <img
          v-if="video.cover"
          :src="toHttpsUrl(video.cover)"
          class="bili-ref-cover"
          alt=""
          referrerpolicy="no-referrer"
        />
        <div class="bili-ref-info">
          <strong :title="video.title">{{ video.title }}</strong>
          <small>{{ video.author ? `UP主: ${video.author}` : '' }} {{ video.bvid || '' }}</small>
        </div>
      </div>
    </template>
  </TodoistTaskModalShell>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { getGlassSurfaceProps } from "../toolkit";
import { toHttpsUrl } from "../core/url-utils";
import {
  biliVideoTaskState as state,
  biliVideoTaskController as controller,
  type BiliVideoTaskTarget
} from "./video-task-store";
import {
  todoistService,
  type TodoistRawTask,
  isTodoistTaskCompleted
} from "../services/todoist.service";
import { withTodoistWrite, todoistModuleState } from "../todoist/module-state";
import { todoistTaskListController } from "../todoist/task-list-store";
import { openTodoistTask } from "../todoist/task-navigation";
import { notifications } from "../sdk/notifications";
import { attachBiliVideo } from "../todoist/bili-video-links";
import TodoistTaskModalShell from "../todoist/TodoistTaskModalShell.vue";
import { useTodoistTaskDestination } from "../todoist/useTodoistTaskDestination";

const modalGlass = getGlassSurfaceProps({ role: "modal", active: true, radius: 12 });

const content = ref("");
const description = ref("");
const dueDate = ref("");
const dueTime = ref("");
const timeValid = ref(true);
const isSubmitting = ref(false);
const error = ref("");

const {
  selectedProjectId,
  selectedSectionId,
  loadingProjects,
  loadingSections,
  projectOptions,
  sectionOptions,
  loadProjectsAndSections,
  onProjectChange,
  onSectionChange
} = useTodoistTaskDestination({
  projectStorageKey: "bili_task_last_project_id",
  fallbackProjectStorageKey: "github_task_last_project_id",
  sectionStorageKey: "bili_task_last_section_id",
  withIcons: true,
  onError: (msg) => { error.value = msg; }
});

interface BiliLinkedTaskItem {
  id: string;
  task?: TodoistRawTask;
  error?: string;
}
const linkedTasks = ref<BiliLinkedTaskItem[]>([]);
const loadingLinkedTasks = ref(false);

const video = computed(() => state.video);
const videoKey = computed(() => {
  const v = video.value;
  if (!v) return "";
  return (v.bvid || v.aid || "").toString();
});

function getLocalTasksKey(id: string): string {
  return `bili_video_tasks_v1:${id}`;
}

function readStoredTaskIds(id: string): string[] {
  if (!id) return [];
  try {
    const raw = localStorage.getItem(getLocalTasksKey(id));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(i => typeof i === "string") : [];
  } catch {
    return [];
  }
}

function saveStoredTaskId(id: string, taskId: string) {
  if (!id || !taskId) return;
  const current = readStoredTaskIds(id);
  if (!current.includes(taskId)) {
    current.unshift(taskId);
    try { localStorage.setItem(getLocalTasksKey(id), JSON.stringify(current)); } catch {}
  }
}

async function loadLinkedTasks() {
  const vk = videoKey.value;
  if (!vk) {
    linkedTasks.value = [];
    return;
  }
  const taskIds = readStoredTaskIds(vk);
  if (!taskIds.length) {
    linkedTasks.value = [];
    return;
  }

  loadingLinkedTasks.value = true;
  linkedTasks.value = taskIds.map(id => ({ id }));

  try {
    const token = await todoistService.initToken();
    if (!token) return;

    await Promise.allSettled(
      taskIds.slice(0, 8).map(async (taskId, index) => {
        try {
          const value = await todoistService.api<any>(`/tasks/${encodeURIComponent(taskId)}`);
          if (value && typeof value === "object" && String(value.id) === taskId) {
            linkedTasks.value[index] = { id: taskId, task: value as TodoistRawTask };
          }
        } catch (err: any) {
          linkedTasks.value[index] = { id: taskId, error: err?.message || "读取失败" };
        }
      })
    );
  } finally {
    loadingLinkedTasks.value = false;
  }
}

const visibleLinkedTasks = computed(() =>
  linkedTasks.value.filter(item => !item.task || !isTodoistTaskCompleted(item.task))
);

async function completeLinkedTask(entry: BiliLinkedTaskItem) {
  if (!entry.task || isSubmitting.value) return;
  const taskId = entry.id;
  try {
    await withTodoistWrite(async () => {
      await todoistService.toggleTaskCompletion(taskId, true);
      todoistService.invalidateWorkspaceSnapshots();
      if (entry.task) {
        entry.task.checked = true;
        entry.task.is_completed = true;
      }
      notifications.show({
        appName: "Todoist",
        appType: "todoist",
        title: "任务已完成",
        message: entry.task?.content || taskId,
        level: "success",
        duration: 4000
      });
      if (todoistModuleState.active) {
        void todoistTaskListController.loadWorkspace(undefined, undefined, true);
      }
    });
  } catch (err: any) {
    notifications.fetch("Todoist", `标记完成失败: ${err?.message || "网络错误"}`);
  }
}

watch(() => [state.isOpen, state.video], ([open, v]) => {
  if (open && v) {
    error.value = "";
    const targetVideo = v as BiliVideoTaskTarget;
    content.value = `观看视频: ${targetVideo.title}`;
    const authorLine = targetVideo.author ? `UP主: ${targetVideo.author}\n` : "";
    const urlLine = targetVideo.url ? `视频地址: ${targetVideo.url}\n` : "";
    description.value = `${authorLine}${urlLine}`.trim();
    dueDate.value = "";
    dueTime.value = "";
    void loadProjectsAndSections();
    void loadLinkedTasks();
  }
}, { immediate: true });

async function submit() {
  if (isSubmitting.value || !content.value.trim() || !selectedProjectId.value || !timeValid.value) return;

  const projId = selectedProjectId.value;
  const secId = selectedSectionId.value || undefined;
  const vk = videoKey.value;
  const targetVideo = video.value;

  const payload = {
    content: content.value.trim(),
    description: description.value.trim(),
    project_id: projId,
    section_id: secId,
    due_string: dueDate.value ? dueDate.value + (dueTime.value ? " " + dueTime.value : "") : undefined
  };

  isSubmitting.value = true;
  error.value = "";

  try {
    await withTodoistWrite(async () => {
      const token = await todoistService.initToken();
      if (!token) throw new Error("请先登录 Todoist");

      const created = await todoistService.createTask(payload);
      if (!created || typeof created.id !== "string") {
        throw new Error("创建任务返回异常");
      }

      if (vk) saveStoredTaskId(vk, created.id);

      if (targetVideo) {
        attachBiliVideo(created.id, {
          bvid: targetVideo.bvid || (vk.startsWith("BV") ? vk : ""),
          aid: targetVideo.aid,
          title: targetVideo.title,
          cover: targetVideo.cover,
          author: targetVideo.author,
          url: targetVideo.url || (targetVideo.bvid ? `https://www.bilibili.com/video/${targetVideo.bvid}` : "")
        });
      }

      todoistService.invalidateWorkspaceSnapshots();
      notifications.show({
        appName: "Todoist",
        appType: "todoist",
        title: "B站视频任务已创建",
        message: payload.content,
        level: "success",
        target: { type: "todoist-task", taskId: created.id },
        actionLabel: "查看任务",
        duration: 7000
      });

      if (todoistModuleState.active) {
        void todoistTaskListController.loadWorkspace(undefined, undefined, true);
      }

      void loadLinkedTasks();
      controller.close();
    });
  } catch (err: any) {
    error.value = err?.message || "创建任务失败，请检查网络或配置";
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<style scoped>
.bili-linked-tasks-section {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bili-linked-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--heading);
}

.bili-refresh-link-btn {
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}

.bili-linked-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bili-linked-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bili-complete-circle-btn {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  cursor: pointer;
  flex-shrink: 0;
}

.bili-complete-circle-btn:hover {
  color: var(--brand-success, #10b981);
}

.bili-linked-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.bili-linked-name {
  font-size: 12.5px;
  color: var(--text);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-linked-name:hover {
  color: var(--brand-accent, #0284c7);
  text-decoration: underline;
}

.bili-linked-due,
.bili-no-linked {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
}

.bili-video-reference {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.bili-ref-cover {
  width: 72px;
  height: 45px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

.bili-ref-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bili-ref-info strong {
  font-size: 12.5px;
  color: var(--heading);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bili-ref-info small {
  font-size: 11px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
