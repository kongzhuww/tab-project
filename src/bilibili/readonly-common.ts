import { deadlineSignal } from "../core/http-timeout";

export class InputError extends Error {}

function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new InputError("参数必须为对象");
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new InputError(`不支持的参数：${key}`);
  return value as Record<string, unknown>;
}

export function text(value: unknown, name: string, max = 200): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new InputError(`${name} 必须是 1–${max} 字符的非空文本`);
  return value.trim();
}

export function integer(value: unknown, fallback: number, max: number, name: string, min = 1): number {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max) throw new InputError(`${name} 必须在 ${min}–${max} 之间`);
  return Number(value);
}

export function failure(code: string, message: string, extra: Record<string, unknown> = {}) {
  return { ok: false as const, error: { code, message }, ...extra };
}

function mapError(error: unknown) {
  if (error instanceof InputError) return failure("BAD_INPUT", error.message);
  const e = error as { name?: string; code?: number; status?: number };
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return failure("TIMEOUT", "读取超时；本次请求已停止");
  if (e?.status === 401 || [-101, -111].includes(e?.code ?? 0)) return failure("NEED_LOGIN", "当前浏览器会话需要登录或重新验证");
  if (e?.status === 429 || e?.code === -799) return failure("RATE_LIMITED", "平台限流，请稍后再试");
  if ([403, 412].includes(e?.status ?? 0) || [-352, -412].includes(e?.code ?? 0)) return failure("PLATFORM_BLOCKED", "平台拒绝本次访问，请在官方页面检查访问状态");
  if (e?.status === 404 || e?.code === -404) return failure("NOT_FOUND", "资源不存在或不可访问");
  if ((e as { kind?: string })?.kind === "size") return failure("LIMIT_EXCEEDED", "响应超过只读入口的读取上限");
  // 不透传异常 URL、签名或服务端任意错误文本。
  return failure("UPSTREAM_ERROR", "平台读取失败，请稍后重试或确认访问权限");
}

export async function bounded(input: unknown, keys: string[], run: (args: Record<string, unknown>, signal: AbortSignal) => Promise<any>, outer?: AbortSignal) {
  let deadline: ReturnType<typeof deadlineSignal> | undefined;
  let onAbort: (() => void) | undefined;
  try {
    const args = object(input, [...keys, "timeoutMs"]);
    const timeout = integer(args.timeoutMs, 15000, 30000, "timeoutMs", 100);
    deadline = deadlineSignal(timeout, { parent: outer, abortOnDispose: true });
    const signal = deadline.signal;
    signal.throwIfAborted();
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener("abort", onAbort, { once: true });
    });
    return await Promise.race([run(args, signal), aborted]);
  } catch (error) {
    return deadline?.wasExternallyAborted() ? failure("CANCELLED", "读取已取消，未自动重放") : mapError(error);
  } finally {
    if (onAbort) deadline?.signal.removeEventListener("abort", onAbort);
    deadline?.dispose();
  }
}
