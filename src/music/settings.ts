import { deadlineSignal } from "../core/http-timeout";

export const DEFAULT_NETEASE_ENDPOINT = "http://localhost:3000";

export interface NeteaseProbeResult {
  ok: boolean;
  status?: number;
  count?: number;
  error?: string;
}

export async function probeNeteaseEndpoint(
  endpoint: string,
  fetchFn: typeof fetch = fetch
): Promise<NeteaseProbeResult> {
  try {
    const normalized = (endpoint || DEFAULT_NETEASE_ENDPOINT).trim().replace(/\/+$/, "");
    const targetUrl = new URL(`${normalized}/toplist`).toString();
    const deadline = deadlineSignal(6000);
    let resp: Response;
    try {
      resp = await fetchFn(targetUrl, {
        headers: { Accept: "application/json" },
        signal: deadline.signal,
      });
    } finally {
      deadline.dispose();
    }
    if (!resp.ok) {
      return { ok: false, status: resp.status, error: `HTTP ${resp.status}` };
    }
    const data = await resp.json().catch(() => null);
    const list = Array.isArray((data as any)?.list) ? (data as any).list : [];
    return { ok: true, status: resp.status, count: list.length };
  } catch (err: any) {
    return { ok: false, error: err?.message || "连接失败" };
  }
}
