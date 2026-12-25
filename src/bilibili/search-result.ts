/** 同时兼容已解包的服务结果与备用接口响应，避免把成功结果误判为失败。 */
export function normalizeBiliSearchData(value: unknown): Record<string, any> {
  const raw = value as Record<string, any> | null;
  if (!raw || typeof raw !== "object") throw new Error("搜索结果格式异常");
  if (raw.code !== undefined && raw.code !== 0) throw Object.assign(new Error("搜索请求失败"), { code: raw.code });
  const data = raw.code === 0 ? raw.data : raw;
  if (!data || !Array.isArray(data.result)) throw new Error("搜索结果格式异常");
  return data;
}
