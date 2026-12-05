/**
 * tab-project 新标签页 - 提醒、通知与徽章反馈
 */

import { deliverReminder, restoreReminderAlarms } from "../todoist/local-reminders";
declare const chrome: any;

export function flashBadge(text: string, color: string): Promise<void> {
  return Promise.resolve().then(() => {
    Promise.resolve(chrome.action?.setBadgeText?.({ text })).catch(() => {});
    Promise.resolve(chrome.action?.setBadgeBackgroundColor?.({ color })).catch(() => {});
    setTimeout(() => {
      Promise.resolve(chrome.action?.setBadgeText?.({ text: "" })).catch(() => {});
    }, 2000);
  });
}

export function initNotificationListeners(): void {
  if (typeof chrome === "undefined") return;
  void restoreReminderAlarms().catch(() => console.warn("[Todoist Alarm] Restore failed."));

  chrome.alarms?.onAlarm?.addListener?.(async (alarm: any) => {
    if (alarm.name?.startsWith("todoist_remind_")) {
      try { await deliverReminder(alarm.name.slice("todoist_remind_".length)); }
      catch { console.warn("[Todoist Alarm] Notification not confirmed; reminder retained."); }
    }
  });
}
