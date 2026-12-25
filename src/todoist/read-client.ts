import { hasExtensionLocalStorage, readStorageWithFallback } from "../core/storage-repo";
import { TODOIST_TOKEN_KEY } from "./settings-keys";
import { TodoistApiError, todoistHttpError } from "./api-error";

const base = "https://api.todoist.com/api/v1";
const maxBytes = 2 * 1024 * 1024;

export async function loadTodoistReadToken(signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  let data: Record<string, unknown>;
  try {
    data = hasExtensionLocalStorage()
      ? await readStorageWithFallback(TODOIST_TOKEN_KEY, { signal })
      : { [TODOIST_TOKEN_KEY]: typeof localStorage !== "undefined" ? localStorage.getItem(TODOIST_TOKEN_KEY) : "" };
  }
  catch {
    signal.throwIfAborted();
    throw new TodoistApiError("configuration");
  }
  signal.throwIfAborted();
  const token = typeof data[TODOIST_TOKEN_KEY] === "string" ? data[TODOIST_TOKEN_KEY].trim() : "";
  if (!/^[!-~]{1,4096}$/.test(token)) throw new TodoistApiError("configuration");
  return token;
}

function readUrl(path: string): URL {
  // 第二道边界：即使内部调用方出错，也不读取凭据或请求任意端点。
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("#")) throw new TodoistApiError("configuration");
  const url = new URL(base + path);
  const route = url.pathname.slice("/api/v1".length);
  if (url.origin !== "https://api.todoist.com" || url.username || url.password || url.pathname !== "/api/v1" + path.split("?")[0]) throw new TodoistApiError("configuration");
  let keys: string[];
  if (["/projects", "/labels"].includes(route)) keys = ["cursor", "limit"];
  else if (route === "/sections") keys = ["project_id", "cursor", "limit"];
  else if (route === "/comments") keys = ["task_id", "project_id", "cursor", "limit"];
  else if (route === "/tasks") keys = ["project_id", "section_id", "parent_id", "label", "cursor", "limit"];
  else if (route === "/tasks/filter") keys = ["query", "lang", "project_id", "section_id", "parent_id", "cursor", "limit"];
  else if (/^\/tasks\/[A-Za-z0-9_-]{1,128}$/.test(route)) keys = [];
  else throw new TodoistApiError("configuration");
  const seen = new Set<string>();
  for (const key of url.searchParams.keys()) {
    if (!keys.includes(key) || seen.has(key)) throw new TodoistApiError("configuration");
    seen.add(key);
  }
  return url;
}

/** 一次任务式查询固定同一 Token 快照，不在多请求之间混入另一账号。 */
export async function createTodoistReadSession(signal: AbortSignal) {
  const token = await loadTodoistReadToken(signal);
  return (path: string, requestSignal: AbortSignal) => requestTodoistJson(readUrl(path), token, requestSignal);
}

/** 单次纯 GET：不导入工作区 singleton，不写存储，不回退旧版、不自动重试。 */
export async function readTodoistJson(path: string, signal: AbortSignal): Promise<unknown> {
  const url = readUrl(path);
  const token = await loadTodoistReadToken(signal);
  return requestTodoistJson(url, token, signal);
}

async function requestTodoistJson(url: URL, token: string, signal: AbortSignal): Promise<unknown> {
  signal.throwIfAborted();
  try {
    const response = await fetch(url.href, {
      method: "GET", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store"
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      throw todoistHttpError(response);
    }
    if (Number(response.headers.get("content-length")) > maxBytes) {
      void response.body?.cancel().catch(() => {});
      throw Object.assign(new Error("Response too large"), { kind: "size" });
    }
    if (!response.body) throw new TodoistApiError("invalid-response");
    const reader = response.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0, body = "";
    try {
      for (;;) {
        signal.throwIfAborted();
        const part = await reader.read();
        if (part.done) break;
        bytes += part.value.byteLength;
        if (bytes > maxBytes) throw Object.assign(new Error("Response too large"), { kind: "size" });
        try { body += decoder.decode(part.value, { stream: true }); }
        catch { throw new TodoistApiError("invalid-response"); }
      }
      signal.throwIfAborted();
      try { return JSON.parse(body + decoder.decode()); }
      catch { throw new TodoistApiError("invalid-response"); }
    } finally {
      void reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof TodoistApiError || (error as { kind?: string })?.kind === "size") throw error;
    throw new TodoistApiError("network");
  }
}
