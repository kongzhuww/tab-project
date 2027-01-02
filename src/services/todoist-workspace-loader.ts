/**
 * Todoist workspace snapshot cache reader and online multi-view assembler.
 */

import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { todoistErrorText } from "../todoist/api-error";
import {
  TODOIST_PROJECT_COLORS,
  type TodoistRawProject,
  type TodoistRawSection,
  type TodoistRawTask
} from "../todoist/task-mapping";
import type { TodoistColumnItem, TodoistProjectOption, TodoistTaskItem } from "../todoist/task-list-store";
import type { TodoistWorkspaceView } from "../todoist/workspace";
import type { TodoistWorkspaceData } from "./todoist-core";

export const TODOIST_WORKSPACE_CACHE_KEY = "todoistWorkspaceCacheV3";

export interface TodoistWorkspaceFetchDeps {
  view: TodoistWorkspaceView;
  targetProjectId?: string;
  signal?: AbortSignal;
  getWorkspaceCacheKey: (view: string, projectId?: string) => string;
  getMutationVersion: () => number;
  isCacheInvalidated: () => boolean;
  setCacheInvalidated: (val: boolean) => void;
  setMemoryCache: (key: string, entry: { data: TodoistWorkspaceData; timestamp: number }) => void;
  getActiveProjectId: () => string;
  getActiveProjectName: () => string;
  setActiveProject: (id: string, name: string) => void;
  getInboxProjectId: () => string;
  setInboxProjectId: (id: string) => void;
  setCachedProjects: (projects: TodoistRawProject[]) => void;
  getDefaultSectionName: () => string;
  getProjects: (signal?: AbortSignal) => Promise<TodoistRawProject[]>;
  getSections: (projectId: string, signal?: AbortSignal) => Promise<TodoistRawSection[]>;
  getTasks: (filter?: string, signal?: AbortSignal) => Promise<TodoistRawTask[]>;
  getTasksByProject: (projectId: string, signal?: AbortSignal) => Promise<TodoistRawTask[]>;
  mapTasks: (rawTasks: TodoistRawTask[], nowStr: string, orderField?: "child_order" | "day_order") => TodoistTaskItem[];
  markSynced: () => void;
  getCachedWorkspaceData: (view: TodoistWorkspaceView, targetProjectId?: string) => Promise<TodoistWorkspaceData | null>;
}

/** Read cached Todoist workspace snapshot from memory or extension local storage. */
export async function readCachedTodoistWorkspace(params: {
  view: TodoistWorkspaceView;
  targetProjectId?: string;
  cacheKey: string;
  activeProjectId: string;
  activeProjectName: string;
  memoryCache: Map<string, { data: TodoistWorkspaceData; timestamp: number }>;
  isCacheInvalidated: () => boolean;
  getMutationVersion: () => number;
}): Promise<TodoistWorkspaceData | null> {
  const { view, targetProjectId, cacheKey, activeProjectId, activeProjectName, memoryCache, isCacheInvalidated, getMutationVersion } = params;
  const mem = memoryCache.get(cacheKey);
  if (mem && mem.data) return mem.data;

  if (isCacheInvalidated()) return null;
  const version = getMutationVersion();
  if (hasExtensionLocalStorage()) {
    try {
      const storageKey = `todoistSnapshot:${cacheKey}`;
      const stored = await readExtensionStorage(storageKey);
      if (isCacheInvalidated() || version !== getMutationVersion()) return null;
      const entry = stored[storageKey] as any;
      if (entry?.data?.columns && Array.isArray(entry.data.columns) && Date.now() - entry.timestamp < 30 * 86400000) {
        memoryCache.set(cacheKey, entry);
        if (typeof localStorage !== "undefined") {
          try { localStorage.setItem(`todoist_fast_snapshot:${cacheKey}`, JSON.stringify(entry)); } catch {}
        }
        return entry.data;
      }
    } catch {}
  }

  if (hasExtensionLocalStorage()) {
    try {
      const stored = await readExtensionStorage([TODOIST_WORKSPACE_CACHE_KEY]);
      if (isCacheInvalidated() || version !== getMutationVersion()) return null;
      const cache = (stored[TODOIST_WORKSPACE_CACHE_KEY] || {}) as any;
      const entry = cache[cacheKey] || (view !== "projects" ? cache[view] : null);
      if (entry?.columns && Array.isArray(entry.columns)) {
        const result: TodoistWorkspaceData = {
          columns: entry.columns,
          projects: (cache.projectsMeta?.projects || []).map((p: any) => ({
            id: String(p.id),
            name: p.name,
            color: p.color,
            colorHex: TODOIST_PROJECT_COLORS[p.color || ""] || "#0ea5e9"
          })),
          activeProjectId: cache.projectsMeta?.activeProjectId || targetProjectId || activeProjectId || "",
          activeProjectName: cache.projectsMeta?.activeProjectName || activeProjectName || "",
          availableLabels: Array.from(
            new Set(entry.columns.flatMap((c: any) => c.tasks.flatMap((t: any) => t.labels || [])))
          ).filter(Boolean) as string[]
        };
        memoryCache.set(cacheKey, { data: result, timestamp: entry.savedAt || Date.now() });
        return result;
      }
    } catch {}
  }
  return null;
}

/** Fetch live Todoist projects/sections/tasks in parallel and assemble workspace view columns. */
export async function fetchTodoistWorkspaceOnline(deps: TodoistWorkspaceFetchDeps): Promise<TodoistWorkspaceData> {
  const { view, targetProjectId, signal } = deps;
  const version = deps.getMutationVersion();
  const ensureCurrent = () => {
    signal?.throwIfAborted();
    if (version !== deps.getMutationVersion()) throw new Error("任务位置已变化，旧看板读取失效");
  };
  ensureCurrent();
  const cacheKey = deps.getWorkspaceCacheKey(view, targetProjectId);

  try {
    const effectiveProjId = targetProjectId || deps.getActiveProjectId();
    const nowStr = new Date().toLocaleDateString("en-CA");

    const projectsPromise = deps.getProjects(signal);
    let sectionsPromise: Promise<TodoistRawSection[]>;
    let tasksPromise: Promise<TodoistRawTask[]>;

    if (view === "projects" && effectiveProjId) {
      sectionsPromise = deps.getSections(effectiveProjId, signal);
      tasksPromise = deps.getTasksByProject(effectiveProjId, signal);
    } else if (view === "today") {
      sectionsPromise = Promise.resolve([]);
      tasksPromise = deps.getTasks("today | overdue", signal);
    } else {
      const inboxId = deps.getInboxProjectId();
      if (inboxId) {
        sectionsPromise = deps.getSections(inboxId, signal);
        tasksPromise = deps.getTasksByProject(inboxId, signal);
      } else {
        sectionsPromise = Promise.resolve([]);
        tasksPromise = Promise.resolve([]);
      }
    }

    const [rawProjects, initialSections, initialTasks] = await Promise.all([
      projectsPromise,
      sectionsPromise,
      tasksPromise
    ]);
    ensureCurrent();

    const userProjects = rawProjects.filter(
      (p) => !p.inbox_project && !p.is_inbox_project && !/^(Inbox|收件箱)$/i.test(p.name) && !p.is_archived && !p.is_deleted
    );
    deps.setCachedProjects(userProjects);

    const projectOptions: TodoistProjectOption[] = userProjects.map((p) => ({
      id: String(p.id),
      name: p.name,
      color: p.color,
      colorHex: TODOIST_PROJECT_COLORS[p.color || ""] || "#0ea5e9"
    }));

    const currentActiveId = deps.getActiveProjectId();
    if (targetProjectId) {
      const found = userProjects.find((p) => String(p.id) === String(targetProjectId));
      deps.setActiveProject(String(targetProjectId), found?.name || "");
    } else if (currentActiveId && userProjects.some((p) => String(p.id) === String(currentActiveId))) {
      const found = userProjects.find((p) => String(p.id) === String(currentActiveId));
      deps.setActiveProject(currentActiveId, found?.name || deps.getActiveProjectName() || "");
    } else if (userProjects.length > 0) {
      deps.setActiveProject(String(userProjects[0].id), userProjects[0].name);
    } else {
      deps.setActiveProject("", "");
    }

    const resolvedActiveId = deps.getActiveProjectId();
    let columns: TodoistColumnItem[] = [];

    if (view === "projects" && resolvedActiveId) {
      let sections = initialSections;
      let tasks = initialTasks;
      if (effectiveProjId !== resolvedActiveId || (initialSections.length === 0 && initialTasks.length === 0)) {
        const [sec, tsk] = await Promise.all([
          deps.getSections(resolvedActiveId, signal),
          deps.getTasksByProject(resolvedActiveId, signal)
        ]);
        sections = sec;
        tasks = tsk;
      }

      columns.push({
        projectId: resolvedActiveId,
        sectionId: "",
        title: deps.getDefaultSectionName(),
        tasks: deps.mapTasks(tasks.filter((t) => !t.section_id), nowStr)
      });

      for (const sec of sections) {
        columns.push({
          projectId: resolvedActiveId,
          sectionId: String(sec.id),
          title: sec.name,
          tasks: deps.mapTasks(tasks.filter((t) => String(t.section_id) === String(sec.id)), nowStr)
        });
      }
    } else if (view === "today") {
      const tasks = initialTasks;
      const overdueTasks = tasks.filter((t) => {
        const d = t.due?.date ? String(t.due.date).slice(0, 10) : "";
        return d && d < nowStr;
      });
      const todayTasks = tasks.filter((t) => {
        const d = t.due?.date ? String(t.due.date).slice(0, 10) : "";
        return d === nowStr || (!d && t.due?.string);
      });

      columns = [
        { sectionId: "overdue", title: "已逾期", tasks: deps.mapTasks(overdueTasks, nowStr, "day_order") },
        { sectionId: "today", title: "今天", tasks: deps.mapTasks(todayTasks, nowStr, "day_order") }
      ];
    } else {
      const inbox = rawProjects.find((p) => p.inbox_project || p.is_inbox_project) || rawProjects.find((p) => /^(Inbox|收件箱)$/i.test(p.name));
      if (inbox) {
        const actualInboxId = String(inbox.id);
        const prevInboxId = deps.getInboxProjectId();
        deps.setInboxProjectId(actualInboxId);
        if (typeof localStorage !== "undefined") {
          try { localStorage.setItem("todoist_inbox_project_id", actualInboxId); } catch {}
        }

        let sections = initialSections;
        let tasks = initialTasks;
        if (!prevInboxId || (initialSections.length === 0 && initialTasks.length === 0)) {
          const [sec, tsk] = await Promise.all([
            deps.getSections(actualInboxId, signal),
            deps.getTasksByProject(actualInboxId, signal)
          ]);
          sections = sec;
          tasks = tsk;
        }

        columns.push({
          projectId: actualInboxId,
          sectionId: "",
          title: deps.getDefaultSectionName(),
          tasks: deps.mapTasks(tasks.filter((t) => !t.section_id), nowStr)
        });
        for (const sec of sections) {
          columns.push({
            projectId: actualInboxId,
            sectionId: String(sec.id),
            title: sec.name,
            tasks: deps.mapTasks(tasks.filter((t) => String(t.section_id) === String(sec.id)), nowStr)
          });
        }
      } else {
        const tasks = await deps.getTasks(undefined, signal);
        const inboxTasks = tasks.filter((t) => !t.section_id);
        columns = [
          { sectionId: "", title: "收件箱", tasks: deps.mapTasks(inboxTasks, nowStr) }
        ];
      }
    }

    ensureCurrent();
    const availableLabels = Array.from(
      new Set(columns.flatMap((c) => c.tasks.flatMap((t) => t.labels || [])))
    ).filter(Boolean);

    const result: TodoistWorkspaceData = {
      columns,
      projects: projectOptions,
      activeProjectId: deps.getActiveProjectId(),
      activeProjectName: deps.getActiveProjectName(),
      availableLabels
    };

    const specificCacheKey = deps.getWorkspaceCacheKey(view, deps.getActiveProjectId());
    const entry = { data: result, timestamp: Date.now() };
    deps.setMemoryCache(specificCacheKey, entry);
    if (cacheKey !== specificCacheKey) deps.setMemoryCache(cacheKey, entry);
    deps.setCacheInvalidated(false);

    if (typeof localStorage !== "undefined") {
      try {
        const entryJson = JSON.stringify(entry);
        localStorage.setItem(`todoist_fast_snapshot:${specificCacheKey}`, entryJson);
        if (cacheKey !== specificCacheKey) {
          localStorage.setItem(`todoist_fast_snapshot:${cacheKey}`, entryJson);
        }
      } catch {}
    }

    if (hasExtensionLocalStorage()) {
      try {
        await writeExtensionStorage({
          [`todoistSnapshot:${specificCacheKey}`]: entry,
          [`todoistSnapshot:${cacheKey}`]: entry
        });
      } catch (error) { console.warn("[Todoist] Snapshot persistence failed", error); }
      ensureCurrent();
    }
    deps.markSynced();

    return result;
  } catch (netErr: any) {
    ensureCurrent();
    console.warn("[TodoistService] Online fetch failed, fallback to local cache:", netErr);
    if (deps.isCacheInvalidated()) throw netErr;
    const cached = await deps.getCachedWorkspaceData(view, targetProjectId);
    if (cached) return { ...cached, readWarning: todoistErrorText(netErr) };
    throw netErr;
  }
}
