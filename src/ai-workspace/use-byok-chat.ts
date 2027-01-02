import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import {
  BYOK_HISTORY_KEY,
  clearUnprotectedByokConversations,
  deleteConversation,
  listEnabledModelPool,
  loadConfig,
  loadConversations,
  resolveProviderEndpoint,
  runOpenAiCompatibleToolTurn,
  saveConversation,
  setActiveProviderModel,
  streamOpenAiCompatible,
  updateConversationAnnotations,
  type ChatMessage,
  type ChatToolStep,
  type DeepSeekAgentMessage,
  type LocalConversation,
  type ModelPoolEntry,
  type ReasoningEffort,
} from '../services/byok.service';
import {
  buildOpenAiToolsForMcpServers,
  callMcpTool,
  loadMcpServers,
  resolveMcpToolPermission,
  setMcpToolPermission,
} from '../services/mcp-hub.service';
import type { ConversationAnnotations } from './conversation-lifecycle';
import { MESSAGE_CHAR_LIMIT, sessionTitle } from './session-content';
import { publishAiNotification } from './ai-notifications';

export type McpApprovalDecision = 'allow-once' | 'allow-always' | 'deny';

export interface PendingMcpApproval {
  id: string;
  serverId: string;
  serverName: string;
  toolName: string;
  argumentsJson: string;
  resolve: (decision: McpApprovalDecision) => void;
}

const MAX_MCP_TOOL_ROUNDS = 6;

function safeParseArgs(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Local chat state only; the workbench owns the single shared UI and composer. */
export function useByokChat() {
  const conversations = ref<LocalConversation[]>([]), currentId = ref(''), error = ref('');
  const configured = ref(false);
  const providerId = ref('');
  const model = ref('deepseek-flash');
  const providerLabel = ref('DeepSeek');
  const modelPool = ref<ModelPoolEntry[]>([]);
  const effort = ref<ReasoningEffort>('high');
  const sending = ref(false);
  const pendingToolApproval = ref<PendingMcpApproval | null>(null);

  const current = computed(() => conversations.value.find(item => item.id === currentId.value));
  let controller: AbortController | null = null, closed = false;

  const onHistoryChange = (changes: any, area: string) => {
    if (area === 'local' && changes[BYOK_HISTORY_KEY] && !sending.value) {
      void refreshHistory().catch(() => { if (!closed) error.value = '本地会话读取失败。'; });
    }
  };
  onMounted(() => { if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.addListener(onHistoryChange); });
  onBeforeUnmount(() => {
    closed = true;
    pendingToolApproval.value?.resolve('deny');
    pendingToolApproval.value = null;
    controller?.abort();
    if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.removeListener(onHistoryChange);
  });

  async function refreshConfig() {
    const [config, pool] = await Promise.all([loadConfig(), listEnabledModelPool()]);
    modelPool.value = pool;
    configured.value = config.configured || pool.length > 0;
    providerId.value = config.providerId || '';
    providerLabel.value = config.label || 'DeepSeek';
    if (!current.value) model.value = config.model;
    return config;
  }

  async function refreshHistory() { const list = await loadConversations(); if (!sending.value) conversations.value = list; }
  function newChat() { if (!sending.value) { currentId.value = ''; error.value = ''; } }
  function selectChat(id: string) { if (!sending.value) { currentId.value = id; error.value = ''; } }

  async function removeChat(id: string) {
    if (sending.value) return;
    try { await deleteConversation(id); await refreshHistory(); if (currentId.value === id) currentId.value = ''; }
    catch { error.value = '删除本地会话失败，请重试。'; }
  }

  async function updateAnnotations(id: string, patch: Partial<ConversationAnnotations>) {
    if (sending.value) return;
    try {
      await updateConversationAnnotations(id, patch);
      await refreshHistory();
      if (patch.archived && currentId.value === id) currentId.value = '';
    } catch {
      error.value = '更新会话标记失败，请重试。';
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
    if (sending.value) return;
    try {
      await clearUnprotectedByokConversations(mode, scope);
      await refreshHistory();
      if (currentId.value && !conversations.value.some(c => c.id === currentId.value && !c.archived)) {
        currentId.value = '';
      }
    } catch {
      error.value = '清理常规会话失败，请重试。';
    }
  }

  async function chooseModel(chosen: string) {
    if (sending.value) return;
    if (!current.value) { model.value = chosen; return; }
    const chat = current.value, previous = chat.model; chat.model = chosen;
    try { await saveConversation(chat); }
    catch { chat.model = previous; error.value = '保存模型选择失败，请重试。'; }
  }

  async function chooseProviderModel(nextProviderId: string, chosenModel: string) {
    if (sending.value) return;
    try {
      const updated = await setActiveProviderModel(nextProviderId, chosenModel);
      providerId.value = updated.providerId || nextProviderId;
      providerLabel.value = updated.label;
      model.value = updated.model;
      configured.value = updated.configured;
      if (current.value) {
        current.value.providerId = providerId.value;
        current.value.providerLabel = providerLabel.value;
        current.value.model = updated.model;
        await saveConversation(current.value);
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : '切换模型失败。';
    }
  }

  async function chooseEffort(value: ReasoningEffort) {
    if (sending.value) return;
    if (!current.value) { effort.value = value; return; }
    const chat = current.value, previous = chat.reasoningEffort; chat.reasoningEffort = value;
    try { await saveConversation(chat); } catch { chat.reasoningEffort = previous; error.value = '保存思考强度失败，请重试。'; }
  }

  function resolvePendingApproval(decision: McpApprovalDecision) {
    const active = pendingToolApproval.value;
    if (!active) return;
    pendingToolApproval.value = null;
    active.resolve(decision);
  }

  function stop() {
    pendingToolApproval.value?.resolve('deny');
    pendingToolApproval.value = null;
    controller?.abort();
  }

  function requestToolApproval(params: {
    serverId: string;
    serverName: string;
    toolName: string;
    argumentsJson: string;
    signal: AbortSignal;
  }): Promise<McpApprovalDecision> {
    return new Promise((resolve) => {
      if (params.signal.aborted || closed) {
        resolve('deny');
        return;
      }
      const onAbort = () => {
        if (pendingToolApproval.value?.id === approval.id) {
          pendingToolApproval.value = null;
        }
        resolve('deny');
      };
      params.signal.addEventListener('abort', onAbort, { once: true });
      const approval: PendingMcpApproval = {
        id: crypto.randomUUID(),
        serverId: params.serverId,
        serverName: params.serverName,
        toolName: params.toolName,
        argumentsJson: params.argumentsJson,
        resolve: (decision) => {
          params.signal.removeEventListener('abort', onAbort);
          resolve(decision);
        },
      };
      pendingToolApproval.value = approval;
    });
  }

  async function send(prompt: string, content: string, accepted: () => void, mountedMcpIds: string[] = [], historyContent = content) {
    if (sending.value || !configured.value || !prompt.trim()) return;
    if (content.length > MESSAGE_CHAR_LIMIT) { error.value = '消息及附件内容过长，请控制在 100,000 字符以内。'; return; }
    sending.value = true; error.value = ''; controller = new AbortController();
    let chat: LocalConversation | undefined, user: ChatMessage | undefined, assistant: ChatMessage | undefined, sent = false;
    let outcome: 'success' | 'error' | 'unknown' | null = null;
    let activeLabel = providerLabel.value || 'AI 模型';

    try {
      const targetProviderId = current.value?.providerId || providerId.value || undefined;
      const config = await resolveProviderEndpoint(targetProviderId);
      if (!config.configured) throw new Error('请先在「模型中心」配置至少一个可用的模型提供商。');
      activeLabel = config.label || 'AI 模型';
      providerLabel.value = activeLabel;

      chat = current.value || reactive<LocalConversation>({
        id: crypto.randomUUID(),
        provider: 'deepseek',
        providerId: config.providerId,
        providerLabel: activeLabel,
        model: model.value || config.model,
        reasoningEffort: effort.value,
        mcpServerIds: mountedMcpIds.length ? [...mountedMcpIds] : undefined,
        title: sessionTitle(prompt),
        updatedAt: Date.now(),
        messages: [],
      });
      chat.mcpServerIds = mountedMcpIds.length ? [...mountedMcpIds] : undefined;
      const history: ChatMessage[] = [...chat.messages.filter(m => !m.incomplete), { role: 'user', content }];
      const startedAt = Date.now();

      // Persist incomplete message placeholders before streaming so reloads keep the user prompt.
      user = { role: 'user', content: historyContent, incomplete: true, createdAt: startedAt };
      assistant = { role: 'assistant', content: '', incomplete: true, createdAt: startedAt };
      chat.messages.push(user, assistant);
      user = chat.messages[chat.messages.length - 2];
      assistant = chat.messages[chat.messages.length - 1];
      chat.updatedAt = Date.now();
      await saveConversation(chat);

      if (controller.signal.aborted || closed) {
        chat.messages.splice(-2);
        if (chat.messages.length) await saveConversation(chat);
        else await deleteConversation(chat.id);
        throw new DOMException('已停止生成。', 'AbortError');
      }
      if (!current.value) { conversations.value.unshift(chat); currentId.value = chat.id; }
      accepted(); sent = true;

      // Check whether mounted MCP servers expose active tools
      const allMcpServers = mountedMcpIds.length ? await loadMcpServers() : [];
      const compiledMcp = mountedMcpIds.length
        ? buildOpenAiToolsForMcpServers(allMcpServers, mountedMcpIds)
        : { openAiTools: [], lookup: new Map() };

      let liveUsage: ChatMessage['usage'] = null;
      const accumulateUsage = (u: ChatMessage['usage'] | null | undefined) => {
        if (!u) return;
        if (!liveUsage) {
          liveUsage = { ...u };
          return;
        }
        liveUsage = {
          input: (liveUsage.input || 0) + (u.input || 0),
          output: (liveUsage.output || 0) + (u.output || 0),
          cacheRead: (liveUsage.cacheRead || 0) + (u.cacheRead || 0),
          reasoning: (liveUsage.reasoning || 0) + (u.reasoning || 0),
          totalTokens: (liveUsage.totalTokens || 0) + (u.totalTokens || 0),
        };
      };
      if (compiledMcp.openAiTools.length > 0) {
        const agentMessages: DeepSeekAgentMessage[] = history.map(m => ({ role: m.role, content: m.content }));
        const executedSteps: ChatToolStep[] = [];
        let finalContent = '';

        for (let round = 0; round < MAX_MCP_TOOL_ROUNDS; round++) {
          if (controller.signal.aborted) throw new DOMException('已停止生成。', 'AbortError');
          const turn = await runOpenAiCompatibleToolTurn(
            config,
            chat.model,
            agentMessages,
            compiledMcp.openAiTools,
            controller.signal,
            chat.reasoningEffort || 'high'
          );
          accumulateUsage(turn.usage);
          if (turn.reasoning && assistant) {
            assistant.reasoning = assistant.reasoning ? `${assistant.reasoning}\n\n${turn.reasoning}` : turn.reasoning;
          }
          if (!turn.toolCalls.length) {
            finalContent = turn.content;
            break;
          }

          agentMessages.push({
            role: 'assistant',
            content: turn.content || null,
            tool_calls: turn.toolCalls.map(tc => ({
              id: tc.id,
              type: 'function',
              function: { name: tc.name, arguments: tc.argumentsJson },
            })),
          });

          for (const call of turn.toolCalls) {
            if (controller.signal.aborted) throw new DOMException('已停止生成。', 'AbortError');
            const bound = compiledMcp.lookup.get(call.name);
            if (!bound) {
              agentMessages.push({ role: 'tool', tool_call_id: call.id, content: `工具 ${call.name} 不可用。` });
              continue;
            }
            const argsObj = safeParseArgs(call.argumentsJson);
            let permission = resolveMcpToolPermission(bound.server, bound.tool.name);
            if (permission === 'ask') {
              const decision = await requestToolApproval({
                serverId: bound.server.id,
                serverName: bound.server.name,
                toolName: bound.tool.name,
                argumentsJson: call.argumentsJson,
                signal: controller.signal,
              });
              if (controller.signal.aborted) throw new DOMException('已停止生成。', 'AbortError');
              if (decision === 'allow-always') {
                await setMcpToolPermission(bound.server.id, bound.tool.name, 'allow');
                bound.server.toolPermissions = { ...(bound.server.toolPermissions || {}), [bound.tool.name]: 'allow' };
                permission = 'allow';
              } else if (decision === 'allow-once') {
                permission = 'allow';
              } else {
                permission = 'deny';
              }
            }

            if (permission === 'deny') {
              executedSteps.push({
                name: bound.tool.name,
                serverName: bound.server.name,
                args: argsObj,
                status: 'denied',
                summary: '用户拒绝执行',
              });
              assistant.toolSteps = [...executedSteps];
              agentMessages.push({ role: 'tool', tool_call_id: call.id, content: '用户拒绝执行该 MCP 工具，请在不调用此工具的前提下继续回答或说明原因。' });
              continue;
            }

            try {
              const res = await callMcpTool(bound.server, bound.tool.name, argsObj, { signal: controller.signal });
              executedSteps.push({
                name: bound.tool.name,
                serverName: bound.server.name,
                args: argsObj,
                status: res.ok ? 'ok' : 'error',
                summary: `${res.latencyMs}ms`,
              });
              assistant.toolSteps = [...executedSteps];
              agentMessages.push({ role: 'tool', tool_call_id: call.id, content: res.text });
            } catch (toolErr) {
              if (controller.signal.aborted || (toolErr instanceof Error && toolErr.name === 'AbortError')) {
                throw toolErr;
              }
              const errMsg = toolErr instanceof Error ? toolErr.message : 'MCP 工具执行失败';
              executedSteps.push({
                name: bound.tool.name,
                serverName: bound.server.name,
                args: argsObj,
                status: 'error',
                summary: errMsg.slice(0, 80),
              });
              assistant.toolSteps = [...executedSteps];
              agentMessages.push({ role: 'tool', tool_call_id: call.id, content: `工具执行失败：${errMsg}` });
            }
          }
        }

        if (!finalContent.trim() && executedSteps.length > 0 && !controller.signal.aborted) {
          const synthTurn = await runOpenAiCompatibleToolTurn(
            config,
            chat.model,
            [
              ...agentMessages,
              { role: 'user', content: '已达到单轮工具调用上限，请基于上述工具返回结果直接给出最终答复，不要再发起新的工具调用。' },
            ],
            [],
            controller.signal,
            chat.reasoningEffort || 'high'
          );
          if (synthTurn.reasoning && assistant) {
            assistant.reasoning = assistant.reasoning ? `${assistant.reasoning}\n\n${synthTurn.reasoning}` : synthTurn.reasoning;
          }
          accumulateUsage(synthTurn.usage);
          finalContent = synthTurn.content;
        }

        if (executedSteps.length) {
          assistant.toolSteps = executedSteps;
          assistant.toolSummary = `MCP 工具：${executedSteps.map(s => `${s.serverName ? `${s.serverName}/` : ''}${s.name}`).join(' · ')}`;
        }
        assistant.content = finalContent;
      } else {
        await streamOpenAiCompatible(
          config,
          chat.model,
          history,
          controller.signal,
          chunk => { if (assistant) assistant.content += chunk; },
          chat.reasoningEffort || 'high',
          chunk => { if (assistant) assistant.reasoning = (assistant.reasoning || '') + chunk; },
          usage => { liveUsage = usage; }
        );
      }

      if (!assistant.content.trim()) throw new Error('没有返回可显示的正文。');
      const inputChars = history.reduce((acc, m) => acc + m.content.length, 0);
      assistant.usage = liveUsage || {
        input: Math.ceil(inputChars / 3),
        output: Math.ceil(assistant.content.length / 3),
        ...(assistant.reasoning ? { reasoning: Math.ceil(assistant.reasoning.length / 3) } : {}),
      };
      user.incomplete = false;
      assistant.incomplete = false;
      assistant.durationMs = Date.now() - startedAt;
      assistant.createdAt = Date.now();
      outcome = 'success';
    } catch (e) {
      if (sent && !controller?.signal.aborted) {
        outcome = e instanceof Error && /（(?:401|402|429)）|HTTP \d{3}/.test(e.message) ? 'error' : 'unknown';
      }
      if (chat && user && assistant && !sent) chat.messages = chat.messages.filter(m => m !== user && m !== assistant);
      if (!closed) {
        error.value = controller?.signal.aborted
          ? '已停止生成；请求可能已计费。未完成的内容不会加入后续上下文。'
          : `${e instanceof Error ? e.message : '请求失败'}${sent ? ' 请求可能已计费，未完成内容不会加入后续上下文。' : ''}`;
      }
    } finally {
      pendingToolApproval.value = null;
      if (chat && sent) {
        chat.updatedAt = Date.now();
        try { await saveConversation(chat); }
        catch { outcome = 'unknown'; if (!closed) error.value = '回复保存失败，请勿关闭页面并检查浏览器存储。'; }
        if (outcome) {
          try { await publishAiNotification(`ai_ds_${crypto.randomUUID()}`, activeLabel, chat.title, outcome); }
          catch { if (!closed) error.value = '回复已结束，但通知未能保存，请在当前会话查看结果。'; }
        }
      }
      controller = null; sending.value = false;
    }
  }

  return {
    conversations,
    currentId,
    current,
    error,
    configured,
    providerId,
    model,
    providerLabel,
    modelPool,
    effort,
    sending,
    pendingToolApproval,
    refreshConfig,
    refreshHistory,
    newChat,
    selectChat,
    removeChat,
    updateAnnotations,
    toggleStar,
    toggleArchive,
    clearRegular,
    chooseModel,
    chooseProviderModel,
    chooseEffort,
    resolvePendingApproval,
    stop,
    send,
  };
}
