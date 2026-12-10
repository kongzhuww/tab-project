<template>
  <!-- 统一委托至 SDK AppPromptModal (appDialog)，无重复手写对话框 -->
</template>

<script setup lang="ts">
import { appDialog } from "../core/app-dialog.store";
import {
  todoistTaskListController,
  type TodoistColumnItem,
  type TodoistTaskItem,
  type TodoistProjectOption,
} from "./task-list-store";
import { t } from "../i18n";

type ModalTrigger = MouseEvent | { x: number; y: number } | HTMLElement;

async function openCreateProjectPrompt(_event?: ModalTrigger) {
  const result = await appDialog.prompt({
    title: t("todoist.newProject"),
    message: t("todoist.inputProjectPlaceholder"),
    defaultValue: "",
    placeholder: t("todoist.inputProjectPlaceholder"),
    confirmText: t("common.confirm"),
    cancelText: t("common.cancel"),
  });
  const val = result?.trim();
  if (!val) return;
  todoistTaskListController.dispatch("create-project-submit", val);
}

async function openRenameProjectPrompt(project: TodoistProjectOption, _event?: ModalTrigger) {
  const result = await appDialog.prompt({
    title: t("todoist.renameProject"),
    message: project.name,
    defaultValue: project.name,
    placeholder: t("todoist.inputProjectPlaceholder"),
    confirmText: t("common.save"),
    cancelText: t("common.cancel"),
  });
  const val = result?.trim();
  if (!val) return;
  todoistTaskListController.dispatch("rename-project-submit", { projectId: project.id, newName: val });
}

async function openRenameSectionPrompt(col: TodoistColumnItem, _trigger?: ModalTrigger) {
  const result = await appDialog.prompt({
    title: t("todoist.renameSection"),
    message: col.title,
    defaultValue: col.title,
    placeholder: t("todoist.inputSectionPlaceholder"),
    confirmText: t("common.save"),
    cancelText: t("common.cancel"),
  });
  const val = result?.trim();
  if (!val) return;
  todoistTaskListController.dispatch("rename-section", { sectionId: col.sectionId, newName: val });
}

async function openDeleteProjectConfirm(project: TodoistProjectOption, _event?: ModalTrigger) {
  const confirmed = await appDialog.confirm({
    title: t("todoist.deleteProjectConfirm"),
    message: `${t("todoist.deleteProjectAlert", { name: project.name })}\n${t("todoist.deleteProjectWarning")}`,
    confirmText: t("common.deletePermanently"),
    cancelText: t("common.cancel"),
    danger: true,
  });
  if (!confirmed) return;
  todoistTaskListController.dispatch("delete-project-submit", project.id);
}

async function openDeleteSectionConfirm(col: TodoistColumnItem, _trigger?: ModalTrigger) {
  const confirmed = await appDialog.confirm({
    title: t("todoist.deleteSectionConfirm"),
    message: `${t("todoist.deleteSectionAlert", { name: col.title })}\n${t("todoist.deleteSectionWarning")}`,
    confirmText: t("todoist.deleteSection"),
    cancelText: t("common.cancel"),
    danger: true,
  });
  if (!confirmed) return;
  todoistTaskListController.dispatch("delete-section", { sectionId: col.sectionId });
}

async function openDeleteTaskConfirm(task: TodoistTaskItem, _menuPos: { x: number; y: number }) {
  const confirmed = task.isRecurring
    ? await appDialog.confirm({
        title: "删除重复任务确认",
        message: `此任务使用 Todoist 原生重复规则。删除后将移除此任务，之后不再按该规则重复，无法撤销。\n\n任务内容：${task.content}\n循环规则：${task.dueString || "循环任务"}`,
        confirmText: "删除重复任务",
        cancelText: t("common.cancel"),
        danger: true,
      })
    : await appDialog.confirm({
        title: "删除任务确认",
        message: `确定要删除任务「${task.content}」吗？\n此操作不可撤销。`,
        confirmText: "确认删除",
        cancelText: t("common.cancel"),
        danger: true,
      });
  if (!confirmed) return;
  todoistTaskListController.dispatch("delete-task-submit", {
    taskId: task.id,
    isRecurring: Boolean(task.isRecurring),
  });
}

function handleEscape() {
  // Handled globally by AppPromptModal
}

function handleOutsidePointerDown(_target: HTMLElement) {
  // Handled globally by AppPromptModal
}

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
