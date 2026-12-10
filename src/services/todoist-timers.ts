/**
 * Todoist Pomodoro / timed task persistence and subscriber state store.
 */

import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import type { TodoistRawTask, TodoistTimedTask, TodoistTimerSnapshot } from "../todoist/task-mapping";

export const TODOIST_TIMED_TASKS_KEY = "todoistTimedTasksV1";
export const TODOIST_TIMER_DURATION_KEY = "todoistTimerDurationV1";

/** Manage timed Pomodoro tasks and notify subscribers on state transitions. */
export class TodoistTimerManager {
  public duration = 30;
  public timedTasks: TodoistTimedTask[] = [];
  public loaded = false;
  private readonly listeners = new Set<(snapshot: TodoistTimerSnapshot) => void>();

  public async init(): Promise<void> {
    if (!hasExtensionLocalStorage()) return;
    try {
      const stored = await readExtensionStorage([TODOIST_TIMED_TASKS_KEY, TODOIST_TIMER_DURATION_KEY]);
      if (Array.isArray(stored[TODOIST_TIMED_TASKS_KEY])) {
        this.timedTasks = stored[TODOIST_TIMED_TASKS_KEY] as TodoistTimedTask[];
      }
      if (stored[TODOIST_TIMER_DURATION_KEY]) {
        this.duration = Number(stored[TODOIST_TIMER_DURATION_KEY]) || 30;
      }
      this.loaded = true;
      this.emitState();
    } catch {}
  }

  public getSnapshot(): TodoistTimerSnapshot {
    return {
      items: [...this.timedTasks].sort((a, b) => a.deadlineAt - b.deadlineAt),
      duration: this.duration,
      loaded: this.loaded
    };
  }

  public async setDuration(minutes: number): Promise<number> {
    this.duration = Math.max(5, Math.min(480, Math.round(minutes / 5) * 5));
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({ [TODOIST_TIMER_DURATION_KEY]: this.duration });
    }
    this.emitState();
    return this.duration;
  }

  public async createTimer(
    title: string,
    duration: number,
    createTask: (payload: { content: string }) => Promise<TodoistRawTask>
  ): Promise<TodoistTimedTask> {
    const content = title.trim();
    if (!content) throw new Error("请输入任务名称");
    const rawTask = await createTask({ content });
    const now = Date.now();
    const item: TodoistTimedTask = {
      id: `timer-${rawTask.id}`,
      taskId: String(rawTask.id),
      title: content,
      durationMinutes: duration,
      createdAt: now,
      deadlineAt: now + duration * 60000,
      alertedAt: 0,
      url: rawTask.url
    };
    this.timedTasks.push(item);
    await this.persist();
    return item;
  }

  public async completeTimer(
    timerId: string,
    completeTask: (taskId: string) => Promise<void>,
    onRemoved: (taskId: string) => void
  ): Promise<void> {
    const item = this.timedTasks.find((t) => t.id === timerId);
    if (!item) return;
    await completeTask(item.taskId);
    this.timedTasks = this.timedTasks.filter((t) => t.id !== timerId);
    await this.persist();
    onRemoved(item.taskId);
  }

  public async snoozeTimer(timerId: string, minutes = 5): Promise<TodoistTimedTask> {
    const item = this.timedTasks.find((t) => t.id === timerId);
    if (!item) throw new Error("限时任务不存在");
    item.deadlineAt = Date.now() + Math.max(1, minutes) * 60000;
    item.alertedAt = 0;
    await this.persist();
    return item;
  }

  public async claimExpiredTimer(timerId: string): Promise<TodoistTimedTask | null> {
    const item = this.timedTasks.find((t) => t.id === timerId);
    if (!item || item.deadlineAt > Date.now() || item.alertedAt > 0) return null;
    item.alertedAt = Date.now();
    await this.persist();
    return { ...item };
  }

  public subscribe(listener: (snapshot: TodoistTimerSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  public formatDeadline(item: TodoistTimedTask): string {
    const date = new Date(item.deadlineAt);
    if (!Number.isFinite(date.getTime())) return "";
    const now = new Date();
    const clock = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
    if (date.toDateString() === now.toDateString()) return `截止 ${clock}`;
    return `截止 ${date.toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })} ${clock}`;
  }

  private async persist(): Promise<void> {
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({ [TODOIST_TIMED_TASKS_KEY]: this.timedTasks });
    }
    this.emitState();
  }

  private emitState(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((l) => {
      try { l(snap); } catch {}
    });
  }
}
