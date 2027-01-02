export type TodoistWorkspaceView = "inbox" | "today" | "projects";
export const TODOIST_VIEW_KEY = "todoist_last_active_view";

export function normalizeTodoistView(value: unknown): TodoistWorkspaceView {
  return value === "projects" || value === "today" ? value : "inbox";
}

export function initialTodoistView(): TodoistWorkspaceView {
  try { return normalizeTodoistView(localStorage.getItem(TODOIST_VIEW_KEY)); }
  catch { return "inbox"; }
}
