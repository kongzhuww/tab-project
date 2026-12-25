/** Unified API v1 uses checked; legacy REST responses used is_completed. */
export function isTodoistTaskCompleted(task: { checked?: unknown; is_completed?: unknown }): boolean {
  return typeof task.checked === "boolean" ? task.checked : task.is_completed === true;
}
