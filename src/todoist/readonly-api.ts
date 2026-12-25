import { deadlineSignal } from "../core/http-timeout";
import { isTodoistTaskCompleted } from "./task-status";

export interface TodoistReadOnlyDeps {
  json: (path: string, signal: AbortSignal) => Promise<unknown>;
  session?: (signal: AbortSignal) => Promise<TodoistReadOnlyDeps["json"]>;
}
class InputError extends Error {}
const failure = (code: string, message: string, extra: Record<string, unknown> = {}) => ({ ok: false as const, error: { code, message }, ...extra });
const clean = (value: unknown, max = 200) => typeof value === "string" ? value.slice(0, max) : "";

function text(value: unknown, name: string, max = 200): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new InputError(`${name} 必须是 1–${max} 字符的非空文本`);
  return value.trim();
}
function id(value: unknown, name: string, required = false): string | undefined {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new InputError(`${name} 必须是有效的 Todoist ID 字符串，不能转为数字或提供链接`);
  return value;
}
function cursor(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || !value || value.length > 4096 || /[\s\u0000-\u001f\u007f]/.test(value)) throw new InputError("cursor 必须原样使用上一页返回的非空游标");
  return value;
}
function integer(value: unknown, fallback: number, max: number, name: string, min = 1) {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max) throw new InputError(`${name} 必须在 ${min}–${max} 之间`);
  return Number(value);
}
function body(value: unknown, max: number) {
  const content = typeof value === "string" ? value : "";
  return { text: content.slice(0, max), complete: content.length <= max, characters: content.length };
}
function responseId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value) ? value : null;
}
function record(raw: any, field: string) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !responseId(raw.id) || typeof raw[field] !== "string") throw new Error("Invalid Todoist object");
}
function mapError(error: unknown) {
  if (error instanceof InputError) return failure("BAD_INPUT", error.message);
  const e = error as { name?: string; kind?: string; status?: number; retryAfterMs?: number };
  if (e?.name === "AbortError" || e?.name === "TimeoutError" || ["timeout", "cancelled"].includes(e?.kind || "")) return failure("TIMEOUT", "Todoist 读取超时或取消，已停止本次请求");
  if (e?.kind === "configuration") return failure("NEED_SETUP", "Todoist Token 未配置、格式异常或设置读取失败；未改用匿名请求");
  if (e?.status === 403) return failure("FORBIDDEN", "Todoist 拒绝访问，请检查账号权限；未扩大权限或切换账号");
  if (e?.kind === "auth" || e?.status === 401) return failure("NEED_LOGIN", "Todoist Token 已失效或需要重新验证，请由用户检查账号设置");
  if (e?.kind === "rate-limit" || e?.status === 429) return failure("RATE_LIMITED", "Todoist 请求受限，未自动重试", { retryAfterMs: Math.min(86400000, Math.max(1000, Number.isFinite(e.retryAfterMs) ? e.retryAfterMs! : 60000)) });
  if (e?.kind === "not-found" || e?.status === 404 || e?.status === 410) return failure("NOT_FOUND", "Todoist 资源不存在、不可访问或接口不可用；未回退旧接口或全量任务");
  if (e?.status === 400 || e?.status === 422) return failure("BAD_INPUT", "Todoist 拒绝参数或游标；续读须保持同一账号、筛选条件和 limit");
  if (e?.kind === "size") return failure("LIMIT_EXCEEDED", "Todoist 响应或本页结果超过读取上限，未丢弃数据后假称完整");
  return failure("UPSTREAM_ERROR", "Todoist 读取失败或响应格式异常，请检查网络或稍后手动重读");
}

function project(raw: any) {
  record(raw, "name");
  const name = body(raw.name, 200);
  return { id: raw.id as string, name: name.text, nameComplete: name.complete, parentId: responseId(raw.parent_id), color: clean(raw.color, 50), isInbox: Boolean(raw.inbox_project ?? raw.is_inbox_project), isArchived: Boolean(raw.is_archived), url: `https://app.todoist.com/app/project/${raw.id}` };
}
function section(raw: any) {
  record(raw, "name");
  if (!responseId(raw.project_id)) throw new Error("Missing section project");
  const name = body(raw.name, 200);
  return { id: raw.id as string, projectId: raw.project_id as string, name: name.text, nameComplete: name.complete };
}
function label(raw: any) {
  record(raw, "name");
  const name = body(raw.name, 200);
  return { id: raw.id as string, name: name.text, nameComplete: name.complete, color: clean(raw.color, 50), isFavorite: Boolean(raw.is_favorite) };
}
function task(raw: any, detail = false) {
  record(raw, "content");
  const content = body(raw.content, 1000), description = body(raw.description, 4000);
  const labels = Array.isArray(raw.labels) ? raw.labels : [];
  return {
    id: raw.id as string, projectId: responseId(raw.project_id), sectionId: responseId(raw.section_id), parentId: responseId(raw.parent_id),
    content: content.text, contentComplete: content.complete, completed: isTodoistTaskCompleted(raw),
    priority: Number.isInteger(raw.priority) && raw.priority >= 1 && raw.priority <= 4 ? raw.priority : null,
    labels: labels.slice(0, 20).filter((v: unknown) => typeof v === "string").map((v: string) => v.slice(0, 100)),
    labelsComplete: labels.length <= 20 && labels.every((v: unknown) => typeof v === "string" && v.length <= 100),
    due: raw.due && typeof raw.due === "object" ? {
      date: clean(raw.due.date, 64) || null, datetime: clean(raw.due.datetime, 64) || null,
      timezone: clean(raw.due.timezone, 100) || null, isRecurring: Boolean(raw.due.is_recurring ?? raw.due.recurring)
    } : null,
    deadline: raw.deadline?.date ? { date: clean(raw.deadline.date, 64) } : null,
    url: `https://app.todoist.com/app/task/${raw.id}`,
    ...(detail ? { description: description.text, descriptionComplete: description.complete, descriptionCharacters: description.characters } : { hasDescription: description.characters > 0 })
  };
}
function comment(raw: any) {
  record(raw, "content");
  const content = body(raw.content, 4000);
  return {
    id: raw.id as string, taskId: responseId(raw.item_id ?? raw.task_id), projectId: responseId(raw.project_id),
    content: content.text, contentComplete: content.complete, contentCharacters: content.characters,
    postedAt: clean(raw.posted_at, 64) || null, authorId: responseId(raw.posted_uid),
    hasAttachment: Boolean(raw.file_attachment ?? raw.attachment)
  };
}

export function createTodoistReadOnlyApi(deps: TodoistReadOnlyDeps) {
  async function bounded(input: unknown, keys: string[], run: (args: Record<string, unknown>, signal: AbortSignal) => Promise<any>) {
    let deadline: ReturnType<typeof deadlineSignal> | undefined;
    let onAbort: (() => void) | undefined;
    try {
      if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("参数必须为对象");
      for (const key of Object.keys(input)) if (![...keys, "timeoutMs"].includes(key)) throw new InputError(`不支持的参数：${key}`);
      const args = input as Record<string, unknown>;
      deadline = deadlineSignal(integer(args.timeoutMs, 15000, 30000, "timeoutMs", 100), { abortOnDispose: true });
      const signal = deadline.signal;
      const aborted = new Promise<never>((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener("abort", onAbort, { once: true });
      });
      return await Promise.race([run(args, signal), aborted]);
    } catch (error) { return mapError(error); }
    finally {
      if (onAbort) deadline?.signal.removeEventListener("abort", onAbort);
      deadline?.dispose();
    }
  }

  async function page(path: string, args: Record<string, unknown>, params: URLSearchParams, signal: AbortSignal, field: string, normalize: (item: any) => unknown, read = deps.json) {
    const limit = integer(args.limit, 10, 20, "limit"), continuation = cursor(args.cursor);
    params.set("limit", String(limit));
    if (continuation) params.set("cursor", continuation);
    const raw: any = await read(`${path}?${params}`, signal);
    signal.throwIfAborted();
    if (!raw || !Array.isArray(raw.results) || !Object.hasOwn(raw, "next_cursor") || (raw.next_cursor !== null && (typeof raw.next_cursor !== "string" || !raw.next_cursor || raw.next_cursor.length > 4096 || /[\s\u0000-\u001f\u007f]/.test(raw.next_cursor)))) throw new Error("Invalid paginated response");
    if (raw.results.length > limit) throw Object.assign(new Error("Oversized page"), { kind: "size" });
    if (continuation && raw.next_cursor === continuation) throw new Error("Non-advancing cursor");
    const hasMore = raw.next_cursor !== null;
    return {
      ok: true, apiVersion: 1, source: `todoist-${field}`, untrustedContent: true, personalData: true,
      limit, [field]: raw.results.map(normalize), hasMore, nextCursor: raw.next_cursor,
      scope: "one-page-token-visible", complete: !hasMore
    };
  }

  return Object.freeze({
    queryTasks: (input: unknown) => {
      let requestsUsed = 0;
      const coverage: { stage: string; pagesRead: number; nextCursor: string | null; complete: boolean }[] = [];
      let stage = "validation";
      return bounded(input, ["projectId", "projectName", "sectionId", "sectionName", "filter", "lang", "cursor", "limit", "maxRequests"], async (args, signal) => {
        const projectId = id(args.projectId, "projectId"), projectName = text(args.projectName, "projectName");
        const sectionId = id(args.sectionId, "sectionId"), sectionName = text(args.sectionName, "sectionName");
        const filter = text(args.filter, "filter", 1024), lang = text(args.lang, "lang", 35);
        const continuation = cursor(args.cursor), limit = integer(args.limit, 10, 20, "limit");
        const maxRequests = integer(args.maxRequests, 5, 8, "maxRequests");
        if (projectId && projectName || sectionId && sectionName) throw new InputError("名称与对应 ID 不能同时提供");
        if (!projectId && !projectName && !sectionId && !sectionName) throw new InputError("请指定项目或分区名称/ID；直接日期筛选用 listTasks");
        if (lang && (!filter || !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(lang))) throw new InputError("lang 仅用于筛选表达式且必须是语言标签");
        if (continuation && (projectName || sectionName)) throw new InputError("带游标续读请使用返回的 resolvedScope ID，不能按名称重新定位后续读");
        const read = deps.session ? await deps.session(signal) : deps.json;
        const budgetRead = async (path: string, s: AbortSignal) => {
          s.throwIfAborted();
          if (requestsUsed >= maxRequests) throw Object.assign(new Error("Budget exhausted"), { queryBudget: true });
          requestsUsed++;
          return read(path, s);
        };
        const normalizeName = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
        const match = async (path: string, params: URLSearchParams, name: string, field: "projects" | "sections", mapper: typeof project | typeof section) => {
          stage = field;
          const scan = { stage, pagesRead: 0, nextCursor: null as string | null, complete: false };
          coverage.push(scan);
          let next: string | undefined;
          const candidates: any[] = [], seenIds = new Set<string>(), seenCursors = new Set<string>();
          do {
            // 至少保留一次请求给任务；预算不足不能认定唯一或不存在。
            if (requestsUsed >= maxRequests - 1) return { ok: false as const, error: { code: "INCOMPLETE_SEARCH", message: "目录定位预算不足；请指定 ID 或扩大 maxRequests" }, candidates, complete: false };
            const result = await page(path, { limit: 20, ...(next ? { cursor: next } : {}) }, new URLSearchParams(params), signal, field, mapper, budgetRead);
            scan.pagesRead++; scan.nextCursor = result.nextCursor; scan.complete = !result.hasMore;
            for (const item of result[field] as any[]) {
              if (item.nameComplete === false) return { ok: false as const, error: { code: "INCOMPLETE_SEARCH", message: "目录名称被截断，不能判定完整匹配" }, candidates, complete: false };
              if (!seenIds.has(item.id) && normalizeName(item.name) === normalizeName(name)) candidates.push(item);
              seenIds.add(item.id);
            }
            if (candidates.length > 1) return { ok: false as const, error: { code: "AMBIGUOUS_MATCH", message: "存在同名项目或分区，请按候选 ID 选择；未读取候选任务" }, candidates: candidates.slice(0, 20), candidatesTruncated: candidates.length > 20, complete: false };
            if (result.hasMore && seenCursors.has(result.nextCursor)) throw new Error("Repeated directory cursor");
            next = result.nextCursor ?? undefined;
            if (next) seenCursors.add(next);
          } while (next);
          if (!candidates.length) return { ok: false as const, error: { code: "NOT_FOUND", message: "当前 Token 可见目录没有该精确名称；未改读全部任务" }, candidates, complete: true };
          return { ok: true as const, item: candidates[0] };
        };
        let selectedProject = projectId, selectedSection = sectionId;
        if (projectName) {
          const result = await match("/projects", new URLSearchParams(), projectName, "projects", project);
          if (!result.ok) return result;
          selectedProject = result.item.id;
        }
        if (sectionName) {
          const params = new URLSearchParams();
          if (selectedProject) params.set("project_id", selectedProject);
          const result = await match("/sections", params, sectionName, "sections", section);
          if (!result.ok) return result;
          selectedSection = result.item.id;
          selectedProject ??= result.item.projectId;
        }
        stage = "tasks";
        const params = new URLSearchParams();
        if (selectedProject) params.set("project_id", selectedProject);
        if (selectedSection) params.set("section_id", selectedSection);
        if (filter) { params.set("query", filter); params.set("lang", lang || "en"); }
        const result = await page(filter ? "/tasks/filter" : "/tasks", { limit, ...(continuation ? { cursor: continuation } : {}) }, params, signal, "tasks", raw => task(raw), budgetRead);
        const resolvedScope = { ...(selectedProject ? { projectId: selectedProject } : {}), ...(selectedSection ? { sectionId: selectedSection } : {}) };
        return { ...result, resolvedScope, ...(result.hasMore ? { continuation: { ...resolvedScope, ...(filter ? { filter, lang: lang || "en" } : {}), limit, cursor: result.nextCursor } } : {}) };
      }).then(result => ({
        ...result, source: "todoist-query-tasks", untrustedContent: true, personalData: true, stage, requestsUsed,
        ...(!result.ok && result.complete === undefined ? { complete: false } : {}),
        coverage: coverage.map(item => ({ ...item }))
      }));
    },
    listProjects: (input: unknown) => bounded(input, ["cursor", "limit"], (args, signal) => page("/projects", args, new URLSearchParams(), signal, "projects", project)),
    listSections: (input: unknown) => bounded(input, ["projectId", "cursor", "limit"], (args, signal) => {
      const projectId = id(args.projectId, "projectId", true)!;
      return page("/sections", args, new URLSearchParams({ project_id: projectId }), signal, "sections", section);
    }),
    listTasks: (input: unknown) => bounded(input, ["filter", "lang", "projectId", "sectionId", "parentId", "label", "cursor", "limit"], (args, signal) => {
      const filter = text(args.filter, "filter", 1024), lang = text(args.lang, "lang", 35), labelName = text(args.label, "label", 100);
      if (lang && (!filter || !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(lang))) throw new InputError("lang 仅用于筛选表达式，且必须是有效语言标签");
      if (filter && labelName) throw new InputError("filter 与 label 不能混用；请将标签条件写入 filter，避免静默忽略");
      const params = new URLSearchParams();
      for (const [key, name] of [["projectId", "project_id"], ["sectionId", "section_id"], ["parentId", "parent_id"]]) {
        const value = id(args[key], key);
        if (value) params.set(name, value);
      }
      if (filter) { params.set("query", filter); params.set("lang", lang || "en"); }
      if (labelName) params.set("label", labelName);
      return page(filter ? "/tasks/filter" : "/tasks", args, params, signal, "tasks", raw => task(raw));
    }),
    getTask: (input: unknown) => bounded(input, ["taskId"], async (args, signal) => {
      const taskId = id(args.taskId, "taskId", true)!;
      const raw = await deps.json(`/tasks/${encodeURIComponent(taskId)}`, signal);
      signal.throwIfAborted();
      const result = task(raw, true);
      if (result.id !== taskId) throw new Error("Task identity mismatch");
      return { ok: true, apiVersion: 1, source: "todoist-task", untrustedContent: true, personalData: true, task: result };
    }),
    listLabels: (input: unknown) => bounded(input, ["cursor", "limit"], (args, signal) => page("/labels", args, new URLSearchParams(), signal, "labels", label)),
    listComments: (input: unknown) => bounded(input, ["taskId", "projectId", "cursor", "limit"], (args, signal) => {
      const taskId = id(args.taskId, "taskId"), projectId = id(args.projectId, "projectId");
      if (Boolean(taskId) === Boolean(projectId)) throw new InputError("taskId 与 projectId 必须且只能提供一个");
      return page("/comments", args, new URLSearchParams(taskId ? { task_id: taskId } : { project_id: projectId! }), signal, "comments", comment);
    })
  });
}
