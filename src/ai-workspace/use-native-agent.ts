import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { createNativeRun, useNativeRuns } from './native-runs';
import { isValidCliModel } from './native-model';
import { pathKey } from './native-workspaces';
import type { ChangedFilesSummary } from './token-hud';
import { appendAgentReply, loadNativeConversations, withHistoryLock, type JobMarker } from './agent-runtime-contract';
import { useBackgroundAgent } from './background-agent-client';
import { hasExtensionLocalStorage, writeExtensionStorage } from '../core/storage-repo';
import {
  canStreamAgent,
  checkNativeDir,
  execNativeCommand,
  hasNativeMessagingPermission,
  listPiModels,
  loadNativeBridgeConfig,
  NATIVE_BRIDGE_CONFIG_KEY,
  NATIVE_HISTORY_KEY,
  pingNativeHost,
  runLocalAgent,
  saveNativeBridgeConfig,
  type AcpProfile,
  type AgentActivity,
  type GitTurn,
  type DiscoveredLocalAgent,
  type NativeExecResult,
  type NativePingResult,
  type PiModelInfo,
  type PiThinkingLevel,
  type PiToolStep,
} from '../services/native-bridge.service';
import { sessionTitle } from './session-content';
import {
  applyConversationAnnotations,
  clearUnprotectedConversations,
  upsertConversationWithLifecycle,
  type ConversationAnnotations,
} from './conversation-lifecycle';

declare const chrome: any;

export interface NativeAgentMessage {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  reasoning?: string;
  command?: string;
  cwd?: string;
  modelLabel?: string;
  toolSummary?: string;
  toolSteps?: PiToolStep[];
  activity?: AgentActivity[];
  changedFiles?: ChangedFilesSummary;
  durationMs?: number;
  createdAt?: number;
  usage?: { input?: number; output?: number; cacheRead?: number; cacheWrite?: number; reasoning?: number; totalTokens?: number; cost?: { total?: number } } | null;
  exitCode?: number | null;
  incomplete?: boolean;
  plainPrompt?: boolean;
}

export interface NativeConversation extends ConversationAnnotations {
  id: string;
  agentId?: string;
  externalSessionId?: string;
  canResume?: boolean;
  sessionModels?: string[];
  requestedModel?: string;
  title: string;
  cwd: string;
  model?: string;
  thinking?: PiThinkingLevel;
  updatedAt: number;
  messages: NativeAgentMessage[];
  backgroundTask?: JobMarker;
}

function formatExecMarkdown(command: string, result: NativeExecResult): string {
  const status = result.timedOut
    ? '执行超时'
    : result.exitCode === 0
      ? '执行成功 (exit 0)'
      : `退出码 ${result.exitCode ?? '未知'}`;
  const parts = [`**命令**：\`${command}\``, `**目录**：\`${result.cwd}\` · **状态**：${status}（${result.durationMs}ms）`];
  if (result.stdout.trim()) parts.push(`\`\`\`text\n${result.stdout.trimEnd()}\n\`\`\``);
  if (result.stderr.trim()) parts.push(`**stderr**：\n\`\`\`text\n${result.stderr.trimEnd()}\n\`\`\``);
  if (!result.stdout.trim() && !result.stderr.trim()) parts.push('_（无输出）_');
  if (result.truncated) parts.push('_注：输出超过上限已截断。_');
  return parts.join('\n\n');
}

async function saveNativeConversation(conversation: NativeConversation): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  const run = async () => {
    const list = await loadNativeConversations();
    const latest = list.find(chat => chat.id === conversation.id);
    if (latest?.backgroundTask?.state === 'running' || (latest?.backgroundTask && latest.messages.length > conversation.messages.length)) {
      throw new Error('会话已被后台更新，请重新检查。');
    }
    await writeExtensionStorage({ [NATIVE_HISTORY_KEY]: upsertConversationWithLifecycle(list, conversation) });
  };
  await withHistoryLock(run);
}

async function updateNativeAnnotations(id: string, patch: Partial<ConversationAnnotations>): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  const run = async () => {
    const list = await loadNativeConversations();
    if (list.some(chat => chat.id === id && chat.backgroundTask?.state === 'running')) throw new Error('任务运行中。');
    await writeExtensionStorage({ [NATIVE_HISTORY_KEY]: applyConversationAnnotations(list, id, patch) });
  };
  await withHistoryLock(run);
}

async function clearUnprotectedNativeConversations(
  mode: 'archive' | 'delete' = 'delete',
  scope: 'active' | 'archived' | 'all' = 'active'
): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  const run = async () => {
    const list = await loadNativeConversations();
    if (list.some(chat => chat.backgroundTask?.state === 'running')) throw new Error('任务运行中。');
    await writeExtensionStorage({ [NATIVE_HISTORY_KEY]: clearUnprotectedConversations(list, mode, scope) });
  };
  await withHistoryLock(run);
}

async function deleteNativeConversation(id: string): Promise<void> {
  if (!hasExtensionLocalStorage()) return;
  const run = async () => {
    const list = await loadNativeConversations();
    if (list.some(chat => chat.id === id && chat.backgroundTask?.state === 'running')) throw new Error('任务运行中。');
    await writeExtensionStorage({ [NATIVE_HISTORY_KEY]: list.filter(c => c.id !== id) });
  };
  await withHistoryLock(run);
}

/**
 * Manage local Native Messaging agent sessions (Pi / CLI / custom ACP),
 * configuration sync, and direct `!` / `/sh` shell execution.
 */
export function useNativeAgent(visible: () => boolean = () => false, centerVisible: () => boolean = () => false) {
  const conversations = ref<NativeConversation[]>([]);
  const currentId = ref('');
  const error = ref('');
  const connected = ref(false);
  const permissionGranted = ref(false);
  const hostInfo = ref<NativePingResult | null>(null);
  const discoveredAgents = ref<DiscoveredLocalAgent[]>([]);
  const acpProfiles = ref<AcpProfile[]>([]);
  const selectedAgentId = ref('pi');
  const piModels = ref<PiModelInfo[]>([]);
  const piModel = ref('');
  const piThinking = ref<PiThinkingLevel>('medium');
  const piToolsEnabled = ref(true);
  const defaultCwd = ref('');
  const selectedCwd = ref('');
  const trackedDirs = reactive(new Set<string>());
  const gitTurns = reactive(new Map<string, GitTurn>());
  const tracking = computed(() => Boolean(hostInfo.value?.gitTurn && trackedDirs.has(activeCwd.value)));
  function toggleTracking() {
    const cwd = activeCwd.value;
    if (!cwd || sending.value || !hostInfo.value?.gitTurn) return;
    if (trackedDirs.has(cwd)) trackedDirs.delete(cwd);
    else trackedDirs.add(cwd);
  }
  function turnFor(id: string, index: number) { return gitTurns.get(id + ':' + index); }
  const runs = useNativeRuns(currentId);
  const background = useBackgroundAgent(runs, conversations, currentId, error, visible, gitTurns, centerVisible);
  const { sending, preview, activity, toolCount, lastTool, permissions, elapsed, stopping, canStop,
    runningCommand, pendingPermission, answerPermission, stop } = runs;
  let historyVersion = 0;

  const current = computed(() => conversations.value.find(item => item.id === currentId.value));
  const activeCwd = computed(() => current.value?.cwd || selectedCwd.value || defaultCwd.value || hostInfo.value?.defaultCwd || '');
  const activeAgentId = computed(() => current.value?.agentId || selectedAgentId.value || 'pi');
  const manualModels = reactive<Record<string, string>>({});
  const activeAgent = computed(() => discoveredAgents.value.find(a => a.id === activeAgentId.value));
  const isAcp = computed(() => activeAgentId.value.startsWith('acp:') || activeAgent.value?.protocol === 'acp');
  const modelMode = computed(() => isAcp.value ? 'session' : activeAgent.value?.modelMode);
  const activeModel = computed(() => {
    if (activeAgentId.value === 'pi') return current.value?.model ?? piModel.value;
    if (current.value) return current.value.requestedModel || '';
    return manualModels[activeAgentId.value] || '';
  });
  const toolMode = computed(() => {
    if (isAcp.value) return piToolsEnabled.value ? '请求时审批' : '拒绝请求';
    if (activeAgentId.value === 'opencode') return 'CLI 自管';
    if (activeAgentId.value === 'pi') return piToolsEnabled.value ? '可改文件、执行命令' : '内置工具已关';
    if (!piToolsEnabled.value) return activeAgentId.value === 'codex' ? '只读沙箱' : '禁用工具';
    if (activeAgentId.value === 'claude') return '自动编辑';
    if (activeAgentId.value === 'codex') return '自动执行';
    return '允许调用工具';
  });
  const toolHint = computed(() => {
    if (isAcp.value) return '仅处理 ACP 主动发出的权限请求，不代表所有工具都会询问';
    if (activeAgentId.value === 'pi') return piToolsEnabled.value
      ? 'Pi 可读写本机文件、执行命令，浏览器不会逐次询问。点击关闭内置工具。'
      : 'Pi 的内置工具已关闭。点击允许读写本机文件和执行命令，浏览器不会逐次询问。';
    return '工具行为由当前 CLI 决定，不支持浏览器逐次审批';
  });
  const sessionHint = computed(() => {
    if (isAcp.value && current.value?.canResume === false) return '此 ACP 不支持恢复 · 每轮独立';
    if (current.value?.externalSessionId) return '续接原会话';
    if (current.value?.messages.some(m => m.role === 'assistant' && !m.command)) return '无可用恢复 ID';
    return '新会话';
  });
  const activeThinking = computed(() => current.value?.thinking ?? piThinking.value);

  const activeAgentLabel = computed(() => {
    const id = activeAgentId.value;
    if (id.startsWith('acp:')) {
      return acpProfiles.value.find(p => `acp:${p.id}` === id)?.name || '自定义 ACP';
    }
    const found = discoveredAgents.value.find(a => a.id === id);
    if (found) return found.name;
    return id === 'pi' ? 'Pi' : id;
  });

  const runLabel = computed(() => {
    if (pendingPermission.value) return `等待你确认 · ${permissions.value.length} 项请求`;
    const label = stopping.value ? '正在停止，等待本机确认'
      : runningCommand.value ? '正在执行本机命令'
      : preview.value ? `${activeAgentLabel.value} 正在回复`
      : `等待 ${activeAgentLabel.value} 回复`;
    const tools = toolCount.value ? ` · 工具调用 ${toolCount.value} 次${activity.value.length ? '' : ' · 最近：' + (lastTool.value || '工具')}` : '';
    const legacy = !runningCommand.value && hostInfo.value && !canStreamAgent(hostInfo.value);
    return `${label} · ${elapsed.value} 秒${tools}${legacy ? ' · 当前连接仅支持完整回复' : ''}`;
  });

  let closed = false;

  const onStorageChange = (changes: any, area: string) => {
    if (area === 'session' && changes.nativePendingTextV1) background.reconnectIfVisible();
    if (area === 'local' && changes[NATIVE_HISTORY_KEY] && !runs.busy.value) {
      background.reconnectIfVisible();
      void refreshHistory().catch(() => { if (!closed) error.value = '本机终端会话读取失败。'; });
    }
    if (area === 'local' && changes[NATIVE_BRIDGE_CONFIG_KEY] && !sending.value) {
      void loadNativeBridgeConfig().then(cfg => {
        if (closed) return;
        defaultCwd.value = cfg.defaultCwd || hostInfo.value?.defaultCwd || '';
        selectedAgentId.value = cfg.selectedAgentId;
        piModel.value = cfg.piModel;
        piThinking.value = cfg.piThinking;
        piToolsEnabled.value = cfg.piToolsEnabled;
        acpProfiles.value = cfg.acpProfiles;
      }).catch(() => {});
    }
  };

  onMounted(() => { if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.addListener(onStorageChange); });
  onBeforeUnmount(() => {
    closed = true;
    runs.stopAll(true);
    if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.removeListener(onStorageChange);
  });

  async function refreshStatus(): Promise<void> {
    error.value = '';
    const cfg = await loadNativeBridgeConfig();
    defaultCwd.value = cfg.defaultCwd;
    selectedAgentId.value = cfg.selectedAgentId;
    piModel.value = cfg.piModel;
    piThinking.value = cfg.piThinking;
    piToolsEnabled.value = cfg.piToolsEnabled;
    acpProfiles.value = cfg.acpProfiles;

    permissionGranted.value = await hasNativeMessagingPermission();
    if (!permissionGranted.value) {
      connected.value = false;
      hostInfo.value = null;
      discoveredAgents.value = [];
      piModels.value = [];
      return;
    }
    try {
      const ping = await pingNativeHost();
      connected.value = true;
      hostInfo.value = ping;
      if (!defaultCwd.value) defaultCwd.value = ping.defaultCwd;
      if (Array.isArray(ping.agents) && ping.agents.length) {
        discoveredAgents.value = ping.agents;
      } else {
        discoveredAgents.value = ping.piAvailable
          ? [{ id: 'pi', name: 'Pi', protocol: 'pi-json', installed: true, path: ping.piPath || null, supportsModels: true }]
          : [];
      }
      if (ping.piAvailable && !piModels.value.length) {
        try { piModels.value = await listPiModels(); } catch { piModels.value = []; }
      }
    } catch (err) {
      connected.value = false;
      hostInfo.value = null;
      error.value = err instanceof Error ? err.message : '本机桥接未就绪';
    }
  }

  async function refreshHistory(): Promise<void> {
    if (runs.busy.value) return;
    const version = ++historyVersion;
    const list = await loadNativeConversations();
    if (version === historyVersion && !runs.busy.value && !closed) {
      conversations.value = list;
      const ids = new Set(list.map(chat => chat.id));
      runs.recent.value = runs.recent.value.filter(task => ids.has(task.id));
      for (const key of gitTurns.keys()) if (!ids.has(key.slice(0, key.lastIndexOf(':')))) gitTurns.delete(key);
    }
  }

  function beginWorkspace(cwd: string) {
    if (current.value) {
      selectedAgentId.value = activeAgentId.value;
      if (activeAgentId.value === 'pi') piModel.value = activeModel.value;
      else if (modelMode.value === 'manual') manualModels[activeAgentId.value] = activeModel.value;
    }
    selectedCwd.value = cwd;
    currentId.value = '';
    error.value = '';
  }

  function newChat() {
    if (!runs.starting.value) beginWorkspace(activeCwd.value);
  }

  const handoffTargets = computed(() => {
    if (!connected.value) return [];
    const list = discoveredAgents.value.filter(a => a.installed && !a.id.startsWith('acp:'))
      .map(({id,name}) => ({id,name}));
    if (hostInfo.value?.agents) {
      for (const profile of acpProfiles.value) {
        if (profile.command.trim()) list.push({id:'acp:' + profile.id,name:profile.name + ' (ACP)'});
      }
    }
    return list;
  });

  // A handoff changes this draft only, not the saved default agent or the source session.
  function prepareHandoff(id:string) {
    if (sending.value || !activeCwd.value || !handoffTargets.value.some(item=>item.id===id)) return false;
    beginWorkspace(activeCwd.value);
    selectedAgentId.value = id;
    return true;
  }

  function switchWorkspace(cwd: string) {
    if (runs.starting.value || !cwd || pathKey(cwd) === pathKey(activeCwd.value)) return;
    beginWorkspace(cwd);
  }

  function selectChat(id: string) {
    if (runs.starting.value || !conversations.value.some(chat => chat.id === id)) return;
    currentId.value = id;
    if (current.value?.cwd) selectedCwd.value = current.value.cwd;
    error.value = runs.recent.value.find(task => task.id === id && (task.state === 'failed' || task.state === 'unknown'))?.detail || '';
  }

  async function removeChat(id: string) {
    if (runs.busy.value) return;
    try {
      if (background.queues.value.some(q=>q.id===id)) { error.value = '请先处理此会话的待发消息。'; return; }
      await deleteNativeConversation(id);
      for (const key of gitTurns.keys()) if (key.startsWith(id + ':')) gitTurns.delete(key);
      await refreshHistory();
      if (currentId.value === id) currentId.value = '';
    } catch {
      error.value = '删除本机终端会话失败，请重试。';
    }
  }

  async function updateAnnotations(id: string, patch: Partial<ConversationAnnotations>) {
    if (runs.busy.value) return;
    try {
      await updateNativeAnnotations(id, patch);
      await refreshHistory();
      if (patch.archived && currentId.value === id) currentId.value = '';
    } catch {
      error.value = '更新本机终端会话标记失败，请重试。';
    }
  }

  async function toggleStar(id: string) {
    const item = conversations.value.find(c => c.id === id);
    if (!item) return;
    const next = !Boolean(item.starred || item.pinned);
    await updateAnnotations(id, { starred: next, pinned: next });
  }

  async function toggleArchive(id: string) {
    const item = conversations.value.find(c => c.id === id);
    if (!item) return;
    await updateAnnotations(id, { archived: !item.archived });
  }

  async function clearRegular(mode: 'archive' | 'delete' = 'delete', scope: 'active' | 'archived' | 'all' = 'active') {
    if (runs.busy.value) return;
    try {
      if (background.queues.value.length) { error.value = '请先处理任务中心的待发消息。'; return; }
      await clearUnprotectedNativeConversations(mode, scope);
      await refreshHistory();
      if (currentId.value && !conversations.value.some(c => c.id === currentId.value && !c.archived)) {
        currentId.value = '';
      }
    } catch {
      error.value = '清理常规终端会话失败，请重试。';
    }
  }

  async function chooseAgentAndModel(agentId: string, modelId?: string) {
    if (sending.value) return;
    const next = agentId || 'pi';
    const mode = discoveredAgents.value.find(a => a.id === next)?.modelMode;
    if (mode === 'manual' && modelId && !isValidCliModel(next, modelId)) {
      error.value = '模型 ID 格式无效，请使用该 CLI 支持的模型 ID。';
      return;
    }
    error.value = '';
    // 切换引擎不重写旧记录，回到侧栏中的旧会话仍可用原引擎恢复。
    if (current.value && activeAgentId.value !== next) newChat();
    selectedAgentId.value = next;
    if (next === 'pi' && modelId !== undefined) piModel.value = modelId;
    if (mode === 'manual' && modelId !== undefined) manualModels[next] = modelId;
    const chat = current.value;
    if (chat && modelId !== undefined) {
      if (next === 'pi') chat.model = modelId;
      else chat.requestedModel = modelId;
    }
    try {
      await saveNativeBridgeConfig({
        selectedAgentId: next,
        ...(next === 'pi' ? { piModel: piModel.value } : {}),
      });
      if (chat && modelId !== undefined) await saveNativeConversation(chat);
    } catch {
      error.value = '已切换本次选择，但保存本机设置失败。';
    }
  }

  async function chooseModel(modelId: string) {
    await chooseAgentAndModel('pi', modelId);
  }

  async function chooseThinking(level: PiThinkingLevel) {
    if (sending.value) return;
    piThinking.value = level;
    await saveNativeBridgeConfig({ piThinking: level });
    if (current.value) {
      current.value.thinking = level;
      await saveNativeConversation(current.value);
    }
  }

  async function toggleToolsEnabled() {
    if (sending.value) return;
    piToolsEnabled.value = !piToolsEnabled.value;
    await saveNativeBridgeConfig({ piToolsEnabled: piToolsEnabled.value });
  }

  async function runDirectShell(chat: NativeConversation, rawCommand: string) {
    const cmd = rawCommand.trim();
    const result = await execNativeCommand(cmd, { cwd: chat.cwd || defaultCwd.value || undefined });
    chat.cwd = result.cwd;
    chat.messages.push({
      role: 'assistant',
      content: formatExecMarkdown(cmd, result),
      command: cmd,
      cwd: result.cwd,
      modelLabel: '本机终端',
      durationMs: result.durationMs,
      createdAt: Date.now(),
      exitCode: result.exitCode,
    });
  }

  async function send(prompt: string, content: string, accepted: () => void, mcpServers: Array<Record<string, unknown>> = [], historyContent = content, claim?: import('./queue-contract').QueueClaim & { id:string; token:string }) {
    if (sending.value || !prompt.trim()) return;
    runs.starting.value = true;
    historyVersion++;
    error.value = '';
    const run = createNativeRun();
    const { preview, activity, toolCount, lastTool, permissions, elapsed, stopping, runningCommand, finishActivity } = run;
    let registered = '';
    let delegated = false;
    let failure = '';
    function report(message: string) {
      failure = message;
      if (!registered || currentId.value === registered) error.value = message;
    }

    const sentAt = Date.now();
    const clock = setInterval(() => { elapsed.value = Math.floor((Date.now() - sentAt) / 1000); }, 1000);
    let chat: NativeConversation | undefined;
    let gitTurn: GitTurn | undefined;
    let replyIndex = -1;
    let completed = false;
    try {
      if (!connected.value) await refreshStatus();
      if (!connected.value) throw new Error(error.value || '请先在「本机终端」设置中一键开启本机桥接。');

      if (claim && (claim.id !== currentId.value || !background.supported || !canStreamAgent(hostInfo.value) || !activeCwd.value)) {
        throw Error('当前会话无法接管后台队列。');
      }
      const targetAgentId = activeAgentId.value;
      const selectedModel = activeModel.value;
      const acp = isAcp.value;
      const trimmed = prompt.trim();
      const explicitShell = trimmed.startsWith('!')
        ? trimmed.slice(1).trim()
        : trimmed.startsWith('/sh ')
          ? trimmed.slice(4).trim()
          : '';

      // 显式 cd 与选择器遵循相同边界，不原地改写旧会话或复用它的外部 ID。
      const cd = explicitShell.match(/^cd(?:\s+(.*))?$/);
      if (cd) {
        const next = await checkNativeDir((cd[1] || '~').trim().replace(/^"(.*)"$/, '$1'), activeCwd.value || undefined);
        if (closed) return;
        accepted();
        if (pathKey(next) !== pathKey(activeCwd.value)) beginWorkspace(next);
        return;
      }

      // 先确认发送对象，再记录消息和清空草稿。普通聊天不能降级为终端命令。
      const customProfile = targetAgentId.startsWith('acp:')
        ? acpProfiles.value.find(p => `acp:${p.id}` === targetAgentId)
        : undefined;
      if (!explicitShell) {
        if (hostInfo.value && !('agents' in hostInfo.value) && targetAgentId !== 'pi') {
          throw new Error('本机桥接脚本版本较旧，请到设置页更新安装脚本后再调用其他 Agent / ACP。');
        }
        if (targetAgentId.startsWith('acp:')) {
          if (!customProfile) throw new Error('未找到对应的自定义 ACP 配置，请在设置页检查。');
        } else if (!discoveredAgents.value.some(a => a.id === targetAgentId && a.installed)) {
          throw new Error(`未检测到本机 ${activeAgentLabel.value}。请在本机终端设置中检查安装，或选择其他 Agent 后重发。`);
        }
        if (acp && piToolsEnabled.value && (!hostInfo.value?.agentApproval || !canStreamAgent(hostInfo.value))) {
          throw new Error('当前连接不支持 ACP 逐次审批。请更新本机 Host 并重载扩展，或先切换为拒绝请求。');
        }
      }
      const conflict = runs.blocked(activeCwd.value);
      if (conflict) return 'blocked';
      const agentLabel = activeAgentLabel.value;
      const targetCwd = activeCwd.value;
      const trackTurn = tracking.value;
      const isNew = !current.value;
      chat = current.value || reactive<NativeConversation>({
        id: crypto.randomUUID(),
        agentId: targetAgentId,
        title: sessionTitle(prompt),
        cwd: targetCwd,
        model: targetAgentId === 'pi' ? selectedModel : '',
        requestedModel: targetAgentId === 'pi' ? undefined : selectedModel,
        thinking: piThinking.value,
        updatedAt: Date.now(),
        messages: [],
      });
      const user: NativeAgentMessage = { role: 'user', content: historyContent, createdAt: Date.now(),
        ...(!explicitShell && prompt === content ? { plainPrompt: true } : {}) };
      const options = {
        agentId: targetAgentId,
        acpCommand: customProfile?.command,
        agentName: customProfile?.name,
        prompt: content,
        cwd: targetCwd || undefined,
        sessionId: targetAgentId === 'pi' ? (chat.externalSessionId || chat.id) : chat.id,
        externalSessionId: chat.canResume === false ? undefined : chat.externalSessionId,
        model: selectedModel || undefined,
        thinking: targetAgentId === 'pi' ? (chat.thinking || piThinking.value) : undefined,
        toolsEnabled: piToolsEnabled.value,
        ...(acp && mcpServers.length ? { mcpServers } : {}),
      };
      if (!explicitShell && background.supported && canStreamAgent(hostInfo.value) && targetCwd) {
        const { messages, backgroundTask: _previousTask, ...metadata } = chat;
        delegated = true;
        clearInterval(clock);
        return await background.start({
          key:claim?.token || crypto.randomUUID(), claim, chat:metadata, user, previous:messages.length,
          agent:agentLabel, acp, track:trackTurn, options,
        }, accepted);
      }
      chat.messages.push(user);
      chat.updatedAt = Date.now();
      await saveNativeConversation(chat);
      if (isNew) {
        conversations.value.unshift(chat);
        currentId.value = chat.id;
      }
      if (closed) return;
      registered = chat.id;
      runs.register({ id: chat.id, cwd: targetCwd, title: chat.title, agent: explicitShell ? '终端' : agentLabel }, run);
      accepted();

      if (explicitShell) {
        runningCommand.value = true;
        await runDirectShell(chat, explicitShell);
        if (chat.messages.at(-1)?.exitCode !== 0) failure = '命令未成功完成，请查看原会话。';
      } else {
        const startedAt = Date.now();
        const controller = canStreamAgent(hostInfo.value) ? new AbortController() : undefined;
        run.attach(controller);
        if (trackTurn) replyIndex = chat.messages.length;
        const res = await runLocalAgent({
          onGitTurn: replyIndex < 0 ? undefined : turn => { gitTurn = turn; },
          ...options,
        }, controller ? {
          signal: controller.signal,
          onPermission(request) {
            if (closed || stopping.value) return request.answer(false);
            permissions.value.push(request);
          },
          onPermissionEnd(ticket) {
            permissions.value = permissions.value.filter(item => item.ticket !== ticket);
          },
          onProgress(progress) {
            if (closed || stopping.value) return;
            if (progress.activity?.length) {
              // 按开始顺序呈现。并行调用可逆序结束，不为每个分片新增历史消息。
              const rows = new Map(activity.value.map(row => [row.seq, row]));
              for (const row of progress.activity) {
                if (Number.isInteger(row?.seq) && row.seq >= 1 && row.seq <= 128) rows.set(row.seq, row);
              }
              activity.value = [...rows.values()].sort((a, b) => a.seq - b.seq);
            }
            const prefix = progress.replace ? '' : preview.value;
            preview.value = (prefix + progress.text).slice(-16384);
            toolCount.value += progress.toolCount;
            if (progress.toolName) lastTool.value = progress.toolName;
          },
        } : undefined);
        run.attach();
        preview.value = '';
        appendAgentReply(chat, res, acp, agentLabel, startedAt, finishActivity());
      }

      completed = true;
      chat.updatedAt = Date.now();
      await saveNativeConversation(chat);
      return stopping.value ? 'stopped' : 'done';
    } catch (err) {
      if (chat && stopping.value && err instanceof DOMException && err.name === 'AbortError') {
        chat.messages.push({
          role: 'assistant',
          content: preview.value ? preview.value + '\n\n（已停止，仅保留末段预览）' : '（已停止）',
          incomplete: true,
          activity: finishActivity('stopped'),
          createdAt: Date.now(),
        });
        chat.updatedAt = Date.now();
        await saveNativeConversation(chat).catch(() => { report('任务已停止，但会话保存失败。'); });
      } else if (!closed) {
        report(err instanceof Error ? err.message : '本机终端执行失败');
        if (chat && (activity.value.length || gitTurn) && chat.messages.at(-1)?.role === 'user') {
          chat.messages.push({ role: 'assistant', content: '（本轮未完成）', incomplete: true, activity: finishActivity(), createdAt: Date.now() });
          chat.updatedAt = Date.now();
          await saveNativeConversation(chat).catch(() => { report(failure + ' 执行记录未能保存。'); });
        }
      }
      return completed ? 'history-error' : stopping.value ? 'stopped' : 'failed';
    } finally {
      // 独立于消息，避免历史存储和后续提示词捕获路径或补丁。
      if (chat && replyIndex >= 0 && chat.messages[replyIndex]?.role === 'assistant') {
        gitTurns.set(chat.id + ':' + replyIndex, gitTurn || { files: [], notice: '未收到本轮差异。' });
        if (gitTurns.size > 20) gitTurns.delete(gitTurns.keys().next().value!);
      }
      clearInterval(clock);
      if (registered) runs.finish(registered, failure);
      else if (!delegated) runs.starting.value = false;
    }
  }

  return {
    conversations,
    currentId,
    current,
    error,
    connected,
    permissionGranted,
    hostInfo,
    discoveredAgents,
    acpProfiles,
    selectedAgentId,
    activeAgentId,
    activeAgentLabel,
    piModels,
    piModel,
    piThinking,
    piToolsEnabled,
    activeModel,
    modelMode,
    toolMode,
    toolHint,
    isAcp,
    sessionHint,
    activeThinking,
    defaultCwd,
    selectedCwd,
    activeCwd,
    switchWorkspace, handoffTargets, prepareHandoff,
    starting: runs.starting,
    hasRunning: runs.busy,
    tasks: runs.tasks,
    background,
    dismissTask: runs.dismiss,
    blockReason: computed(() => sending.value ? '' : runs.blocked(activeCwd.value)),
    tracking,
    toggleTracking,
    turnFor,
    sending,
    preview,
    activity,
    toolCount,
    pendingPermission,
    answerPermission,
    runLabel,
    canStop,
    stopping,
    stop,
    refreshStatus,
    refreshHistory,
    newChat,
    selectChat,
    removeChat,
    updateAnnotations,
    toggleStar,
    toggleArchive,
    clearRegular,
    chooseAgentAndModel,
    chooseModel,
    chooseThinking,
    toggleToolsEnabled,
    send,
  };
}
