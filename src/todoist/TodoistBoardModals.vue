<template>
  <!-- 声明式输入对话框（无模态 Modeless Prompt Dialog） -->
  <div
    v-if="promptModal.isOpen && todoistModuleState.active"
    ref="promptDialogCardRef"
    class="todoist-dialog-card is-modeless is-draggable"
    :style="{
      position: 'fixed',
      left: `${promptModal.x}px`,
      top: `${promptModal.y}px`,
      width: 'min(380px, calc(100vw - 32px))',
      margin: 0
    }"
    @click.stop
  >
    <div class="todoist-dialog-head" @pointerdown="startDragDialog('prompt', $event)">
      <span class="todoist-dialog-icon">✏️</span>
      <h3 class="todoist-dialog-title">{{ promptModal.title }}</h3>
      <span class="todoist-dialog-drag-hint" :title="t('todoist.dragDialogHint')">⋮⋮</span>
    </div>
    <div class="todoist-dialog-body">
      <p v-if="promptModal.message" class="todoist-dialog-desc">{{ promptModal.message }}</p>
      <input
        ref="promptInputRef"
        v-model="promptModal.value"
        type="text"
        class="todoist-dialog-input"
        :placeholder="promptModal.placeholder"
        @keydown="onImeEnter($event, submitPromptModal)"
        @keydown.esc.stop.prevent="closePromptModal"
      />
    </div>
    <div class="todoist-dialog-foot">
      <button type="button" class="todoist-dialog-btn" @click="closePromptModal">{{ t('common.cancel') }}</button>
      <button type="button" class="todoist-dialog-btn primary" @click="submitPromptModal">
        {{ promptModal.confirmText || t('common.confirm') }}
      </button>
    </div>
  </div>

  <!-- 声明式确认对话框（无模态 Modeless Confirm Dialog） -->
  <div
    v-if="confirmModal.isOpen && todoistModuleState.active"
    ref="confirmDialogCardRef"
    class="todoist-dialog-card is-modeless is-draggable"
    :style="{
      position: 'fixed',
      left: `${confirmModal.x}px`,
      top: `${confirmModal.y}px`,
      width: 'min(380px, calc(100vw - 32px))',
      margin: 0
    }"
    @click.stop
  >
    <div class="todoist-dialog-head" @pointerdown="startDragDialog('confirm', $event)">
      <span class="todoist-dialog-icon">{{ confirmModal.icon || '⚠️' }}</span>
      <h3 class="todoist-dialog-title">{{ confirmModal.title }}</h3>
      <span class="todoist-dialog-drag-hint" :title="t('todoist.dragDialogHint')">⋮⋮</span>
    </div>
    <div class="todoist-dialog-body">
      <div
        v-if="confirmModal.danger"
        class="todoist-dialog-danger-banner"
      >
        <div class="todoist-dialog-danger-text">{{ confirmModal.alertText }}</div>
      </div>
      <p class="todoist-dialog-msg">{{ confirmModal.message }}</p>
    </div>
    <div class="todoist-dialog-foot">
      <button type="button" class="todoist-dialog-btn" @click="closeConfirmModal">{{ t('common.cancel') }}</button>
      <button
        type="button"
        class="todoist-dialog-btn"
        :class="confirmModal.danger ? 'danger' : 'primary'"
        @click="submitConfirmModal"
      >{{ confirmModal.confirmText || t('common.confirm') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onUnmounted, reactive, ref } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { todoistModuleState } from "./module-state";
import {
  todoistTaskListController,
  type TodoistColumnItem,
  type TodoistTaskItem,
  type TodoistProjectOption,
} from "./task-list-store";
import { t } from "../i18n";

type RenameTarget = { projectId: string } | { sectionId: string };
type DeleteTarget = RenameTarget | { taskId: string; isRecurring: boolean };
type ModalTrigger = MouseEvent | { x: number; y: number } | HTMLElement;

const promptModal = reactive({
  isOpen: false,
  x: 0,
  y: 0,
  title: "",
  message: "",
  value: "",
  placeholder: "",
  confirmText: "确定",
  actionType: "" as "create-project" | "rename-project" | "rename-section" | "",
  payload: null as RenameTarget | null,
});
const promptInputRef = ref<HTMLInputElement | null>(null);
const promptDialogCardRef = ref<HTMLElement | null>(null);

const confirmModal = reactive({
  isOpen: false,
  x: 0,
  y: 0,
  title: "确认操作",
  icon: "⚠️",
  alertText: "",
  message: "",
  confirmText: "确定",
  danger: false,
  actionType: "" as "delete-project" | "delete-section" | "delete-task" | "",
  payload: null as DeleteTarget | null,
});
const confirmDialogCardRef = ref<HTMLElement | null>(null);

function computeModalPosition(trigger?: ModalTrigger, modalWidth = 380, modalHeight = 220): { x: number; y: number } {
  let targetRect: DOMRect | null = null;

  if (trigger instanceof HTMLElement) {
    targetRect = trigger.getBoundingClientRect();
  } else if (trigger && "currentTarget" in trigger && trigger.currentTarget instanceof HTMLElement) {
    targetRect = trigger.currentTarget.getBoundingClientRect();
  } else if (trigger && "target" in trigger && trigger.target instanceof HTMLElement) {
    const btn = trigger.target.closest("button") || trigger.target;
    targetRect = btn.getBoundingClientRect();
  } else if (trigger && "x" in trigger && "y" in trigger && typeof trigger.x === "number" && typeof trigger.y === "number") {
    return {
      x: Math.max(16, Math.min(window.innerWidth - modalWidth - 16, trigger.x)),
      y: Math.max(16, Math.min(window.innerHeight - modalHeight - 16, trigger.y + 10)),
    };
  }

  if (targetRect) {
    let x = targetRect.right - modalWidth;
    if (x < 16) x = Math.max(16, targetRect.left);
    x = Math.max(16, Math.min(window.innerWidth - modalWidth - 16, x));

    let y = targetRect.bottom + 8;
    if (y + modalHeight > window.innerHeight - 16 && targetRect.top > modalHeight + 16) {
      y = targetRect.top - modalHeight - 8;
    }
    y = Math.max(16, Math.min(window.innerHeight - modalHeight - 16, y));
    return { x, y };
  }

  return {
    x: Math.max(16, Math.round((window.innerWidth - modalWidth) / 2)),
    y: Math.max(40, Math.round((window.innerHeight - modalHeight) / 3)),
  };
}

let activeModalDragCleanup: (() => void) | null = null;
function startDragDialog(modalType: "prompt" | "confirm", e: PointerEvent) {
  if (e.button !== 0 || (e.target as HTMLElement)?.closest("button, input, textarea")) return;
  e.preventDefault();

  const startX = e.clientX;
  const startY = e.clientY;
  const targetModal = modalType === "prompt" ? promptModal : confirmModal;
  const origX = targetModal.x;
  const origY = targetModal.y;

  const onPointerMove = (moveEvt: PointerEvent) => {
    targetModal.x = Math.max(10, Math.min(window.innerWidth - 320, origX + moveEvt.clientX - startX));
    targetModal.y = Math.max(10, Math.min(window.innerHeight - 120, origY + moveEvt.clientY - startY));
  };

  const onPointerUp = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    activeModalDragCleanup = null;
  };
  activeModalDragCleanup?.();
  activeModalDragCleanup = onPointerUp;

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
}

function openCreateProjectPrompt(event?: ModalTrigger) {
  const pos = computeModalPosition(event, 380, 220);
  promptModal.x = pos.x;
  promptModal.y = pos.y;
  promptModal.title = t("todoist.newProject");
  promptModal.message = t("todoist.inputProjectPlaceholder");
  promptModal.value = "";
  promptModal.placeholder = t("todoist.inputProjectPlaceholder");
  promptModal.confirmText = t("common.confirm");
  promptModal.actionType = "create-project";
  promptModal.payload = null;
  promptModal.isOpen = true;
  void nextTick(() => promptInputRef.value?.focus());
}

function openRenameProjectPrompt(project: TodoistProjectOption, event?: ModalTrigger) {
  const pos = computeModalPosition(event, 380, 220);
  promptModal.x = pos.x;
  promptModal.y = pos.y;
  promptModal.title = t("todoist.renameProject");
  promptModal.message = project.name;
  promptModal.value = project.name;
  promptModal.placeholder = t("todoist.inputProjectPlaceholder");
  promptModal.confirmText = t("common.save");
  promptModal.actionType = "rename-project";
  promptModal.payload = { projectId: project.id };
  promptModal.isOpen = true;
  void nextTick(() => {
    promptInputRef.value?.focus();
    promptInputRef.value?.select();
  });
}

function openRenameSectionPrompt(col: TodoistColumnItem, trigger?: ModalTrigger) {
  const pos = computeModalPosition(trigger, 380, 220);
  promptModal.x = pos.x;
  promptModal.y = pos.y;
  promptModal.title = t("todoist.renameSection");
  promptModal.message = col.title;
  promptModal.value = col.title;
  promptModal.placeholder = t("todoist.inputSectionPlaceholder");
  promptModal.confirmText = t("common.save");
  promptModal.actionType = "rename-section";
  promptModal.payload = { sectionId: col.sectionId };
  promptModal.isOpen = true;
  void nextTick(() => {
    promptInputRef.value?.focus();
    promptInputRef.value?.select();
  });
}

function closePromptModal() {
  promptModal.isOpen = false;
}

function submitPromptModal() {
  const val = promptModal.value.trim();
  if (!val) return;
  const { actionType, payload } = promptModal;
  closePromptModal();

  if (actionType === "create-project") {
    todoistTaskListController.dispatch("create-project-submit", val);
  } else if (actionType === "rename-project" && payload && "projectId" in payload) {
    todoistTaskListController.dispatch("rename-project-submit", { projectId: payload.projectId, newName: val });
  } else if (actionType === "rename-section" && payload && "sectionId" in payload) {
    todoistTaskListController.dispatch("rename-section", { sectionId: payload.sectionId, newName: val });
  }
}

function openDeleteProjectConfirm(project: TodoistProjectOption, event?: ModalTrigger) {
  const pos = computeModalPosition(event, 380, 240);
  confirmModal.x = pos.x;
  confirmModal.y = pos.y;
  confirmModal.title = t("todoist.deleteProjectConfirm");
  confirmModal.icon = "🗑️";
  confirmModal.danger = true;
  confirmModal.alertText = t("todoist.deleteProjectAlert", { name: project.name });
  confirmModal.message = t("todoist.deleteProjectWarning");
  confirmModal.confirmText = t("common.deletePermanently");
  confirmModal.actionType = "delete-project";
  confirmModal.payload = { projectId: project.id };
  confirmModal.isOpen = true;
}

function openDeleteSectionConfirm(col: TodoistColumnItem, trigger?: ModalTrigger) {
  const pos = computeModalPosition(trigger, 380, 240);
  confirmModal.x = pos.x;
  confirmModal.y = pos.y;
  confirmModal.title = t("todoist.deleteSectionConfirm");
  confirmModal.icon = "🗑️";
  confirmModal.danger = true;
  confirmModal.alertText = t("todoist.deleteSectionAlert", { name: col.title });
  confirmModal.message = t("todoist.deleteSectionWarning");
  confirmModal.confirmText = t("todoist.deleteSection");
  confirmModal.actionType = "delete-section";
  confirmModal.payload = { sectionId: col.sectionId };
  confirmModal.isOpen = true;
}

function openDeleteTaskConfirm(task: TodoistTaskItem, menuPos: { x: number; y: number }) {
  const pos = computeModalPosition(menuPos, 380, 220);
  confirmModal.x = pos.x;
  confirmModal.y = pos.y;

  if (task.isRecurring) {
    confirmModal.title = "删除重复任务确认";
    confirmModal.icon = "⚠️";
    confirmModal.danger = true;
    confirmModal.alertText = "此任务使用 Todoist 原生重复规则。删除后将移除此任务，之后不再按该规则重复，无法撤销。";
    confirmModal.message = `任务内容：${task.content}\n循环规则：${task.dueString || "循环任务"}`;
    confirmModal.confirmText = "删除重复任务";
    confirmModal.actionType = "delete-task";
    confirmModal.payload = { taskId: task.id, isRecurring: true };
    confirmModal.isOpen = true;
  } else {
    confirmModal.title = "删除任务确认";
    confirmModal.icon = "🗑️";
    confirmModal.danger = true;
    confirmModal.alertText = `确定要删除任务「${task.content}」吗？`;
    confirmModal.message = "此操作不可撤销。";
    confirmModal.confirmText = "确认删除";
    confirmModal.actionType = "delete-task";
    confirmModal.payload = { taskId: task.id, isRecurring: false };
    confirmModal.isOpen = true;
  }
}

function closeConfirmModal() {
  confirmModal.isOpen = false;
}

function submitConfirmModal() {
  const { actionType, payload } = confirmModal;
  closeConfirmModal();

  if (actionType === "delete-project" && payload && "projectId" in payload) {
    todoistTaskListController.dispatch("delete-project-submit", payload.projectId);
  } else if (actionType === "delete-section" && payload && "sectionId" in payload) {
    todoistTaskListController.dispatch("delete-section", { sectionId: payload.sectionId });
  } else if (actionType === "delete-task" && payload && "taskId" in payload) {
    todoistTaskListController.dispatch("delete-task-submit", payload);
  }
}

function handleEscape() {
  if (promptModal.isOpen) closePromptModal();
  if (confirmModal.isOpen) closeConfirmModal();
}

function handleOutsidePointerDown(target: HTMLElement) {
  if (promptModal.isOpen && promptDialogCardRef.value) {
    if (!promptDialogCardRef.value.contains(target) && !target.closest(".todoist-project-action-btn, .todoist-project-new-btn, .todoist-section-menu-item")) {
      closePromptModal();
    }
  }
  if (confirmModal.isOpen && confirmDialogCardRef.value) {
    if (!confirmDialogCardRef.value.contains(target) && !target.closest(".todoist-project-action-btn, .todoist-section-menu-item, .todoist-task-menu-item")) {
      closeConfirmModal();
    }
  }
}

onUnmounted(() => {
  activeModalDragCleanup?.();
  activeModalDragCleanup = null;
});

defineExpose({
  openCreateProjectPrompt,
  openRenameProjectPrompt,
  openRenameSectionPrompt,
  openDeleteProjectConfirm,
  openDeleteSectionConfirm,
  openDeleteTaskConfirm,
  handleEscape,
  handleOutsidePointerDown,
});
</script>

<style scoped>
.todoist-dialog-card {
  position: fixed;
  z-index: 2147483647 !important;
  background: #ffffff !important;
  color: #0f172a !important;
  border-radius: 16px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  box-shadow: 0 20px 48px -8px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(0, 0, 0, 0.05);
  max-height: calc(100vh - 80px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: todoistDialogPop 0.16s cubic-bezier(0.16, 1, 0.3, 1);
}

:global(:root[data-theme="dark"]) .todoist-dialog-card {
  background: #1e293b !important;
  color: #f8fafc !important;
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 60px -8px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08);
}

@keyframes todoistDialogPop {
  from { opacity: 0; transform: translateY(-4px) scale(0.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.todoist-dialog-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  cursor: grab;
  user-select: none;
  touch-action: none;
}

:global(:root[data-theme="dark"]) .todoist-dialog-head {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

.todoist-dialog-head:active {
  cursor: grabbing;
}

.todoist-dialog-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  flex: 1;
}

:global(:root[data-theme="dark"]) .todoist-dialog-title {
  color: #f8fafc;
}

.todoist-dialog-drag-hint {
  color: #94a3b8;
  font-size: 13px;
  letter-spacing: -1px;
  opacity: 0.6;
  margin-left: auto;
  cursor: grab;
}

.todoist-dialog-body {
  padding: 16px 20px;
}

.todoist-dialog-desc {
  margin: 0 0 12px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

:global(:root[data-theme="dark"]) .todoist-dialog-desc {
  color: #94a3b8;
}

.todoist-dialog-input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 13px;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  font-size: 13.5px;
  color: #0f172a;
  background: #ffffff;
  outline: none;
  transition: all 0.15s ease;
}

:global(:root[data-theme="dark"]) .todoist-dialog-input {
  background: #0f172a;
  border-color: #334155;
  color: #f8fafc;
}

.todoist-dialog-input:focus {
  border-color: #0ea5e9;
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.15);
}

.todoist-dialog-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px 16px;
  border-top: 1px solid rgba(0, 0, 0, 0.04);
}

:global(:root[data-theme="dark"]) .todoist-dialog-foot {
  border-top-color: rgba(255, 255, 255, 0.06);
}

.todoist-dialog-btn {
  padding: 7px 16px;
  font-size: 13px;
  font-weight: 500;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  cursor: pointer;
  transition: all 0.15s ease;
}

:global(:root[data-theme="dark"]) .todoist-dialog-btn {
  background: #334155;
  border-color: #475569;
  color: #e2e8f0;
}

.todoist-dialog-btn:hover {
  background: #f8fafc;
}

:global(:root[data-theme="dark"]) .todoist-dialog-btn:hover {
  background: #475569;
}

.todoist-dialog-btn.primary {
  background: #0ea5e9;
  border-color: #0ea5e9;
  color: #ffffff;
  font-weight: 600;
}

.todoist-dialog-btn.primary:hover {
  background: #0284c7;
}

.todoist-dialog-btn.danger {
  background: #ef4444;
  border-color: #ef4444;
  color: #ffffff;
  font-weight: 600;
}

.todoist-dialog-btn.danger:hover {
  background: #dc2626;
}

.todoist-dialog-danger-banner {
  background: #fef2f2;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid #fee2e2;
  margin-bottom: 12px;
}

:global(:root[data-theme="dark"]) .todoist-dialog-danger-banner {
  background: rgba(239, 68, 68, 0.16);
  border-color: rgba(239, 68, 68, 0.32);
}

.todoist-dialog-danger-text {
  font-weight: 700;
  color: #dc2626;
  font-size: 13.5px;
  line-height: 1.4;
}

:global(:root[data-theme="dark"]) .todoist-dialog-danger-text {
  color: #f87171;
}

.todoist-dialog-msg {
  margin: 0;
  color: #64748b;
  font-size: 12.5px;
  line-height: 1.5;
}

:global(:root[data-theme="dark"]) .todoist-dialog-msg {
  color: #94a3b8;
}
</style>
