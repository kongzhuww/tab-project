export interface QueueItem { id: number; text: string; token?: string; failed?: boolean }
export function queueTextError(text: string) {
  if (!text.trim()) return '请输入消息。';
  if (/^(?:!|\/(?:sh|new|clear|model|compact|handoff|diff|file)(?:\s|$)|@资料(?:\s|$))/i.test(text.trim())) return '命令和资料检索需要单独发送，不能排队。';
  if (text.trim().length > 100000) return '消息过长，请拆分后再排队。';
  return '';
}

export const QUEUE_SESSION_KEY = 'nativePendingTextV1';
export interface SharedQueue {
  id: string;
  revision: string;
  items: QueueItem[];
  paused: string;
  batch: boolean;
}
export interface QueueClaim { revision: string; batch: boolean }
export type QueueAction = 'append' | 'pause' | 'batch' | 'remove' | 'edit';
