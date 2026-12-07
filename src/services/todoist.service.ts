/**
 * TodoistService — 现代化待办与日程纯数据服务 (Vue 状态桥接入口)
 * 后台 Service Worker 请直接导入 ./todoist-core 以避免引入 Vue 运行时。
 */

import { trackTodoistWrites, withTodoistWrite, todoistModuleState } from "../todoist/module-state";
import { configureTodoistStateHooks, TodoistService } from "./todoist-core";

export * from "./todoist-core";

configureTodoistStateHooks({
  withWrite: withTodoistWrite,
  bumpDataRevision: () => {
    todoistModuleState.dataRevision++;
  },
});

export const todoistService = trackTodoistWrites(TodoistService.getInstance(), [
  "saveAccountToken", "setTaskDueDate", "setTimerDuration",
  "createTimer", "completeTimer", "snoozeTimer", "claimExpiredTimer", "uploadFile",
  "createTaskWithAttachments"
], true);
