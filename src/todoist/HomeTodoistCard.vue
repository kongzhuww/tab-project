<script setup lang="ts">
import { dragTask } from '../layout/hanging-rail';
import { computed, onMounted, onUnmounted, ref } from "vue";
import { todoistTaskListController, todoistTaskListState } from "./task-list-store";
import { clockState } from "../clock/store";
import { openWidgetWorkspace } from "../launcher/open-widget-workspace";
import { getHomeWidgetFontFamily } from "../modules/widget-font-store";
import { getWidgetSkin } from "../modules/widget-skin-store";
import { attachNestedWheelScroll, getGlassSurfaceProps } from "../toolkit";

const todoGlass = getGlassSurfaceProps({ active: true, blur: 22, saturate: 165, radius: 18 });
const todoTypographyStyle = computed(() => ({
  ...todoGlass.style,
  fontFamily: getHomeWidgetFontFamily("home-todo"),
  ...(clockState.bottom.isCustomColor ? { color: clockState.bottom.colorHex } : {}),
}));

const viewLabel = computed(() => {
  if (todoistTaskListState.view === "projects") {
    return todoistTaskListState.activeProjectName || "项目";
  }
  if (todoistTaskListState.view === "today") return "今天";
  return "收件箱";
});

const sectionsRef = ref<HTMLElement | null>(null);
let detachWheel: (() => void) | null = null;

function toggleTask(taskId: string): void {
  todoistTaskListController.dispatch("toggle-task", { taskId });
}

onMounted(() => {
  if (todoistTaskListState.columns.length === 0 && !todoistTaskListState.loading) {
    void todoistTaskListController.loadWorkspace(undefined, undefined, false, true);
  }
  if (sectionsRef.value) {
    detachWheel = attachNestedWheelScroll(sectionsRef.value, { priority: "vertical", speed: 0.45 });
  }
});

onUnmounted(() => {
  detachWheel?.();
  detachWheel = null;
});
</script>

<template>
  <section
    class="launcher-group launcher-todoist-home"
    :class="todoGlass.class"
    :data-widget-skin="getWidgetSkin('home-todo')"
    :style="todoTypographyStyle"
    aria-label="Todoist"
    tabindex="0"
    @click="openWidgetWorkspace($event, 'todoist')"
    @keydown.enter.self="openWidgetWorkspace($event, 'todoist')"
  >
    <header class="card-head todoist-home-head">
      <span class="bar todoist-red"></span>
      <strong class="title">Todoist</strong>
      <span class="todoist-home-view-badge">{{ viewLabel }}</span>
    </header>

    <div ref="sectionsRef" class="todoist-home-board-sections">
      <p v-if="todoistTaskListState.loading && !todoistTaskListState.columns.length" class="muted small todoist-home-status">
        正在加载任务...
      </p>
      <p v-else-if="todoistTaskListState.accountConfigured === false && !todoistTaskListState.columns.length" class="muted small todoist-home-status">
        未配置 Todoist 账号，请在 Todoist 面板中完成登录
      </p>
      <p v-else-if="!todoistTaskListState.columns.length" class="muted small todoist-home-status">
        {{ todoistTaskListState.emptyText || "当前板块暂无任务" }}
      </p>

      <div
        v-for="col in todoistTaskListState.columns"
        v-else
        :key="col.sectionId || col.title"
        class="todoist-home-col"
      >
        <div class="todoist-home-col-head">
          <span class="todoist-home-col-title">{{ col.title }}</span>
          <span class="todoist-home-col-count">{{ col.tasks.length }}</span>
        </div>

        <ul class="todoist-home-tasks">
          <li v-if="!col.tasks.length" class="todoist-home-col-empty">暂无任务</li>
          <li
            v-for="task in col.tasks"
            :key="task.id"
            class="todoist-home-task"
            :draggable="!task.completed && !task.id.startsWith('optimistic-')"
            @dragstart.stop="dragTask($event, task)"
            :class="{ completed: task.completed }"
          >
            <button
              type="button"
              class="todoist-home-check"
              :aria-label="`完成任务：${task.content}`"
              @click.stop="toggleTask(task.id)"
            >
              <span class="todoist-home-check-dot"></span>
            </button>
            <div class="todoist-home-task-body">
              <span class="todoist-home-task-title">{{ task.content }}</span>
              <span v-if="task.dueText" class="todoist-home-task-due" :class="{ overdue: task.isOverdue }">
                {{ task.dueText }}
              </span>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.launcher-todoist-home {
  cursor: pointer;
  width: 100%;
  height: 100%;
  min-height: 0;
  min-width: 0;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 18px;
  transform: translateZ(0);
  contain: paint;
}

.todoist-home-head {
  flex: none;
  height: 34px;
  min-height: 34px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
  padding: 0 2px 6px;
  border-bottom: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}

.todoist-home-head .title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.2px;
  color: inherit;
}

.todoist-home-view-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 9%, transparent);
  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  color: inherit;
  opacity: 0.85;
}

.todoist-home-board-sections {
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: row;
  align-items: stretch;
  gap: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 4px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, currentColor 24%, transparent) transparent;
}

.todoist-home-board-sections::-webkit-scrollbar {
  height: 6px;
}

.todoist-home-board-sections::-webkit-scrollbar-track {
  background: transparent;
}

.todoist-home-board-sections::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 22%, transparent);
}

.todoist-home-board-sections::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, currentColor 38%, transparent);
}

.todoist-home-status {
  margin: auto;
  text-align: center;
  color: inherit;
  opacity: 0.72;
}

.todoist-home-col {
  flex: 1 0 210px;
  min-width: 200px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 8px 9px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
}

.todoist-home-col-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 7px;
  padding-bottom: 5px;
  border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

.todoist-home-col-title {
  font-size: 12px;
  font-weight: 700;
  color: inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.todoist-home-col-count {
  flex: none;
  font-size: 10.5px;
  font-weight: 600;
  opacity: 0.7;
  font-variant-numeric: tabular-nums;
}

.todoist-home-tasks {
  flex: 1;
  min-height: 0;
  list-style: none;
  margin: 0;
  padding: 0 2px 0 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  scrollbar-width: none;
}

.todoist-home-tasks::-webkit-scrollbar {
  display: none;
}

.todoist-home-col-empty {
  font-size: 11.5px;
  opacity: 0.6;
  padding: 8px 2px;
}

.todoist-home-task {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  background: color-mix(in srgb, currentColor 5%, transparent);
  transition: background 0.15s ease, border-color 0.15s ease;
}

.todoist-home-task:hover {
  background: color-mix(in srgb, currentColor 10%, transparent);
  border-color: color-mix(in srgb, currentColor 22%, transparent);
}

.todoist-home-task.completed {
  opacity: 0.55;
  text-decoration: line-through;
}

.todoist-home-check {
  flex: none;
  width: 15px;
  height: 15px;
  margin-top: 2px;
  padding: 0;
  border-radius: 999px;
  border: 1.5px solid color-mix(in srgb, currentColor 55%, transparent);
  background: transparent;
  display: grid;
  place-items: center;
  cursor: pointer;
  color: inherit;
}

.todoist-home-check:hover {
  border-color: #e44232;
}

.todoist-home-check-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: transparent;
  transition: background 0.12s ease;
}

.todoist-home-check:hover .todoist-home-check-dot {
  background: rgba(228, 66, 50, 0.45);
}

.todoist-home-task-body {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.todoist-home-task-title {
  font-size: 12px;
  line-height: 1.4;
  color: inherit;
  word-break: break-word;
}

.todoist-home-task-due {
  font-size: 10.5px;
  opacity: 0.72;
}

.todoist-home-task-due.overdue {
  color: var(--tp-control-danger-fg);
  opacity: 1;
}
</style>
