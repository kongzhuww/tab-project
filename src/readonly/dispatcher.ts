import { readOnlyApi } from "./api";
import { READ_VIEWS, projectReadResult, type ReadView } from "./view";
import { READONLY_CONTROL_METHODS, READONLY_CONTRACT_ID, READONLY_PROTOCOL, READONLY_CODE_VERSION, READONLY_CALL_KEYS, READONLY_BUDGET, READONLY_OUTPUT_DEFAULTS } from "./catalog";
import { addReadLinks } from "./links";
import { addReadGuidance } from "./guidance";

const fail = (code: string, message: string) => ({ ok: false, error: { code, message } });
const object = (value: unknown): value is Record<string, any> => Boolean(value && typeof value === "object" && !Array.isArray(value));
const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

export function validateReadCall(value: unknown, registry = readOnlyApi) {
  if (!object(value) || Object.keys(value).some(k => !READONLY_CALL_KEYS.includes(k))) throw new Error("Call must contain only method, params, view");
  if (typeof value.method !== "string" || value.method.length > 100) throw new Error("method is required");
  const view = (value.view ?? "summary") as ReadView;
  if (!READ_VIEWS.includes(view)) throw new Error("view must be summary, titles, status or full");
  const params = { ...(value.params ?? {}) };
  if (value.params !== undefined && !object(value.params)) throw new Error("params must be a bounded JSON object");
  if (!object(params) || bytes(params) > 48 * 1024) throw new Error("params must be a bounded JSON object");
  if (!READONLY_CONTROL_METHODS.includes(value.method) && !Object.hasOwn(registry.capabilities().methods, value.method)) throw new Error("Method is not in the read-only whitelist");
  const budget = value.budget;
  const maxCharsDefault = READONLY_OUTPUT_DEFAULTS[view];
  let maxChars = maxCharsDefault;
  if (budget !== undefined) {
    if (!object(budget) || Object.keys(budget).some(k => !Object.hasOwn(READONLY_BUDGET, k))) throw new Error("budget accepts maxItems, maxChars, timeoutMs, maxRequests only");
    for (const [key, { min, max }] of Object.entries(READONLY_BUDGET)) {
      if (budget[key] !== undefined && (!Number.isSafeInteger(budget[key]) || budget[key] < min || budget[key] > max)) throw new Error(`budget.${key} must be ${min}-${max}`);
    }
    if (budget.maxChars !== undefined) maxChars = budget.maxChars;
    if (budget.maxRequests !== undefined) {
      const meta: any = registry.capabilities().methods[value.method as keyof ReturnType<typeof registry.capabilities>["methods"]];
      if (!meta?.optional?.includes("maxRequests")) throw new Error("budget.maxRequests only applies to methods declaring maxRequests; see help");
      if (params.maxRequests !== undefined && (!Number.isSafeInteger(params.maxRequests) || params.maxRequests < 1)) throw new Error("invalid params.maxRequests");
      params.maxRequests = Math.min(params.maxRequests ?? meta.defaults?.maxRequests ?? budget.maxRequests, budget.maxRequests);
    }
    if (budget.maxItems !== undefined) {
      const meta: any = registry.capabilities().methods[value.method as keyof ReturnType<typeof registry.capabilities>["methods"]];
      if (!meta?.optional?.includes("limit")) throw new Error("budget.maxItems only applies to paginated list methods with limit");
      if ((params.cursor || params.offset) && params.limit === undefined) throw new Error("cursor continuation requires explicit unchanged limit when using maxItems");
      if (params.limit !== undefined && (!Number.isSafeInteger(params.limit) || params.limit > budget.maxItems)) throw new Error("params.limit exceeds maxItems or is invalid; do not change a cursor's page size");
      params.limit ??= Math.min(meta.defaults?.limit ?? 10, budget.maxItems);
    }
    if (budget.timeoutMs !== undefined && !READONLY_CONTROL_METHODS.includes(value.method)) {
      if (params.timeoutMs !== undefined && (!Number.isSafeInteger(params.timeoutMs) || params.timeoutMs < 100 || params.timeoutMs > 30000)) throw new Error("invalid params.timeoutMs");
      params.timeoutMs = Math.min(params.timeoutMs ?? 15000, budget.timeoutMs);
    }
  }
  return { method: value.method, params, view: view as ReadView, maxChars };
}

async function invoke(call: ReturnType<typeof validateReadCall>, signal: AbortSignal | undefined, registry: typeof readOnlyApi) {
  if (signal?.aborted) return fail("CANCELLED", "读取已取消，未启动此项");
  if (call.method === "diagnostics") {
    if (Object.keys(call.params).length) return fail("BAD_INPUT", "diagnostics 不接受账号参数");
    return { ok: true, protocol: READONLY_PROTOCOL, contractId: READONLY_CONTRACT_ID, codeVersion: READONLY_CODE_VERSION, methodCount: Object.keys(registry.capabilities().methods).length, views: READ_VIEWS, accountDataRead: false };
  }
  if (call.method === "capabilities") {
    if (Object.keys(call.params).some(k => k !== "namespace") || (call.params.namespace !== undefined && typeof call.params.namespace !== "string")) return fail("BAD_INPUT", "capabilities 仅接受可选 namespace");
    return { ok: true, methods: Object.keys(registry.capabilities().methods).filter(name => !call.params.namespace || name.startsWith(call.params.namespace + ".")), views: READ_VIEWS };
  }
  if (call.method === "help") {
    if (Object.keys(call.params).some(k => k !== "method") || typeof call.params.method !== "string") return fail("BAD_INPUT", "help 需要 params.method");
    const methods = registry.capabilities().methods;
    return Object.hasOwn(methods, call.params.method) ? { ok: true, method: call.params.method, schema: methods[call.params.method as keyof typeof methods], views: READ_VIEWS, budget: READONLY_BUDGET, defaultOutputChars: READONLY_OUTPUT_DEFAULTS } : fail("UNSUPPORTED_METHOD", "未知只读方法；可先查询 capabilities");
  }
  try {
    const [namespace, action] = call.method.split(".");
    const api = registry[namespace as "bilibili" | "github" | "todoist" | "library" | "rss" | "handoff"] as Record<string, (args: unknown, signal?: AbortSignal) => Promise<any>>;
    const raw = await api[action](call.params, signal);
    const result = addReadGuidance(projectReadResult(addReadLinks(raw, call.method, call.params), call.method, call.view, Math.min(4000, call.maxChars)));
    if (JSON.stringify(result).length > call.maxChars || bytes(result) > 256 * 1024) return addReadGuidance(fail("OUTPUT_LIMIT", "本项超过输出预算；结果未静默丢弃，请缩小 limit 或显式提高 budget.maxChars"));
    return result;
  } catch { return fail("UPSTREAM_ERROR", "只读调用失败；未执行写入或自动重试"); }
}

/** 固定白名单；批次先整体校验，再以最多两项并发执行。不存在任意 URL/eval/命令入口。 */
export async function dispatchReadOnly(request: unknown, signal?: AbortSignal, registry = readOnlyApi) {
  if (!object(request)) return addReadGuidance(fail("BAD_INPUT", "请求必须为对象"));
  let calls: ReturnType<typeof validateReadCall>[];
  const batch = Object.hasOwn(request, "calls");
  try {
    if (batch) {
      if (Object.keys(request).some(k => k !== "calls") || !Array.isArray(request.calls) || request.calls.length < 1 || request.calls.length > 10) throw new Error("batch requires 1-10 calls");
      calls = request.calls.map(value => validateReadCall(value, registry));
    } else calls = [validateReadCall(request, registry)];
  } catch (error) { return addReadGuidance(fail("BAD_INPUT", (error as Error).message)); }
  if (!batch) return addReadGuidance(await invoke(calls[0], signal, registry));
  const results: any[] = new Array(calls.length);
  let next = 0, usedBytes = 0, stopped = false;
  async function worker() {
    while (next < calls.length) {
      const index = next++;
      if (stopped || signal?.aborted) { results[index] = fail("CANCELLED", "批次已停止，此项未启动"); continue; }
      const result = addReadGuidance(await invoke(calls[index], signal, registry));
      const size = bytes(result);
      if (usedBytes + size > 768 * 1024) {
        results[index] = fail("OUTPUT_LIMIT", "批次输出达到上限；请缩小范围或使用精简 view");
        stopped = true;
      } else { usedBytes += size; results[index] = result; }
      if (["RATE_LIMITED", "PLATFORM_BLOCKED"].includes(result.error?.code)) stopped = true;
    }
  }
  await Promise.all([worker(), worker()]);
  return { ok: results.every(r => r.ok), complete: results.every(r => r.ok && r.complete !== false && !r.hasMore && !r.viewTruncated), results };
}
