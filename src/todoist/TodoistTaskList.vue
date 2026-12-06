<template>
  <div id="todoist-workspace-body" class="todoist-workspace-body" @click="closeAllPopovers">
    <slot name="wallpaper" />
    <p v-if="state.moveError && state.moveMessage" class="todoist-move-status error" role="alert">{{ state.moveMessage }}</p>
    <p v-if="state.emptyText && state.columns.length > 0 && !state.loading" class="todoist-move-status error" role="status">{{ t('todoist.tasksRetained', { text: state.emptyText }) }}</p>

    <p v-if="state.loading && state.columns.length === 0" class="todoist-empty">{{ t('common.loading') }}</p>
    <p v-else-if="state.emptyText && state.columns.length === 0" class="todoist-empty">{{ state.emptyText }}</p>

    <div
      v-else-if="state.view === 'projects' && state.projects.length === 0"
      class="todoist-projects-empty-state"
    >
      <div class="empty-icon">📁</div>
      <h3>{{ t('todoist.emptyProjects') }}</h3>
      <p>{{ t('todoist.emptyProjectsDesc') }}</p>
      <button
        type="button"
        class="todoist-add-section-submit"
        style="padding:8px 18px; font-size:13px; cursor:pointer;"
        @click="boardModalsRef?.openCreateProjectPrompt($event)"
      >{{ t('todoist.createFirstProject') }}</button>
    </div>

    <template v-else>
      <TodoistProjectsToolbar
        v-if="state.view === 'projects' && state.projects.length"
        :projects="state.projects"
        :active-project-id="state.activeProjectId"
        :active-project="activeProject"
        @switch-project="onSwitchProject"
        @create-project="boardModalsRef?.openCreateProjectPrompt($event)"
        @rename-project="(p, ev) => boardModalsRef?.openRenameProjectPrompt(p, ev)"
        @delete-project="(p, ev) => boardModalsRef?.openDeleteProjectConfirm(p, ev)"
      />

      <div class="todoist-board">
        <section
          v-for="(col, colIndex) in state.columns"
          :key="col.sectionId || col.title || colIndex"
          class="todoist-board-column"
          :data-section-id="col.sectionId"
          :data-title="col.title"
          :data-column-index="colIndex"
        >
          <header class="todoist-board-column-head">
            <h3>
              {{ col.title }}
              <span>{{ col.tasks.length }}</span>
            </h3>
            <button
              type="button"
              class="todoist-column-more"
              :title="col.sectionId ? '板块操作（重命名／删除／移动）' : '默认板块信息'"
              @click.stop="onToggleSectionMenu(col, colIndex, $event)"
            >•••</button>
          </header>

          <button
            type="button"
            class="todoist-column-add"
            @click="openComposer(col, colIndex, $event)"
          >＋ 添加任务</button>

          <form
            v-if="activeComposerKey === getTodoistColKey(col, colIndex)"
            class="todoist-inline-add"
            @submit.prevent="submitComposer(col)"
          >
            <textarea
              v-model="composerContent"
              rows="2"
              placeholder="任务名称（Enter 创建，Shift+Enter 换行，支持粘贴图片）"
              @keydown="onComposerKeyDown($event, col)"
              @paste="onComposerPaste($event)"
            ></textarea>

            <div
              v-if="detectedComposerDate"
              class="todoist-composer-date-hint"
              :class="{ 'is-ignored': ignoreDetectedDate }"
            >
              <div class="date-hint-left">
                <span class="date-hint-icon">📅</span>
                <span class="date-hint-badge">
                  {{ detectedComposerDate.label }}{{ detectedComposerDate.time ? ' ' + detectedComposerDate.time : '' }}
                  <span class="date-hint-sub">({{ detectedComposerDate.formattedDate }})</span>
                </span>
                <span v-if="!ignoreDetectedDate" class="date-hint-preview">
                  精简任务名: <strong>{{ datePreviewTitle }}</strong>
                </span>
                <span v-else class="date-hint-preview ignored-text">
                  (已忽略日期，按纯文本创建)
                </span>
              </div>
              <button
                type="button"
                class="date-hint-toggle-btn"
                @click="ignoreDetectedDate = !ignoreDetectedDate"
              >
                {{ ignoreDetectedDate ? '↺ 恢复识别' : '× 忽略' }}
              </button>
            </div>

            <div v-if="composerPastedImages.length > 0" class="todoist-composer-images">
              <div
                v-for="(imgItem, idx) in composerPastedImages"
                :key="idx"
                class="todoist-composer-img-pill"
              >
                <img :src="imgItem.previewUrl" class="todoist-composer-img-thumb" alt="预览" />
                <span class="todoist-composer-img-name">{{ imgItem.name }}</span>
                <span v-if="imgItem.uploading" class="todoist-composer-img-status">上传中…</span>
                <button
                  type="button"
                  class="todoist-composer-img-remove"
                  title="移除此图片"
                  @click="removeComposerImage(idx)"
                >×</button>
              </div>
            </div>

            <div class="todoist-inline-actions">
              <button type="button" :disabled="isSubmittingComposer" @click="closeComposer">{{ t('common.cancel') }}</button>
              <button type="submit" class="primary" :disabled="isSubmittingComposer">{{ isSubmittingComposer ? (composerPastedImages.length ? '图片上传中…' : '添加中…') : '添加任务' }}</button>
            </div>
          </form>

          <TodoistVirtualList
            :tasks="previewTasks(col, colIndex)"
            :pinned-id="draggingTaskId || editingTaskId"
            :hidden-id="dragOverColIndex !== null ? draggingTaskId : null"
            :is-preview="isDragPreview"
            class="todoist-board-list"
            :data-group-index="colIndex"
            :class="{ 'drag-over': dragOverColIndex === colIndex }"
            @dragover.prevent="onColDragOver($event, colIndex)"
            @dragleave="onColDragLeave($event, colIndex)"
            @drop.prevent="onColDrop($event, col)"
          >
            <template #empty>
              <p v-if="col.tasks.length === 0 && dragOverColIndex !== colIndex" class="todoist-column-empty">
                暂无任务 · 可拖到这里
              </p>
            </template>

            <template #default="{ task, index: taskIdx }">
              <TodoistTaskCard
                :task="task"
                :preview="isDragPreview(task)"
                :is-editing="editingTaskId === task.id"
                :dragging-task-id="draggingTaskId"
                :drag-over-task-id="dragOverTaskId"
                :drag-after-task="dragAfterTask"
                :has-drag-over-col="dragOverColIndex !== null"
                :moving-task-id="state.movingTaskId"
                :board-loading="state.loading"
                :move-needs-refresh="state.moveNeedsRefresh"
                :card-title="getCardTitle()"
                :repo-links-version="repoLinksVersion"
                @dragstart="onTaskDragStart($event, task, col, taskIdx)"
                @dragend="onTaskDragEnd"
                @dragover="onTaskDragOver($event, task, col, taskIdx)"
                @drop="onTaskDrop($event, task, col, taskIdx)"
                @contextmenu="openTaskContextMenu(task, col, $event)"
                @toggle-check="onToggleCheck(task, col)"
                @start-edit="editingTaskId = task.id"
                @finish-edit="(save, newText) => finishEditing(task, save, newText)"
              />
            </template>
          </TodoistVirtualList>
        </section>

        <div
          v-if="state.view === 'inbox' || state.view === 'projects'"
          class="todoist-board-add-column"
        >
          <button
            v-if="!state.addingSection"
            type="button"
            class="todoist-board-add-column-btn"
            @click="state.addingSection = true"
          ><span aria-hidden="true">＋</span><span>添加板块</span></button>
          <div v-else class="todoist-add-section-form">
            <input
              v-model="newSectionName"
              type="text"
              class="todoist-add-section-input"
              placeholder="板块名称…"
              autofocus
              @keydown="onImeEnter($event, submitAddSection)"
              @keydown.esc="cancelAddSection"
            />
            <div class="todoist-add-section-actions">
              <button
                type="button"
                class="todoist-add-section-submit"
                @click="submitAddSection"
              >添加板块</button>
              <button
                type="button"
                class="todoist-add-section-cancel"
                @click="cancelAddSection"
              >{{ t('common.cancel') }}</button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <TodoistSectionMenu
      ref="sectionMenuRef"
      @rename-section="(col, trigger) => boardModalsRef?.openRenameSectionPrompt(col, trigger)"
      @delete-section="(col, trigger) => boardModalsRef?.openDeleteSectionConfirm(col, trigger)"
    />

    <TodoistTaskContextMenu
      ref="taskMenuRef"
      @delete-task="(task, pos) => boardModalsRef?.openDeleteTaskConfirm(task, pos)"
    />

    <TodoistBoardModals ref="boardModalsRef" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { useTodoistBoardDrag } from "./useTodoistBoardDrag";
import { getTodoistColKey, useTodoistTaskComposer } from "./useTodoistTaskComposer";
import TodoistVirtualList from "./TodoistVirtualList.vue";
import TodoistProjectsToolbar from "./TodoistProjectsToolbar.vue";
import TodoistTaskCard from "./TodoistTaskCard.vue";
import TodoistSectionMenu from "./TodoistSectionMenu.vue";
import TodoistTaskContextMenu from "./TodoistTaskContextMenu.vue";
import TodoistBoardModals from "./TodoistBoardModals.vue";
import { todoistModuleState } from "./module-state";
import {
  todoistTaskListState,
  todoistTaskListController,
  type TodoistColumnItem,
  type TodoistTaskItem,
} from "./task-list-store";
import { todoistService } from "../services/todoist.service";
import { t } from "../i18n";

const props = withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false });
const state = todoistTaskListState;

const repoLinksVersion = ref(0);
function onRepoLinksChanged() {
  repoLinksVersion.value++;
}

const newSectionName = ref("");
const editingTaskId = ref<string | null>(null);

const sectionMenuRef = ref<InstanceType<typeof TodoistSectionMenu> | null>(null);
const taskMenuRef = ref<InstanceType<typeof TodoistTaskContextMenu> | null>(null);
const boardModalsRef = ref<InstanceType<typeof TodoistBoardModals> | null>(null);

const {
  activeComposerKey,
  composerContent,
  ignoreDetectedDate,
  detectedComposerDate,
  datePreviewTitle,
  composerPastedImages,
  isSubmittingComposer,
  openComposer,
  closeComposer,
  clearComposerDraft,
  onComposerPaste,
  removeComposerImage,
  submitComposer,
  onComposerKeyDown,
} = useTodoistTaskComposer();

const activeProject = computed(() => {
  if (state.view !== "projects") return null;
  return state.projects.find((p) => String(p.id) === String(state.activeProjectId)) || state.projects[0] || null;
});

function getCardTitle() {
  return `${state.view === "inbox" ? "拖动卡片实时调整顺序，或移动到其他版块" : "拖动卡片实时调整当前分组内顺序"}；按住Alt可使用原生外部拖动；双击改标题，右键打开详情`;
}

function closeAllPopovers() {
  sectionMenuRef.value?.close();
  taskMenuRef.value?.close();
}

const {
  draggingTaskId, dragOverColIndex, dragOverTaskId, dragAfterTask,
  isDragPreview, previewTasks, onTaskDragStart, onTaskDragEnd,
  onColDragOver, onColDragLeave, onTaskDragOver, onTaskDrop, onColDrop,
} = useTodoistBoardDrag({
  state,
  allowResourceDrag: () => props.embedded,
  isActive: () => todoistModuleState.active,
  editingTaskId: () => editingTaskId.value,
  closePopovers: closeAllPopovers,
  moveTask: (id, target, before) => todoistTaskListController.moveTask(id, target, before),
  dropLabel: (task, label) => {
    if (!task.labels) task.labels = [];
    if (!task.labels.includes(label)) {
      task.labels.push(label);
      if (todoistService.getToken()) {
        void todoistService.updateTask(task.id, { labels: task.labels });
      }
    }
  },
});

function onToggleCheck(task: TodoistTaskItem, col: TodoistColumnItem) {
  todoistTaskListController.dispatch("toggle-task", { task, group: col });
}

function finishEditing(task: TodoistTaskItem, save: boolean, newText: string) {
  if (editingTaskId.value !== task.id) return;
  editingTaskId.value = null;
  if (save && newText && newText !== task.content) {
    task.content = newText;
    todoistTaskListController.dispatch("update-task-title", {
      taskId: task.id,
      content: newText,
      task,
      newContent: newText,
    });
  }
}

function submitAddSection() {
  const name = newSectionName.value.trim();
  if (!name) return;
  const col = state.columns.find((c) => c.projectId);
  const projectId = col?.projectId || state.activeProjectId || undefined;
  todoistTaskListController.dispatch("add-section-submit", { name, projectId });
  cancelAddSection();
}

function cancelAddSection() {
  state.addingSection = false;
  newSectionName.value = "";
}

function onToggleSectionMenu(col: TodoistColumnItem, colIndex: number, event: MouseEvent) {
  taskMenuRef.value?.close();
  sectionMenuRef.value?.toggle(col, colIndex, event);
}

function openTaskContextMenu(task: TodoistTaskItem, col: TodoistColumnItem, event: MouseEvent) {
  sectionMenuRef.value?.close();
  taskMenuRef.value?.open(task, col, event);
}

if ((window as any).LogicWeaverTodoistTaskList) {
  (window as any).LogicWeaverTodoistTaskList.openTaskMenu = function(task: any, col: any, event: MouseEvent) {
    openTaskContextMenu(task, col, event);
  };
}

function onSwitchProject(projectId: string) {
  todoistTaskListController.dispatch("switch-project", projectId);
}

function handleGlobalKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    boardModalsRef.value?.handleEscape();
    closeAllPopovers();
  }
}

function handleGlobalPointerDown(e: PointerEvent) {
  const target = e.target as HTMLElement;
  if (target) boardModalsRef.value?.handleOutsidePointerDown(target);
}

watch(() => todoistModuleState.active, active => {
  document.removeEventListener("keydown", handleGlobalKeydown);
  window.removeEventListener("pointerdown", handleGlobalPointerDown);
  if (active) {
    document.addEventListener("keydown", handleGlobalKeydown);
    window.addEventListener("pointerdown", handleGlobalPointerDown);
  }
}, { immediate: true, flush: "sync" });

onMounted(() => {
  window.addEventListener("storage", onRepoLinksChanged);
  window.addEventListener("todoist-repository-links-changed", onRepoLinksChanged);
  window.addEventListener("todoist-bili-links-changed", onRepoLinksChanged);
  window.addEventListener("todoist-web-links-changed", onRepoLinksChanged);
});

onUnmounted(() => {
  window.removeEventListener("storage", onRepoLinksChanged);
  window.removeEventListener("todoist-repository-links-changed", onRepoLinksChanged);
  window.removeEventListener("todoist-bili-links-changed", onRepoLinksChanged);
  window.removeEventListener("todoist-web-links-changed", onRepoLinksChanged);
  document.removeEventListener("keydown", handleGlobalKeydown);
  window.removeEventListener("pointerdown", handleGlobalPointerDown);
  clearComposerDraft();
});
</script>

<style scoped>
.todoist-board-list { position: relative; }
.todoist-board-list.drag-over {
  background: color-mix(in srgb, var(--primary) 5%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 35%, transparent);
}
:deep(.todoist-board-task.todoist-task-motion-move),
.todoist-task-motion-enter-active, .todoist-task-motion-leave-active {
  transition: transform .14s ease-out, opacity .14s ease-out;
}
.todoist-task-motion-enter-from { opacity: .55; transform: translateY(4px); }
.todoist-task-motion-leave-to { opacity: 0; }
.todoist-task-motion-leave-active { position: absolute; left: 2px; right: 2px; pointer-events: none; }
@media (prefers-reduced-motion: reduce) {
  :deep(.todoist-board-task.todoist-task-motion-move),
  .todoist-task-motion-enter-active, .todoist-task-motion-leave-active { transition: none !important; }
}
.todoist-move-status.error { margin: 0 0 6px 0; padding: 4px 12px; color: var(--text); border-left: 3px solid var(--primary); font-size: 13px; line-height: 18px; }
.todoist-board-add-column-btn {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 10px 14px;
  border: 1px dashed var(--border, #c9cdd2);
  border-radius: 10px;
  background: transparent;
  color: var(--dim, #6b7280);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.todoist-board-add-column-btn:hover {
  color: var(--text, #252b34);
  border-style: solid;
  background: var(--surface-hover, rgba(127,127,127,.08));
}
.todoist-board-add-column-btn:focus-visible {
  outline: 2px solid var(--accent, #3b82f6);
  outline-offset: 2px;
}
.todoist-board-add-column-btn > span:first-child { font-size: 18px; line-height: 1; }
.todoist-composer-images {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 6px 0 8px;
}
.todoist-composer-img-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--panel-hover, rgba(0, 0, 0, 0.05));
  border: 1px solid var(--border, rgba(0, 0, 0, 0.1));
  font-size: 12px;
  color: var(--text, #333);
}
.todoist-composer-img-thumb {
  width: 24px;
  height: 24px;
  object-fit: cover;
  border-radius: 4px;
}
.todoist-composer-img-name {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.todoist-composer-img-status {
  font-size: 11px;
  color: var(--accent, #db4035);
}
.todoist-composer-img-remove {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0 2px;
  font-size: 14px;
  color: var(--muted, #888);
  display: flex;
  align-items: center;
  justify-content: center;
}
.todoist-composer-img-remove:hover {
  color: var(--accent, #db4035);
}
.todoist-composer-date-hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 8px;
  margin: 6px 0;
  background: var(--surface, #ffffff);
  border: 1px solid var(--border, rgba(0, 0, 0, 0.08));
  border-radius: 6px;
  font-size: 11px;
  color: var(--text, #334155);
}
.todoist-composer-date-hint.is-ignored {
  opacity: 0.6;
  background: transparent;
  border-style: dashed;
}
.date-hint-left {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.date-hint-icon {
  font-size: 12px;
}
.date-hint-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  background: rgba(2, 132, 199, 0.12);
  color: #0284c7;
  border-radius: 4px;
  font-weight: 600;
  font-size: 11px;
}
.date-hint-sub {
  font-weight: normal;
  opacity: 0.8;
  font-size: 10px;
}
.date-hint-preview {
  color: var(--muted, #64748b);
  font-size: 11px;
}
.date-hint-preview strong {
  color: var(--heading, #0f172a);
}
.date-hint-preview.ignored-text {
  font-style: italic;
  color: var(--muted, #94a3b8);
}
.date-hint-toggle-btn {
  background: transparent;
  border: none;
  color: var(--muted, #64748b);
  cursor: pointer;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  transition: all 0.15s;
}
.date-hint-toggle-btn:hover {
  background: var(--panel-hover, rgba(0, 0, 0, 0.05));
  color: var(--heading, #0f172a);
}
</style>
