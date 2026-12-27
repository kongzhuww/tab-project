import type { NativeConversation } from './use-native-agent';
import { hasExtensionLocalStorage, readExtensionStorage } from '../core/storage-repo';
import { NATIVE_HISTORY_KEY, type PiRunResult, type PiToolStep, type AgentActivity, type runLocalAgent } from '../services/native-bridge.service';
import { extractChangedFiles } from './token-hud';

export const AGENT_PORT = 'tab-project:agent-runtime-v1';
export const RUN_LIMIT = 3;
export type JobState = 'running' | 'stopping' | 'done' | 'failed' | 'stopped' | 'unknown';
export interface JobMarker { key: string; state: JobState; started: number; ended?: number; agent: string }
export interface StartJob {
  key: string;
  chat: Omit<NativeConversation, 'messages'>;
  previous: number;
  claim?: import('./queue-contract').QueueClaim;
  user: NativeConversation['messages'][number];
  agent: string;
  acp: boolean;
  track: boolean;
  options: Omit<Parameters<typeof runLocalAgent>[0], 'onGitTurn'>;
}
export interface JobView extends JobMarker {
  id: string;
  cwd: string;
  title: string;
  preview: string;
  activity: AgentActivity[];
  tools: number;
  lastTool: string;
  approvals: { ticket: string; kind: string; title: string }[];
}
export async function loadNativeConversations(): Promise<NativeConversation[]> {
  if (!hasExtensionLocalStorage()) return [];
  const raw = (await readExtensionStorage(NATIVE_HISTORY_KEY))[NATIVE_HISTORY_KEY];
  return Array.isArray(raw)
    ? raw.filter((item: any) => item && typeof item.id === 'string' && Array.isArray(item.messages))
    : [];
}

// Without Web Locks, still sequence concurrent completions within this page.
let historyWrites = Promise.resolve();
export async function withHistoryLock(run: () => Promise<void>) {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    await navigator.locks.request('tab-project:native-history', run);
    return;
  }
  const write = historyWrites.then(run);
  historyWrites = write.catch(() => {});
  await write;
}

function formatToolStepsSummary(steps: PiToolStep[] = []): string {
  if (!steps.length) return '';
  const counts = new Map<string, number>();
  for (const step of steps) {
    counts.set(step.name, (counts.get(step.name) || 0) + 1);
  }
  const summary = Array.from(counts.entries())
    .map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
    .join(' · ');
  return `本机工具调用：${summary}`;
}

export function appendAgentReply(chat: NativeConversation, res: PiRunResult, acp: boolean, agentLabel: string, startedAt: number, activity?: AgentActivity[]) {
  chat.cwd = res.cwd || chat.cwd;
  if (res.externalSessionId) chat.externalSessionId = res.externalSessionId;
  if (acp) {
    chat.canResume = res.canResume;
    chat.sessionModels = res.sessionModels;
    chat.requestedModel = res.currentModel || '';
  }
  // 工具参数可能包含完整命令、文件正文或密钥。先提取统计，再丢弃原始参数。
  const changes = extractChangedFiles(res.toolSteps);
  const modelLabel = [res.provider, res.model].filter(Boolean).join('/');
  chat.messages.push({
    role: 'assistant',
    content: res.text || '（无输出内容）',
    reasoning: res.thinking || undefined,
    activity,
    modelLabel: modelLabel || agentLabel,
    toolSummary: formatToolStepsSummary(res.toolSteps) || undefined,
    toolSteps: res.toolSteps?.length ? res.toolSteps.map(({ name }) => ({ name })) : undefined,
    changedFiles: changes.files.length ? changes : undefined,
    durationMs: res.durationMs || (Date.now() - startedAt),
    createdAt: Date.now(),
    usage: res.usage || null,
  });
}
