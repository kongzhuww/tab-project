import { readExtensionSubset } from '../core/storage-repo';
declare const chrome: any;
const PREFIX = 'todoist_reminder_v2:';
// Receipts never enter the sync registry. Restoring a stale snapshot must not replay a delivered alarm.
const RECEIPT = 'todoistReminderDeliveredLocalV1:';
const inFlight = new Map<string,Promise<void>>();
export const REMINDER_ALARM = 'todoist_remind_';
export interface LocalReminder { time: string; title: string }
export async function readReminder(taskId: string): Promise<LocalReminder | undefined> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return undefined;
  const key = PREFIX + taskId;
  const stored = await chrome.storage.local.get([key, 'todoist_reminders_map_v1']);
  if (Object.prototype.hasOwnProperty.call(stored, key)) return stored[key] || undefined;
  return stored.todoist_reminders_map_v1?.[taskId];
}
export async function saveReminder(taskId: string, time: string, title: string): Promise<void> {
  if (!chrome?.alarms || !chrome?.notifications) throw new Error('当前环境不支持浏览器提醒。');
  const timestamp = new Date(time).getTime();
  if (time && (!Number.isFinite(timestamp) || timestamp <= Date.now())) throw new Error('请选择未来的提醒时间。');
  if (time && await chrome.notifications.getPermissionLevel() !== 'granted') throw new Error('请先在浏览器和系统设置中允许通知。');
  const key = PREFIX + taskId, name = REMINDER_ALARM + taskId;
  // One task per key: unrelated task writes cannot overwrite each other.
  await chrome.alarms.clear(name);
  await chrome.storage.local.set({ [key]: time ? { time, title } : null });
  if (time) await chrome.alarms.create(name, { when: timestamp });
}
export function deliverReminder(taskId: string): Promise<void> {
  const pending = inFlight.get(taskId);
  if (pending) return pending;
  const delivery = deliverOnce(taskId).finally(() => inFlight.delete(taskId));
  inFlight.set(taskId, delivery);
  return delivery;
}
async function deliverOnce(taskId: string): Promise<void> {
  const reminder = await readReminder(taskId);
  if (!reminder) return;
  const when = new Date(reminder.time).getTime();
  if (!Number.isFinite(when)) return;
  if (when > Date.now() + 1000) { await chrome.alarms.create(REMINDER_ALARM + taskId, { when }); return; }
  const receipt = RECEIPT + taskId;
  if ((await chrome.storage.local.get(receipt))[receipt] === when) return;
  await chrome.notifications.create(REMINDER_ALARM + taskId, { type: 'basic', iconUrl: chrome.runtime.getURL('assets/icon-128.png'), title: '待办提醒', message: reminder.title || '任务时间已到', priority: 2 });
  const current = await readReminder(taskId);
  await chrome.storage.local.set({ [receipt]: when, ...(current?.time === reminder.time ? { [PREFIX + taskId]: null } : {}) });
}
export async function restoreReminderAlarms(): Promise<void> {
  const stored = await readExtensionSubset(['todoist_reminders_map_v1'], [PREFIX, RECEIPT]);
  const tasks = new Map<string, LocalReminder | null>();
  for (const [id, value] of Object.entries(stored.todoist_reminders_map_v1 || {})) tasks.set(id, value as LocalReminder);
  for (const [key, value] of Object.entries(stored)) if (key.startsWith(PREFIX)) tasks.set(key.slice(PREFIX.length), value as LocalReminder | null);
  for (const [id, value] of tasks) {
    if (!value) continue;
    const time = new Date(value.time).getTime();
    if (Number.isFinite(time) && stored[RECEIPT + id] !== time) await chrome.alarms.create(REMINDER_ALARM + id, { when: Math.max(Date.now() + 1000, time) });
  }
}
