export const ASR_CONFIG_STORAGE_KEY = "tabProjectAsrConfigV1";

export interface AsrConfig {
  enabled: boolean;
  endpoint: string;
  model: string;
  apiKey: string;
}

export const DEFAULT_ASR_CONFIG: AsrConfig = Object.freeze({
  enabled: false,
  endpoint: "",
  model: "whisper-1",
  apiKey: ""
});

interface LocalStorageLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

function getLocalStorage(): LocalStorageLike | null {
  try {
    const area = (globalThis as any).chrome?.storage?.local;
    return area && typeof area.get === "function" && typeof area.set === "function" && typeof area.remove === "function"
      ? area
      : null;
  } catch {
    return null;
  }
}

export function normalizeAsrEndpoint(value: unknown): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("ASR 接口地址必须是 http:// 或 https://");
    }
    if (parsed.username || parsed.password) {
      throw new Error("ASR 接口地址不能包含内嵌账号密码");
    }
    return parsed.href;
  } catch (err: any) {
    if (err instanceof Error && err.message.startsWith("ASR ")) throw err;
    throw new Error("请输入有效的 ASR 接口 URL");
  }
}

export function sanitizeAsrConfig(raw: unknown): AsrConfig {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_ASR_CONFIG };
  const rec = raw as Record<string, unknown>;
  let endpoint = "";
  try {
    endpoint = normalizeAsrEndpoint(rec.endpoint);
  } catch {
    endpoint = "";
  }
  const model = typeof rec.model === "string" && rec.model.trim()
    ? rec.model.trim().slice(0, 128)
    : DEFAULT_ASR_CONFIG.model;
  const apiKey = typeof rec.apiKey === "string" ? rec.apiKey.trim().slice(0, 512) : "";
  return {
    enabled: Boolean(rec.enabled),
    endpoint,
    model,
    apiKey
  };
}

export async function loadAsrConfig(): Promise<AsrConfig> {
  const storage = getLocalStorage();
  if (!storage) return { ...DEFAULT_ASR_CONFIG };
  const data = await storage.get(ASR_CONFIG_STORAGE_KEY);
  return sanitizeAsrConfig(data?.[ASR_CONFIG_STORAGE_KEY]);
}

/** 仅保存在本地浏览器，不自动外发音频，也不暴露给只读 IPC 通道。 */
export async function saveAsrConfig(input: Partial<AsrConfig>): Promise<AsrConfig> {
  const storage = getLocalStorage();
  if (!storage) throw new Error("当前环境不支持本地存储");
  const endpoint = normalizeAsrEndpoint(input.endpoint ?? "");
  const enabled = Boolean(input.enabled);
  const model = typeof input.model === "string" && input.model.trim()
    ? input.model.trim().slice(0, 128)
    : DEFAULT_ASR_CONFIG.model;
  const apiKey = typeof input.apiKey === "string" ? input.apiKey.trim().slice(0, 512) : "";
  if (enabled && !endpoint) {
    throw new Error("启用自备 ASR 前请先填写接口地址");
  }
  const next: AsrConfig = { enabled, endpoint, model, apiKey };
  await storage.set({ [ASR_CONFIG_STORAGE_KEY]: next });
  return next;
}

export async function clearAsrConfig(): Promise<void> {
  const storage = getLocalStorage();
  if (!storage) return;
  await storage.remove(ASR_CONFIG_STORAGE_KEY);
}
