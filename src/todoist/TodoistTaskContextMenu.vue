<template>
  <ContextMenuSurface
    v-if="taskContextMenu.isOpen && taskContextMenu.task"
    :min-width="236"
    :overflow-visible="true"
    class="todoist-task-context-menu"
    :style="{ left: taskContextMenu.x + 'px', top: taskContextMenu.y + 'px' }"
    @click.stop
  >
    <div class="todoist-task-menu-header">
      <span class="todoist-task-menu-title">{{ taskContextMenu.task.content || t('todoist.menu.taskOps') }}</span>
    </div>

    <button
      type="button"
      class="todoist-task-menu-item"
      :class="{ active: taskContextMenu.activeSubpanel === 'labels' }"
      @click="toggleTaskSubpanel('labels')"
    >
      <span class="todoist-menu-icon"><AppIcon name="tag" :size="13" /></span>
      <span class="todoist-menu-text">{{ t('todoist.menu.cloudLabels') }}</span>
      <span class="todoist-menu-badge">
        {{ (taskContextMenu.task.labels && taskContextMenu.task.labels.length) ? t('todoist.menu.labelsSelected', { count: taskContextMenu.task.labels.length }) : t('todoist.menu.labelsNone') }}
      </span>
    </button>

    <div v-if="taskContextMenu.activeSubpanel === 'labels'" class="todoist-labels-panel">
      <div class="todoist-labels-quick-input">
        <input
          ref="taskLabelInputRef"
          v-model="taskContextMenu.newLabelText"
          type="text"
          :placeholder="t('todoist.menu.newLabelPlaceholder')"
          class="todoist-label-input"
          @keydown="onImeEnter($event, onMenuAddNewLabel)"
        />
        <button type="button" class="todoist-label-add-btn" @click="onMenuAddNewLabel">＋</button>
      </div>
      <div class="todoist-labels-chip-grid">
        <button
          v-for="lbl in combinedAvailableLabels"
          :key="lbl"
          type="button"
          class="todoist-label-chip"
          :class="{ selected: isTaskLabelSelected(lbl) }"
          @click="onMenuToggleLabel(lbl)"
        >
          <span>◇ {{ lbl }}</span>
          <span v-if="isTaskLabelSelected(lbl)" class="chip-check">✓</span>
        </button>
      </div>
    </div>

    <button
      type="button"
      class="todoist-task-menu-item"
      :class="{ active: taskContextMenu.activeSubpanel === 'recur' }"
      @click="toggleTaskSubpanel('recur')"
    >
      <span class="todoist-menu-icon"><AppIcon name="repeat" :size="13" /></span>
      <span class="todoist-menu-text">{{ t('todoist.menu.setRecur') }}</span>
      <span
        class="todoist-menu-badge"
        :style="taskContextMenu.task.isRecurring ? 'color:#7c3aed;font-weight:700;' : ''"
      >{{ taskContextMenu.task.isRecurring ? (taskContextMenu.task.dueString || t('todoist.recur.recurring')) : t('todoist.menu.labelsNone') }}</span>
    </button>

    <div v-if="taskContextMenu.activeSubpanel === 'recur'" class="todoist-recur-panel">
      <div class="todoist-recur-grid">
        <button
          v-for="opt in recurOptions"
          :key="opt.rule"
          type="button"
          class="todoist-recur-chip"
          :class="{ selected: isRecurSelected(opt.rule) }"
          @click="onMenuSelectRecur(opt.rule, opt.label)"
        >
          <span>{{ opt.icon }}</span>
          <span>{{ opt.label }}</span>
        </button>
      </div>
      <div class="todoist-recur-custom-row">
        <input
          v-model="taskContextMenu.customRecurText"
          type="text"
          class="todoist-recur-custom-input"
          placeholder="自定义循环 (如: every 2 weeks)…"
          @keydown="onImeEnter($event, onMenuSubmitCustomRecur)"
        />
        <button type="button" class="todoist-recur-custom-submit" @click="onMenuSubmitCustomRecur">确定</button>
      </div>
      <button
        v-if="taskContextMenu.task.isRecurring"
        type="button"
        class="todoist-recur-clear-btn"
        @click="onMenuClearRecur"
      >{{ t('todoist.menu.clearRecur') }}</button>
    </div>

    <button
      type="button"
      class="todoist-task-menu-item"
      :class="{ active: taskContextMenu.activeSubpanel === 'color' }"
      @click="toggleTaskSubpanel('color')"
    >
      <span class="todoist-menu-icon">🎨</span>
      <span class="todoist-menu-text">{{ t('todoist.menu.pickColor') }}</span>
      <span class="todoist-menu-badge" style="display:inline-flex;align-items:center;gap:5px;">
        <span
          v-if="getCurrentColorObj.id === 'none'"
          class="todoist-color-dot none"
          style="width:10px;height:10px;display:inline-flex;align-items:center;justify-content:center;line-height:1;font-size:8px;"
        >⊘</span>
        <span
          v-else
          class="todoist-color-dot"
          :style="{
            display: 'inline-block',
            width: '9px',
            height: '9px',
            borderRadius: '50%',
            background: getCurrentColorObj.hex
          }"
        ></span>
        {{ getCurrentColorObj.name }}
      </span>
    </button>

    <div v-if="taskContextMenu.activeSubpanel === 'color'" class="todoist-color-panel">
      <div class="todoist-color-grid">
        <button
          v-for="c in colorPalette"
          :key="c.id"
          type="button"
          class="todoist-color-swatch"
          :class="{ selected: getCurrentColorObj.id === c.id }"
          :title="c.name"
          @click="onMenuSelectColor(c.id)"
        >
          <span
            class="todoist-color-dot"
            :class="{ none: c.id === 'none' }"
            :style="c.id !== 'none' ? { background: c.hex } : {}"
          >{{ c.id === 'none' ? (getCurrentColorObj.id === 'none' ? '✓' : '⊘') : (getCurrentColorObj.id === c.id ? '✓' : '') }}</span>
          <span class="todoist-color-name">{{ c.name }}</span>
        </button>
      </div>
    </div>

    <button
      type="button"
      class="todoist-task-menu-item"
      :class="{ active: taskContextMenu.activeSubpanel === 'project' }"
      @click="toggleTaskSubpanel('project')"
    >
      <span class="todoist-menu-icon"><AppIcon name="folder" :size="13" /></span>
      <span class="todoist-menu-text">{{ t('todoist.menu.moveToProject') }}</span>
      <span class="todoist-menu-arrow">›</span>
    </button>

    <div
      v-if="taskContextMenu.activeSubpanel === 'project'"
      class="todoist-project-flyout"
      :class="{ 'open-left': taskContextMenu.flyoutOpenLeft }"
      :style="taskContextMenu.flyoutStyle"
    >
      <button
        v-for="p in state.projects"
        :key="p.id"
        type="button"
        class="todoist-project-flyout-item"
        :class="{ active: String(p.id) === contextTaskProjectId }"
        :disabled="!!state.movingTaskId || String(p.id) === contextTaskProjectId"
        @click="onMenuMoveToProject(p)"
      >
        <span class="todoist-menu-icon"><AppIcon name="folder" :size="13" /></span>
        <span class="todoist-project-flyout-name">{{ p.name }}</span>
        <span v-if="String(p.id) === contextTaskProjectId" class="todoist-menu-badge">{{ t('todoist.menu.currentBadge') }}</span>
      </button>
    </div>

    <div class="todoist-task-menu-divider"></div>
    <button
      type="button"
      class="todoist-task-menu-item danger"
      @click="onMenuDeleteTask"
    >
      <span class="todoist-menu-icon"><AppIcon name="trash" :size="13" /></span>
      <span class="todoist-menu-text">{{ taskContextMenu.task.isRecurring ? t('todoist.menu.deleteRecurringTask') : t('todoist.menu.deleteTask') }}</span>
    </button>
  </ContextMenuSurface>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref } from "vue";
import { AppIcon, ContextMenuSurface } from "../sdk/ui";
import { onImeEnter } from "../core/ime-keyboard";
import { t } from "../i18n";
import {
  todoistTaskListState as state,
  todoistTaskListController,
  type TodoistColumnItem,
  type TodoistTaskItem,
  type TodoistProjectOption,
} from "./task-list-store";

const emit = defineEmits<{
  "delete-task": [task: TodoistTaskItem, menuPos: { x: number; y: number }];
}>();

const colorPalette = [
  { id: "none", name: "无颜色", hex: "" },
  { id: "purple", name: "紫罗兰", hex: "#8b5cf6" },
  { id: "blue", name: "天青蓝", hex: "#3b82f6" },
  { id: "emerald", name: "翡翠绿", hex: "#10b981" },
  { id: "amber", name: "琥珀橙", hex: "#f59e0b" },
  { id: "rose", name: "珊瑚红", hex: "#f43f5e" },
  { id: "cyan", name: "薄荷青", hex: "#06b6d4" },
  { id: "pink", name: "蔷薇粉", hex: "#ec4899" },
  { id: "slate", name: "石墨灰", hex: "#64748b" },
];

const recurOptions = [
  { label: "每天", rule: "every day", icon: "☀️" },
  { label: "每个工作日", rule: "every weekday", icon: "💼" },
  { label: "每周", rule: "every week", icon: "📅" },
  { label: "每周一", rule: "every mon", icon: "1️⃣" },
  { label: "每周二", rule: "every tue", icon: "2️⃣" },
  { label: "每周三", rule: "every wed", icon: "3️⃣" },
  { label: "每周四", rule: "every thu", icon: "4️⃣" },
  { label: "每周五", rule: "every fri", icon: "5️⃣" },
  { label: "周末 (六与日)", rule: "every weekend", icon: "🏖️" },
  { label: "每月", rule: "every month", icon: "📆" },
];

const taskContextMenu = reactive({
  isOpen: false,
  x: 0,
  y: 0,
  task: null as TodoistTaskItem | null,
  col: null as TodoistColumnItem | null,
  activeSubpanel: null as "labels" | "recur" | "color" | "project" | null,
  newLabelText: "",
  customRecurText: "",
  flyoutOpenLeft: false,
  flyoutStyle: {} as Record<string, string>,
});
const taskLabelInputRef = ref<HTMLInputElement | null>(null);

const contextTaskProjectId = computed(() =>
  String(taskContextMenu.task?._taskRaw?.project_id || taskContextMenu.col?.projectId || "")
);

const combinedAvailableLabels = computed(() => {
  const set = new Set<string>(state.availableLabels || []);
  taskContextMenu.task?.labels?.forEach((l) => set.add(l));
  return Array.from(set);
});

const getCurrentColorObj = computed(() => {
  const customHex = taskContextMenu.task?.customColorHex;
  if (!customHex) return colorPalette[0];
  return colorPalette.find((c) => c.hex.toLowerCase() === customHex.toLowerCase()) || colorPalette[0];
});

function close() {
  taskContextMenu.isOpen = false;
  taskContextMenu.activeSubpanel = null;
}

function open(task: TodoistTaskItem, col: TodoistColumnItem, event: MouseEvent) {
  if (state.movingTaskId === task.id || task.completed) return;

  const menuWidth = 236;
  const menuHeight = 340;
  const safeLeft = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, event.clientX));
  const safeTop = Math.max(8, Math.min(window.innerHeight - menuHeight - 8, event.clientY));

  taskContextMenu.task = task;
  taskContextMenu.col = col;
  taskContextMenu.x = safeLeft;
  taskContextMenu.y = safeTop;
  taskContextMenu.activeSubpanel = null;
  taskContextMenu.newLabelText = "";
  taskContextMenu.customRecurText = "";

  const flyoutWidth = 252;
  const openLeft = safeLeft + menuWidth + flyoutWidth > window.innerWidth - 8;
  taskContextMenu.flyoutOpenLeft = openLeft;
  taskContextMenu.flyoutStyle = {
    left: openLeft ? `${-flyoutWidth - 6}px` : `${menuWidth + 6}px`,
    top: "0px",
  };
  taskContextMenu.isOpen = true;
}

function toggleTaskSubpanel(panel: "labels" | "recur" | "color" | "project") {
  if (taskContextMenu.activeSubpanel === panel) {
    taskContextMenu.activeSubpanel = null;
    return;
  }
  taskContextMenu.activeSubpanel = panel;
  if (panel === "labels") {
    void nextTick(() => taskLabelInputRef.value?.focus());
  }
}

function isTaskLabelSelected(label: string): boolean {
  return !!taskContextMenu.task?.labels?.includes(label);
}

function onMenuToggleLabel(label: string) {
  if (!taskContextMenu.task) return;
  const taskId = taskContextMenu.task.id;
  const current = [...(taskContextMenu.task.labels || [])];
  const nextLabels = current.includes(label) ? current.filter((l) => l !== label) : [...current, label];
  taskContextMenu.task.labels = nextLabels;
  todoistTaskListController.dispatch("update-task-labels", { taskId, labels: nextLabels });
}

function onMenuAddNewLabel() {
  if (!taskContextMenu.task) return;
  const val = taskContextMenu.newLabelText.trim();
  if (!val) return;
  taskContextMenu.newLabelText = "";
  const taskId = taskContextMenu.task.id;
  const current = [...(taskContextMenu.task.labels || [])];
  if (!current.includes(val)) {
    current.push(val);
    taskContextMenu.task.labels = current;
    todoistTaskListController.dispatch("update-task-labels", { taskId, labels: current });
  }
  close();
}

function isRecurSelected(rule: string): boolean {
  return String(taskContextMenu.task?.dueString || "").toLowerCase().includes(rule.toLowerCase());
}

function onMenuSelectRecur(rule: string, label: string) {
  if (!taskContextMenu.task) return;
  todoistTaskListController.dispatch("update-task-recurring", { taskId: taskContextMenu.task.id, rule, label });
  close();
}

function onMenuSubmitCustomRecur() {
  if (!taskContextMenu.task) return;
  const val = taskContextMenu.customRecurText.trim();
  if (!val) return;
  todoistTaskListController.dispatch("update-task-recurring", { taskId: taskContextMenu.task.id, rule: val, label: val });
  close();
}

function onMenuClearRecur() {
  if (!taskContextMenu.task) return;
  todoistTaskListController.dispatch("clear-task-recurring", { taskId: taskContextMenu.task.id });
  close();
}

function onMenuSelectColor(colorId: string) {
  if (!taskContextMenu.task) return;
  const found = colorPalette.find((c) => c.id === colorId);
  taskContextMenu.task.customColorHex = found?.hex || "";
  todoistTaskListController.dispatch("update-task-color", { taskId: taskContextMenu.task.id, colorId });
  close();
}

function onMenuMoveToProject(proj: TodoistProjectOption) {
  if (!taskContextMenu.task) return;
  todoistTaskListController.dispatch("move-task-to-project", {
    taskId: taskContextMenu.task.id,
    targetProjectId: proj.id,
    targetProjectName: proj.name,
  });
  close();
}

function onMenuDeleteTask() {
  if (!taskContextMenu.task) return;
  const task = taskContextMenu.task;
  const pos = { x: taskContextMenu.x, y: taskContextMenu.y };
  close();
  emit("delete-task", task, pos);
}

defineExpose({
  isOpen: () => taskContextMenu.isOpen,
  open,
  close,
});
</script>

<style scoped>
.todoist-task-context-menu .todoist-task-menu-item,
.todoist-task-context-menu .todoist-project-flyout-item,
.todoist-task-context-menu .todoist-recur-chip {
  font-family: revert;
  font-size: 11.5px;
  font-weight: 500;
  line-height: normal;
}
.todoist-task-context-menu { background: var(--panel); border-color: var(--border); color: var(--text); }
.todoist-task-context-menu .todoist-task-menu-title { color: var(--heading); }
.todoist-task-context-menu .todoist-task-menu-header { border-color: var(--border); }
.todoist-task-context-menu .todoist-task-menu-item { color: var(--text); gap: 8px; border-radius: 6px; }
.todoist-task-context-menu .todoist-task-menu-item:hover,
.todoist-task-context-menu .todoist-task-menu-item.active {
  background: var(--surface-hover, var(--surface)); color: var(--primary);
}
.todoist-task-context-menu .todoist-task-menu-item.danger { color: var(--danger, #ef4444); }
.todoist-task-context-menu .todoist-menu-icon { display: inline-flex; align-items: center; justify-content: center; font-size: 13px; opacity: .85; }
.todoist-task-context-menu .todoist-task-menu-divider { background: var(--border); }
.todoist-task-context-menu .todoist-project-flyout { background: var(--panel); border-color: var(--border); }
.todoist-task-context-menu .todoist-project-flyout-item,
.todoist-task-context-menu .todoist-recur-chip { color: var(--text); background: var(--surface); border-color: var(--border); }
.todoist-task-context-menu .todoist-project-flyout-item:hover,
.todoist-task-context-menu .todoist-recur-chip:hover,
.todoist-task-context-menu .todoist-project-flyout-item.active,
.todoist-task-context-menu .todoist-recur-chip.selected {
  background: var(--surface-hover, var(--surface)); color: var(--primary);
}
.todoist-task-context-menu .todoist-menu-badge { color: var(--muted); background: var(--surface); }
.todoist-task-context-menu .todoist-menu-arrow { color: var(--muted); }
.todoist-task-menu-item:focus-visible { outline: 2px solid var(--heading); outline-offset: -2px; }
</style>
