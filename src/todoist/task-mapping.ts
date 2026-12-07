import type { TodoistTaskItem } from "./task-list-store";
import { createTaskStartDateReader } from "./task-date-helper";

export interface TodoistRawTask {
  id: string;
  content: string;
  description?: string;
  is_completed?: boolean;
  checked?: boolean;
  due?: {
    date?: string;
    string?: string;
    recurring?: boolean;
  };
  priority?: number;
  labels?: string[];
  project_id?: string;
  section_id?: string;
  url?: string;
  [key: string]: any;
}

/** Unified API v1 uses checked; legacy REST responses used is_completed. */
export function isTodoistTaskCompleted(task: { checked?: unknown; is_completed?: unknown }): boolean {
  return typeof task.checked === "boolean" ? task.checked : task.is_completed === true;
}

export interface TodoistRawProject {
  id: string;
  name: string;
  color?: string;
  order?: number;
  inbox_project?: boolean;
  is_inbox_project?: boolean;
  is_archived?: boolean;
  is_deleted?: boolean;
}

export interface TodoistRawSection {
  id: string;
  name: string;
  project_id: string;
  order?: number;
}

export interface TodoistTimedTask {
  id: string;
  taskId: string;
  title: string;
  durationMinutes: number;
  createdAt: number;
  deadlineAt: number;
  alertedAt: number;
  url?: string;
}

export interface TodoistTimerSnapshot {
  items: TodoistTimedTask[];
  duration: number;
  loaded: boolean;
}

export const TODOIST_PROJECT_COLORS: Record<string, string> = {
  berry_red: "#b8256f",
  red: "#db4035",
  orange: "#ff9933",
  yellow: "#fad000",
  olive_green: "#afb83b",
  lime_green: "#7ecc49",
  green: "#299438",
  mint_green: "#6accbc",
  teal: "#158fad",
  sky_blue: "#14aaf5",
  light_blue: "#96c3eb",
  blue: "#4073ff",
  grape: "#884dff",
  violet: "#af38eb",
  lavender: "#eb96eb",
  magenta: "#e05194",
  salmon: "#ff8d85",
  charcoal: "#808080",
  grey: "#b8b8b8",
  taupe: "#ccac93"
};

export function formatDueText(due?: { date?: string; string?: string; recurring?: boolean }): string {
  if (!due?.date) return due?.string || "";
  const dateStr = String(due.date).slice(0, 10);
  const now = new Date();
  const todayStr = now.toLocaleDateString("en-CA");
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toLocaleDateString("en-CA");

  if (dateStr === todayStr) return "今天";
  if (dateStr === tomorrowStr) return "明天";
  return dateStr;
}

export function todoistResults<T>(payload: any): T[] {
  return Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
}

/** Map raw Todoist API tasks into sorted UI task view items. */
export function mapTodoistTasks(
  rawTasks: TodoistRawTask[],
  nowStr: string,
  orderField: "child_order" | "day_order",
  timedTasks: TodoistTimedTask[],
  formatTimerDeadline: (timed: TodoistTimedTask) => string
): TodoistTaskItem[] {
  const readStartDate = createTaskStartDateReader();
  return [...rawTasks].sort((a, b) => {
    const left = Number(a[orderField]), right = Number(b[orderField]);
    return Number.isFinite(left) && Number.isFinite(right) ? left - right : 0;
  }).map((task) => {
    const dueDateStr = task.due?.date ? String(task.due.date).slice(0, 10) : "";
    const isDueToday = dueDateStr === nowStr;
    const isOverdue = !!(dueDateStr && dueDateStr < nowStr);
    const isRecurring = !!task.due?.recurring;

    const timed = timedTasks.find((item) => String(item.taskId) === String(task.id));

    return {
      id: String(task.id),
      content: task.content || "未命名任务",
      description: task.description || "",
      completed: isTodoistTaskCompleted(task),
      dueDate: task.due?.date || "",
      startDate: readStartDate(String(task.id), task.description || ""),
      dueText: formatDueText(task.due),
      dueString: task.due?.string || formatDueText(task.due),
      isOverdue,
      isDueToday,
      isRecurring,
      priority: task.priority ? Number(task.priority) : 1,
      labels: Array.isArray(task.labels) ? task.labels : [],
      timedDeadlineText: timed ? formatTimerDeadline(timed) : "",
      timedDurationMinutes: timed?.durationMinutes,
      url: task.url || `https://app.todoist.com/app/task/${task.id}`,
      _taskRaw: task
    };
  });
}
