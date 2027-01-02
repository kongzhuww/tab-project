export interface TaskImage {
  url: string;
  name: string;
  // 仅用于从原始描述移除图片，展示用的新签名不能写回任务。
  descriptionUrl?: string;
}

interface FileAttachment {
  file_name?: string;
  file_type?: string;
  file_url?: string;
}

export interface TaskComment {
  id: string;
  content: string;
  posted_at: string;
  attachment?: FileAttachment | null;
  file_attachment?: FileAttachment | null;
}

export const FILE_ORIGIN = "https://files.todoist.com";
export const IMAGE_ORIGINS = [FILE_ORIGIN, "https://todoist.b-cdn.net", "https://d1ysz50cxb9zwl.cloudfront.net"];

export function todoistFileUrl(raw: string): URL | null {
  if (!raw.startsWith("https://")) return null;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" && !url.username && !url.password && IMAGE_ORIGINS.includes(url.origin)) return url;
  } catch {}
  return null;
}

export function commentImage(comment: TaskComment): TaskImage | undefined {
  const file = comment?.file_attachment?.file_url ? comment.file_attachment : comment?.attachment;
  if (typeof file?.file_url !== "string") return;
  const url = file.file_url.trim();
  if (!url || !/^(https?:\/\/|data:image\/)/i.test(url)) return;
  const type = String(file.file_type || "").toLowerCase();
  if (type && type !== "application/octet-stream" && !type.startsWith("image/")) return;
  return { url, name: file.file_name || "附件图片" };
}

export function taskDescription(raw: string) {
  const images: TaskImage[] = [];
  const markdown: string[] = [];
  const text = raw.replace(/!\[([^\]\n]*)\]\(((?:https?:\/\/|data:image\/)[^\s)]+)\)/g, (match, name, url) => {
    images.push({ name: name || "任务照片", url, descriptionUrl: url });
    markdown.push(match);
    return "";
  });
  return { text: text.trim(), images, markdown: markdown.join("\n\n") };
}

// 只在 Todoist 托管的同一文件路径上更新签名；同名截图或评论顺序都不足以确认身份。
export function matchingImage(url: string, candidates: TaskImage[]): TaskImage | undefined {
  const original = todoistFileUrl(url);
  if (!original || original.pathname === "/") return;
  return candidates.find(item => item.url !== url && todoistFileUrl(item.url)?.pathname === original.pathname);
}

export function taskImages(description: string, comments: { attachment?: TaskImage }[]): TaskImage[] {
  const attachments = comments.flatMap(c => c.attachment ? [c.attachment] : []);
  const result = new Map<string, TaskImage>();
  for (const image of taskDescription(description).images) {
    const url = matchingImage(image.url, attachments)?.url ?? image.url;
    result.set(url, { ...image, url });
  }
  for (const image of attachments) if (!result.has(image.url)) result.set(image.url, image);
  return [...result.values()];
}
