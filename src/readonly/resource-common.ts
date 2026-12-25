import { deadlineSignal } from "../core/http-timeout";
import { addReadGuidance } from "./guidance";

export class ResourceReadError extends Error {
  constructor(public code: string, message: string, public details?: { reason: string; requiredScopes?: string[] }) { super(message); }
}
export const object = (value: any): value is Record<string, any> => !!value && typeof value === "object" && !Array.isArray(value);
export function integer(value: unknown, fallback: number, max: number, name: string, min = 0) {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) throw new ResourceReadError("BAD_INPUT", `${name} 超出允许范围`);
  return value as number;
}
export function text(value: unknown, name: string, max = 300) {
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\u0000-\u001f]/.test(value)) throw new ResourceReadError("BAD_INPUT", `${name} 必须是有界非空字符串`);
  return value.trim();
}
export const nameKey = (value: string) => value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
export async function digest(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}
export { safeResourceUrl, formatResourceUrl, publicFeedHost } from "./resource-url";
export const cleanText = (value: unknown) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ") : "";
export function checkedArray(value: unknown, max = 5000): any[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new ResourceReadError("SOURCE_INVALID", "资料格式无效；未以空结果替代");
  if (value.length > max) throw new ResourceReadError("READ_LIMIT", "资料超过本次读取上限；请缩小来源范围，未声称查完");
  return value;
}
export interface ResourceAccess { revision: number; snippet: boolean }
export interface ResourceReadDeps {
  authorize: (body: boolean, sources: string[], expectedRevision?: number) => Promise<ResourceAccess>;
  read: (key: string) => Promise<any>;
  bookmarks: (action: "search" | "get" | "getChildren", value: string) => Promise<any[]>;
  fetchFeed: (url: string, signal: AbortSignal) => Promise<string>;
  activate?: (controller: AbortController) => void;
  deactivate?: (controller: AbortController) => void;
}
export function createResourceBoundary(deps: ResourceReadDeps) {
  return async (input: unknown, keys: string[], outer: AbortSignal | undefined, run: (args: Record<string, any>, signal: AbortSignal) => Promise<any>) => {
    let deadline: ReturnType<typeof deadlineSignal> | undefined;
    const controller = new AbortController();
    const abort = () => controller.abort(outer?.reason);
    const timeout = () => controller.abort(deadline?.signal.reason);
    try {
      if (!object(input) || Object.keys(input).some(key => ![...keys, "timeoutMs"].includes(key))) throw new ResourceReadError("BAD_INPUT", "参数包含不支持的字段");
      deadline = deadlineSignal(integer(input.timeoutMs, 15000, 30000, "timeoutMs", 100), { abortOnDispose: true });
      outer?.addEventListener("abort", abort, { once: true });
      if (outer?.aborted) abort();
      deadline.signal.addEventListener("abort", timeout, { once: true });
      deps.activate?.(controller);
      controller.signal.throwIfAborted();
      const cancelled = new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true });
      });
      const result = await Promise.race([run(input, controller.signal), cancelled]);
      controller.signal.throwIfAborted();
      return result;
    } catch (error) {
      const e = error as any;
      return addReadGuidance({ ok: false, personalData: true, untrustedContent: true, error: { code: e instanceof ResourceReadError ? e.code : deadline?.signal.aborted ? "TIMEOUT" : controller.signal.aborted ? "CANCELLED" : "SOURCE_UNAVAILABLE", message: e instanceof ResourceReadError ? e.message : "资料读取未完成；未读取其他来源、重试或执行写入", ...(e instanceof ResourceReadError ? e.details : {}) } });
    } finally {
      deps.deactivate?.(controller); outer?.removeEventListener("abort", abort);
      deadline?.signal.removeEventListener("abort", timeout); deadline?.dispose();
    }
  };
}
export function pageArgs(args: Record<string, any>) {
  const limit = integer(args.limit, 10, 20, "limit", 1), offset = integer(args.offset, 0, 5000, "offset");
  if ((offset > 0 && !args.revision) || (args.revision !== undefined && (typeof args.revision !== "string" || !/^[a-f0-9]{64}$/.test(args.revision)))) throw new ResourceReadError("BAD_INPUT", "续读必须携带返回的 revision 和不变的条件/limit");
  return { limit, offset };
}
export function checkRevision(expected: unknown, actual: string) {
  if (expected !== undefined && expected !== actual) throw new ResourceReadError("STALE_READ", "资料、授权或查询条件已变化；请从明确范围的第一页重新读取");
}
