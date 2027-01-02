/**
 * Todoist 后台静默预热与定时同步服务
 * 
 * 作用：
 * 1. 周期性（每 15 分钟）静默拉取 Todoist 最新快照并写入 chrome.storage.local
 * 2. 在浏览器启动 (onStartup) 或扩展安装 (onInstalled) 时静默预取一次
 * 3. 为前端准备缓存，减少打开工作区时的等待；数据新鲜度取决于同步结果
 */

import { readExtensionStorage } from "../core/storage-repo";
import { TodoistService } from "../services/todoist-core";
import { normalizeTodoistView, TODOIST_VIEW_KEY } from "../todoist/workspace";

const todoistService = TodoistService.getInstance();

declare const chrome: any;

const ALARM_NAME = "todoist-background-sync";

export async function syncTodoistInBackground(): Promise<void> {
  try {
    const token = await todoistService.initToken();
    if (!token) return;

    // initToken 已读取活动项目。预热只跟随视图，不重复解析项目偏好。
    const stored = await readExtensionStorage(TODOIST_VIEW_KEY);
    const view = normalizeTodoistView(stored[TODOIST_VIEW_KEY]);
    await todoistService.fetchWorkspaceDataOnline(view, todoistService.getActiveProjectId());
  } catch (err) {
    // 后台静默处理，绝不弹窗打扰用户
    console.debug("[TodoistBgSync] Background sync skipped:", err);
  }
}

export function initTodoistBackgroundSync(): void {
  if (typeof chrome === "undefined" || !chrome.alarms) return;

  // 注册定时闹钟（15 分钟周期）
  chrome.alarms.get(ALARM_NAME, (alarm: any) => {
    if (!alarm) {
      chrome.alarms.create(ALARM_NAME, { periodInMinutes: 15, delayInMinutes: 2 });
    }
  });

  chrome.alarms.onAlarm.addListener((alarm: any) => {
    if (alarm.name === ALARM_NAME) {
      void syncTodoistInBackground();
    }
  });
}
