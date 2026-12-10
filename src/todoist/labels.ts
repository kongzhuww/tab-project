import { reactive, readonly } from "vue";
import { todoistModuleState } from "./module-state";
import { todoistService } from "../services/todoist.service";
import { ReadSessionSlot } from "../core/read-session";

export interface TodoistLabelView {
  id: string;
  name: string;
}

export interface TodoistLabelActions {
  startDrag?(name: string, event: DragEvent): void;
}

export interface TodoistLabelController {
  update(labels: readonly TodoistLabelView[]): void;
  refresh(force?: boolean): Promise<void>;
  setActions(actions: TodoistLabelActions): void;
  setMounted(mounted: boolean): void;
  startDrag(name: string, event: DragEvent): void;
  readonly active: boolean;
}

const state = reactive<{ labels: TodoistLabelView[] }>({ labels: [] });
let actions: TodoistLabelActions = {};
let active = false;
const labelReadSlot = new ReadSessionSlot();
export function cancelTodoistLabelReads() {
  labelReadSlot.cancel();
}

const LABELS_CACHE_KEY = "todoist_labels_cache_v1";

function update(labels: readonly TodoistLabelView[]): void {
  state.labels = labels.map((label) => ({ ...label }));
}

async function refresh(force = false): Promise<void> {
  if (!todoistModuleState.active) return;
  if (!force && typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(LABELS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          update(parsed);
          return;
        }
      }
    } catch {}
  }
  const sessionSnapshot = todoistModuleState.session;
  const readSession = labelReadSlot.begin({
    isCurrent: () => todoistModuleState.active && sessionSnapshot === todoistModuleState.session
  });
  try {
    const list = await todoistService.getLabels(readSession.signal);
    if (readSession.current() && Array.isArray(list)) {
      const mapped = list.map((l) => ({ id: l.id, name: l.name }));
      update(mapped);
      if (typeof localStorage !== "undefined") {
        try { localStorage.setItem(LABELS_CACHE_KEY, JSON.stringify(mapped)); } catch {}
      }
    }
  } catch (err) {
    if (readSession.current()) console.warn("[Todoist Labels] Cloud refresh failed.");
  } finally { readSession.finish(); }
}

function setActions(nextActions: TodoistLabelActions): void { actions = Object.freeze({ ...nextActions }); }
function setMounted(mounted: boolean): void { active = mounted; }
function startDrag(name: string, event: DragEvent): void { actions.startDrag?.(name, event); }

export const todoistLabelState = readonly(state);
export const todoistLabelController: TodoistLabelController = Object.freeze({
  update, refresh, setActions, setMounted, startDrag,
  get active() { return active; }
});
