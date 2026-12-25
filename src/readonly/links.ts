import { safeResourceUrl } from "./resource-url";

const opaqueId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const repoName = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value) && !value.split("/").some(p => p === "." || p === "..");

function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    if (!["github.com", "app.todoist.com", "www.bilibili.com", "bilibili.com"].includes(url.hostname)) return undefined;
    if ([...url.searchParams.keys()].some(key => !["p", "t"].includes(key))) return undefined;
    return url.href;
  } catch { return undefined; }
}

/** 只补充可验证的站内链接，不探测网络、不转发签名/附件地址。 */
export function addReadLinks(raw: any, method: string, params: Record<string, unknown>) {
  const platform = method.split(".")[0];
  const video = raw?.video;
  function visit(value: any, path: string): any {
    if (Array.isArray(value)) return value.map(item => visit(item, path));
    if (!value || typeof value !== "object") return value;
    const result: Record<string, any> = {};
    for (const [key, item] of Object.entries(value)) {
      if (key === "url") { const url = ["library", "rss"].includes(platform) ? safeResourceUrl(item) : safeUrl(item); if (url) result.url = url; }
      else result[key] = visit(item, key);
    }
    if (platform === "todoist") {
      if (["tasks", "task"].includes(path) && opaqueId(value.id)) result.url = `https://app.todoist.com/app/task/${value.id}`;
      if (path === "sections" && opaqueId(value.projectId)) {
        result.url = `https://app.todoist.com/app/project/${value.projectId}`;
        result.linkTarget = "project"; // 无已验证的分区 URL 契约，不猜深链。
      }
      if (path === "comments") {
        const taskId = value.taskId || params.taskId, projectId = value.projectId || params.projectId;
        if (opaqueId(taskId)) { result.url = `https://app.todoist.com/app/task/${taskId}`; result.linkTarget = "task"; }
        else if (opaqueId(projectId)) { result.url = `https://app.todoist.com/app/project/${projectId}`; result.linkTarget = "project"; }
      }
    }
    if (platform === "github" && path === "" && !result.url && repoName(value.repository)) result.url = `https://github.com/${value.repository}`;
    if (platform === "bilibili") {
      if (["folder", "folders", "candidates"].includes(path) && typeof value.folderId === "string" && /^[1-9][0-9]{0,19}$/.test(value.folderId)) result.url = `https://www.bilibili.com/medialist/detail/ml${value.folderId}`;
      if (["comments", "replies"].includes(path) && /^BV[0-9A-Za-z]{10}$/.test(video?.bvid || "")) {
        result.url = `https://www.bilibili.com/video/${video.bvid}`; result.linkTarget = "video";
      }
      if (path === "parts" && /^BV[0-9A-Za-z]{10}$/.test(video?.bvid || "") && Number.isSafeInteger(value.index) && value.index > 0 && value.index <= 1000) result.url = `https://www.bilibili.com/video/${video.bvid}?p=${value.index}`;
      if (path === "cues" && /^BV[0-9A-Za-z]{10}$/.test(video?.bvid || "") && typeof value.from === "number" && Number.isFinite(value.from) && value.from >= 0) {
        const url = new URL(`https://www.bilibili.com/video/${video.bvid}`);
        if (Number.isSafeInteger(video.part) && video.part > 0) url.searchParams.set("p", String(video.part));
        url.searchParams.set("t", String(Math.floor(value.from)));
        result.url = url.href;
      }
    }
    return result;
  }
  return visit(raw, "");
}
