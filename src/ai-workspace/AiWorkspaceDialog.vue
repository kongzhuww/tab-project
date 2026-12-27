<script setup lang="ts">
import { computed, defineAsyncComponent, defineComponent, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { dockLifecycleController } from "../dock/dock-lifecycle.store";
import type { AiHotFeedArticle } from "../aihot/aihot-feed-store";
import { messageWithArticles } from "./session-content";
import ProviderPicker from "./ProviderPicker.vue";
import NativePermissionBar from "./NativePermissionBar.vue";
import NativeRunTrace from "./NativeRunTrace.vue";
import NativeTurnDiff from './NativeTurnDiff.vue';
import { inspectInput, inspectMcp, type ContextPlan } from './context-inspector';
import NativeHandoff from './NativeHandoff.vue';
import NativeContinuation from './NativeContinuation.vue';
import { useNativeHandoff } from './use-native-handoff';
import NativeComposerMenu from './NativeComposerMenu.vue';
import NativeTaskList from './NativeTaskList.vue';
import NativeTaskCenter from './NativeTaskCenter.vue';
import NativeQueueBar from './NativeQueueBar.vue';
import { useNativeQueue } from './use-native-queue';
import NativeGitPanel from './NativeGitPanel.vue';
import NativeWorkspacePicker from "./NativeWorkspacePicker.vue";
import { pathKey, workspaceName } from './native-workspaces';
import McpMountPopover from "./McpMountPopover.vue";
import { useByokChat } from './use-byok-chat';
import { useNativeAgent } from './use-native-agent';
import { buildAcpMcpServersPayload, loadMcpServers, type McpServerConfig } from '../services/mcp-hub.service';
import { inferModelCapabilities } from '../services/model-capabilities';
import type { AiSettingsTab } from './AiSettings.vue';
import { readAiSettingsLink } from './settings-link';
import ConversationSidebar from './ConversationSidebar.vue';
import ComposerTools from "./ComposerTools.vue";
import ClawdMascot from "./ClawdMascot.vue";
import LoadingIndicator from "./LoadingIndicator.vue";
import ResourceAttachmentCard from "./ResourceAttachment.vue";
import { messageWithResources, RESOURCE_LIMIT, type ResourceAttachment } from "./resource-content";
import { parseTodoistResource, TODOIST_RESOURCE_MIME } from '../todoist/task-resource';
import { shouldSendComposer } from "./composer-keyboard";
import { aiWorkspaceBridge } from "./workspace-bridge";
import ReplyFooter from './ReplyFooter.vue';
import { buildSessionTelemetry, extractChangedFiles, formatCompactK, parseContextWindowSize, type HudTurnInput } from "./token-hud";
import { resolveProviderEndpoint } from '../services/byok.service';
import { pluginMarketController } from "../modules/market-store";
import {
  estimateResourceContextTokens,
  getCurrentAiAuthRevision,
  onAiRetrievalRevoked,
  resolveAuthorizedResourcesByIds,
  resolveProviderDataDestination,
  searchAuthorizedResources,
  validatePreSendRetrievalContext,
  type AuthorizedResourceResult,
  type DataDestination,
  type StagedAiResourceContext,
} from "../services/ai-resource-retrieval";

const TokenHudPopover = defineAsyncComponent(() => import('./TokenHudPopover.vue'));
const CipherRippleCanvas = defineAsyncComponent(() => import('./CipherRippleCanvas.vue'));
const HomeUsageCard = defineAsyncComponent(() => import('./HomeUsageCard.vue'));

const AiHotPanel = defineAsyncComponent(() => import('./AiHotPanel.vue'));
const ContextCenter = defineAsyncComponent(() => import('./ContextCenter.vue'));
const ResourcePanel = defineAsyncComponent(() => import('./ResourcePanel.vue'));
const TodoistPanel = defineAsyncComponent(() => import('./TodoistPanel.vue'));
const AiSettings = defineAsyncComponent(() => import('./AiSettings.vue'));
const AiSchedulePanel = defineAsyncComponent(() => import('./AiSchedulePanel.vue'));
const EmployeesPanel = defineAsyncComponent(() => import('../agents/EmployeesPanel.vue'));
const MessageMarkdown = defineAsyncComponent({
  loader: () => import('./MessageMarkdown.vue'),
  loadingComponent: defineComponent({ setup: () => () => h(LoadingIndicator, { label: '正在加载内容' }) }),
  errorComponent: defineComponent({ props: { content: String }, setup: props => () => h('div', { style: 'white-space:pre-wrap' }, props.content || '') }),
  delay: 150
});

const service = ref<'deepseek' | 'native'>('native');
type WorkspaceSection = 'chat' | 'schedule' | 'agents' | 'tasks' | 'context';
const AI_WORKSPACE_SECTION_SESSION_KEY = 'lw-multica-section';
function readSavedWorkspaceSection(): WorkspaceSection {
  try {
    const saved = sessionStorage.getItem(AI_WORKSPACE_SECTION_SESSION_KEY);
    if (saved === 'context' || saved === 'tasks' || saved === 'chat' || saved === 'schedule' || saved === 'agents') return saved;
  } catch {}
  return 'chat';
}
const workspaceSection = ref<WorkspaceSection>(readSavedWorkspaceSection());
const contextOpened = ref(workspaceSection.value === 'context');
const scheduleOpened = ref(workspaceSection.value === 'schedule'), agentsOpened = ref(workspaceSection.value === 'agents');
watch(workspaceSection, section => {
  try { sessionStorage.setItem(AI_WORKSPACE_SECTION_SESSION_KEY, section); } catch {}
});
const workspaceVisible = computed(() => fullscreenCardState.activeId === 'multica');
const byok = useByokChat();
const { conversations: localConversations, current: byokCurrent, currentId: byokCurrentId, error: byokError, configured: byokConfigured, providerId: byokProviderId, model: byokModel, providerLabel: byokLabel, modelPool: byokModelPool, effort: byokEffort, sending: byokSending, pendingToolApproval: byokPendingApproval } = byok;
const settingsOpen = ref(false), settingsBusy = ref(false);
const nativeAgent = useNativeAgent(() => workspaceVisible.value && workspaceSection.value === 'chat' && service.value === 'native' && !settingsOpen.value,
  () => workspaceVisible.value && workspaceSection.value === 'tasks');
const { activity: nativeActivity, pendingPermission: nativePermission, preview: nativePreview, canStop: nativeCanStop, stopping: nativeStopping, runLabel: nativeRunLabel, conversations: nativeConversations, current: nativeCurrent, currentId: nativeCurrentId, error: nativeError, connected: nativeConnected, hostInfo: nativeHostInfo, discoveredAgents: nativeDiscoveredAgents, acpProfiles: nativeAcpProfiles, activeAgentId: nativeActiveAgentId, activeAgentLabel: nativeActiveAgentLabel, piModels: nativePiModels, activeModel: nativeActiveModel, activeThinking: nativeActiveThinking, piToolsEnabled: nativeToolsEnabled, sending: nativeSending } = nativeAgent;
const deepseekModels = ref<string[]>([]);
const mcpServers = ref<McpServerConfig[]>([]);
const mountedMcpIds = ref<string[]>([]);
const mountPicker = ref<InstanceType<typeof McpMountPopover>>();
const composerTools = ref<InstanceType<typeof ComposerTools>>();
async function refreshMcpServers() {
  try {
    mcpServers.value = await loadMcpServers();
    const validIds = new Set(mcpServers.value.filter(s => s.enabled).map(s => s.id));
    mountedMcpIds.value = mountedMcpIds.value.filter(id => validIds.has(id));
  } catch {
    mcpServers.value = [];
  }
}
function toggleMountedMcp(serverId: string) {
  if (mountedMcpIds.value.includes(serverId)) {
    mountedMcpIds.value = mountedMcpIds.value.filter(id => id !== serverId);
  } else {
    mountedMcpIds.value = [...mountedMcpIds.value, serverId];
  }
}
async function refreshByokConfig() { try { const c = await byok.refreshConfig(); deepseekModels.value = c.configured ? (c.models.length ? c.models : [c.model].filter(Boolean)) : []; } catch { deepseekModels.value = []; } }
async function refreshLocalConversations() { try { await byok.refreshHistory(); } catch { byokError.value = '本地会话读取失败。'; } }
async function refreshNativeAgent() { await Promise.all([nativeAgent.refreshStatus(), nativeAgent.refreshHistory()]); }
onMounted(() => { void refreshByokConfig(); void refreshLocalConversations(); void refreshNativeAgent(); void refreshMcpServers(); });
watch(workspaceVisible, visible => {
  if (visible) {
    void refreshByokConfig();
    void refreshLocalConversations();
    void refreshNativeAgent();
    void refreshMcpServers();
  } else {
    activePanel.value = null;
    settingsOpen.value = false;
    settingsBusy.value = false;
  }
});
function openLocalConversation(id: string) {
  if (anySending.value || nativeAgent.hasRunning.value) return;
  workspaceSection.value = 'chat';
  byok.selectChat(id);
  service.value = 'deepseek';
  const target = localConversations.value.find(c => c.id === id);
  const enabledSet = new Set(mcpServers.value.filter(s => s.enabled).map(s => s.id));
  mountedMcpIds.value = (target?.mcpServerIds || []).filter(mid => enabledSet.has(mid));
}
function openNativeConversation(id: string) { if (navigationLocked.value) return; workspaceSection.value = 'chat'; nativeAgent.selectChat(id); service.value = 'native'; }
function chooseDeepseek(model: string) {
  if (nativeAgent.hasRunning.value) { notice.value = '请先完成本机任务再切换 API 服务。'; return; }
  if (service.value !== 'deepseek') { byok.newChat(); service.value = 'deepseek'; }
  void byok.chooseModel(model);
}
function chooseProviderModel(nextProviderId: string, modelId: string) {
  if (anySending.value) return;
  if (nativeAgent.hasRunning.value) { notice.value = '请先完成本机任务再切换 API 服务。'; return; }
  workspaceSection.value = 'chat';
  if (service.value !== 'deepseek') { byok.newChat(); service.value = 'deepseek'; }
  void byok.chooseProviderModel(nextProviderId, modelId);
}
function chooseNative(agentId = 'pi', modelId?: string) {
  if (anySending.value) return;
  workspaceSection.value = 'chat';
  if (service.value !== 'native') nativeAgent.newChat();
  service.value = 'native';
  void nativeAgent.chooseAgentAndModel(agentId, modelId);
}
function newConversation() {
  if (navigationLocked.value) return;
  workspaceSection.value = 'chat';
  resetRetrievalNotice();
  if (service.value === 'deepseek') { mountedMcpIds.value = []; byok.newChat(); }
  else nativeAgent.newChat();
}
async function clearRegularWorkspaceConversations(scope: 'active' | 'archived') {
  if (navigationLocked.value || nativeAgent.hasRunning.value) return;
  await Promise.all([
    byok.clearRegular('delete', scope),
    nativeAgent.clearRegular('delete', scope),
  ]);
}
const notice = ref("");
// Default to the unified model providers tab ('providers'); inline hints can jump directly to 'providers', 'mcp', or 'native'.
const settingsTab = ref<AiSettingsTab>('providers');
function openSettings(tab: AiSettingsTab = 'providers') { settingsTab.value = tab; settingsOpen.value = true; }
let settingsLinkHandled = false;
watch(workspaceVisible, visible => {
  if (!visible || settingsLinkHandled || typeof location === 'undefined') return;
  const requested = readAiSettingsLink(location.href);
  if (requested) { settingsLinkHandled = true; openSettings(requested); }
}, { immediate: true });
const activePanel = ref<'aihot' | 'bilibili' | 'github' | 'todoist' | null>(null);
const todoistPanelOpened = ref(false);
watch(activePanel, panel => { if (panel === 'todoist') todoistPanelOpened.value = true; });
const resourceBrowserOpen = computed(() => workspaceSection.value === 'chat' && Boolean(activePanel.value));
const composerWrap = ref<HTMLElement | null>(null);
let composerMotion: Animation | undefined;
let composerMotionVersion = 0;
watch([resourceBrowserOpen, () => currentConversation.value], async () => {
  const node = composerWrap.value;
  if (!node || !workspaceVisible.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const before = node.getBoundingClientRect();
  composerMotion?.cancel();
  const version = ++composerMotionVersion;
  await nextTick();
  if (version !== composerMotionVersion || !node.isConnected || node !== composerWrap.value || !workspaceVisible.value) return;
  const after = node.getBoundingClientRect();
  const x = before.left - after.left, y = before.top - after.top;
  if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
  composerMotion = node.animate(
    [{ transform: `translate3d(${x}px, ${y}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }],
    { duration: 640, easing: 'cubic-bezier(.25, .9, .3, 1)' }
  );
}, { flush: 'pre' });
const retrievedCandidates = ref<AuthorizedResourceResult[]>([]);
const selectedCandidateKeys = ref<string[]>([]);
const retrievedAuthRevision = ref(0);
const retrievalSearching = ref(false);
const retrievalPanelOpen = ref(false);
const retrievalNotice = ref('');
const confirmedModifiedSignature = ref('');
const draftMutationVersion = ref(0);
const candidateKey = (item: AuthorizedResourceResult) => `${item.module}:${item.id}`;
const selectedRetrievalItems = computed(() =>
  selectedCandidateKeys.value
    .map((key) => retrievedCandidates.value.find((item) => candidateKey(item) === key))
    .filter((item): item is AuthorizedResourceResult => Boolean(item))
);
const estimatedRetrievalTokens = computed(() => estimateResourceContextTokens(selectedRetrievalItems.value));

// 检索反馈只属于发起检索的草稿；切换后忽略晚到的旧结果。
let retrievalRequest = 0;
function resetRetrievalNotice(): void {
  retrievalRequest++;
  retrievalSearching.value = false;
  retrievalNotice.value = '';
}

function clearStagedRetrieval(): void {
  resetRetrievalNotice();
  retrievedCandidates.value = [];
  selectedCandidateKeys.value = [];
  retrievedAuthRevision.value = 0;
  retrievalPanelOpen.value = false;
  confirmedModifiedSignature.value = '';
  draftMutationVersion.value += 1;
}

let stopRevocationWatch: (() => void) | null = null;
onMounted(() => {
  stopRevocationWatch = onAiRetrievalRevoked(() => {
    const hadContext = retrievedCandidates.value.length > 0;
    clearStagedRetrieval();
    if (hadContext) retrievalNotice.value = '跨模块资料授权已撤销，待发送资料上下文已自动清空。';
  });
});

async function searchStagedResources(rawQuery?: string): Promise<void> {
  const q = (rawQuery ?? draft.value.text.replace(/^@资料\s*/i, '')).trim();
  const request = ++retrievalRequest;
  retrievalNotice.value = '';
  retrievalSearching.value = true;
  try {
    const res = await searchAuthorizedResources({
      query: q,
      projection: 'snippet',
      includeExcerpt: false,
      limit: 8,
      isModuleEnabled: (owner) => pluginMarketController.isInstalled(owner),
    });
    if (request !== retrievalRequest) return;
    if (!res.authorized) {
      clearStagedRetrieval();
      retrievalNotice.value = res.blockedReason || '尚未开启 AI 跨模块资料检索授权（请在设置 → MCP 工具中开启）。';
      return;
    }
    retrievedCandidates.value = [...res.results];
    selectedCandidateKeys.value = res.results.slice(0, 3).map(candidateKey);
    retrievedAuthRevision.value = res.authRevision;
    confirmedModifiedSignature.value = '';
    draftMutationVersion.value += 1;
    retrievalPanelOpen.value = true;
    if (!res.results.length) {
      retrievalNotice.value = res.blockedReason || '未找到匹配的本地资料。';
    }
  } finally {
    if (request === retrievalRequest) retrievalSearching.value = false;
  }
}

function toggleCandidate(item: AuthorizedResourceResult): void {
  const key = candidateKey(item);
  confirmedModifiedSignature.value = '';
  draftMutationVersion.value += 1;
  if (selectedCandidateKeys.value.includes(key)) {
    selectedCandidateKeys.value = selectedCandidateKeys.value.filter((k) => k !== key);
  } else {
    selectedCandidateKeys.value = [...selectedCandidateKeys.value, key];
  }
}

onBeforeUnmount(() => {
  composerMotionVersion++;
  composerMotion?.cancel();
  stopRevocationWatch?.();
  stopRevocationWatch = null;
});
const dragged = ref<{ kind:'resource'; value:ResourceAttachment } | { kind:'article'; value:AiHotFeedArticle } | null>(null);
const todoistDragOver = ref(false);
function hasTodoistDrag(event:DragEvent) { return activePanel.value === 'todoist' && Array.from(event.dataTransfer?.types || []).includes(TODOIST_RESOURCE_MIME); }
function acceptDrag(event:DragEvent) { if ((dragged.value || hasTodoistDrag(event)) && !anySending.value) { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'; todoistDragOver.value = hasTodoistDrag(event); } }
function leaveComposer(event:DragEvent) { if (!event.currentTarget || !(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) todoistDragOver.value = false; }
function dropResource(event:DragEvent) {
  const todoist = hasTodoistDrag(event);
  todoistDragOver.value = false;
  if ((!dragged.value && !todoist) || anySending.value) return;
  event.preventDefault();
  if (todoist) {
    const resource = parseTodoistResource(event.dataTransfer?.getData(TODOIST_RESOURCE_MIME) || '');
    if (resource && !draft.value.resources.some(item => item.kind === 'todoist' && item.id === resource.id)) toggleResource(resource);
  } else {
    const item=dragged.value; dragged.value=null;
    if (!item) return;
    if (item.kind === 'article') {
      if (!draft.value.articles.some(article => article.url === item.value.url && article.title === item.value.title)) toggleArticle(item.value);
    } else if (!draft.value.resources.some(resource => resource.kind === item.value.kind && resource.id.toLowerCase() === item.value.id.toLowerCase())) toggleResource(item.value);
  }
  void nextTick(() => composerInput.value?.focus());
}
const composerInput = ref<HTMLTextAreaElement | null>(null);
const drafts = reactive<Record<string, { text: string; recipient?:string; recipientDir?:string; articles: AiHotFeedArticle[]; resources: ResourceAttachment[] }>>({ new: { text: "", articles: [], resources: [] } });
const draftKey = computed(() => service.value === 'native'
  ? (nativeCurrentId.value ? `native:${nativeCurrentId.value}` : `new-native:${pathKey(nativeAgent.activeCwd.value)}`)
  : (byokCurrentId.value ? `byok:${byokCurrentId.value}` : 'new'));
watch(draftKey, () => { if (retrievalPanelOpen.value || retrievalSearching.value) clearStagedRetrieval(); }, { flush: 'sync' });
// 按会话保留挂载选择，不复制 MCP 凭据。
const nativeMounts = new Map<string, string[]>();
watch(draftKey, (next, previous) => {
  if (previous.startsWith('native:')) nativeMounts.set(previous, [...mountedMcpIds.value]);
  if (next.startsWith('native:')) {
    const saved = nativeMounts.get(next);
    if (saved || !nativeAgent.starting.value) {
      mountedMcpIds.value = (saved || []).filter(id => mcpServers.value.some(s => s.enabled && s.id === id));
    }
  } else if (next.startsWith('new-native:')) mountedMcpIds.value = [];
  notice.value = '';
}, { flush: 'sync' });
const currentConversation = computed(() => service.value === 'native' ? Boolean(nativeCurrent.value) : Boolean(byokCurrent.value));
const navigationLocked = computed(() => byokSending.value || nativeAgent.starting.value);
const anySending = computed(() => byokSending.value || nativeSending.value);
const draft = computed(() => drafts[draftKey.value] || (drafts[draftKey.value] = { text: "", articles: [], resources: [] }));
watch(() => [workspaceVisible.value, aiWorkspaceBridge.pending?.id, anySending.value || nativeAgent.hasRunning.value] as const, async ([visible, id, busy]) => {
  if (!visible || !id || busy) return;
  const request = aiWorkspaceBridge.pending;
  if (!request || request.id !== id) return;
  if (request.kind === 'deepseek') {
    await refreshLocalConversations();
    if (!workspaceVisible.value || aiWorkspaceBridge.pending?.id !== id || anySending.value || nativeAgent.hasRunning.value) return;
    if (!localConversations.value.some(item => item.id === request.conversationId)) { byokError.value = '该本地会话已不存在。'; aiWorkspaceBridge.pending = null; return; }
    openLocalConversation(request.conversationId);
  } else {
    if (request.target?.service === 'deepseek') {
      workspaceSection.value = 'chat';
      service.value = 'deepseek';
      byok.newChat();
      if (request.target.model) void byok.chooseModel(request.target.model);
    } else if (request.target?.service === 'native') {
      chooseNative(request.target.nativeAgentId || 'pi', request.target.model || '');
    } else {
      newConversation();
    }
    const existing = draft.value.text;
    draft.value.text = existing.trim() ? `${existing}\n\n${request.text}` : request.text;
    if (request.resource && !draft.value.resources.some(item => item.kind === request.resource!.kind && item.id.toLowerCase() === request.resource!.id.toLowerCase())) {
      if (draft.value.resources.length < RESOURCE_LIMIT) draft.value.resources.push(request.resource);
      else {
        const message = `草稿已有 ${RESOURCE_LIMIT} 个资源，仓库 ${request.resource.id} 未添加；请先移除一个资源再添加。`;
        if (service.value === 'deepseek') byokError.value = message; else notice.value = message;
      }
    }
    activePanel.value = null;
    void nextTick(() => composerInput.value?.focus());
  }
  if (aiWorkspaceBridge.pending?.id === id) aiWorkspaceBridge.pending = null;
}, { immediate: true });
function navigateWorkspace(section: Exclude<WorkspaceSection,'chat'>) {
  if (section==='context') {
    if (projectMenu.value?.hasRefs() || handoff.open.value || retrievalPanelOpen.value || retrievalSearching.value) {
      notice.value='请先处理当前项目引用、交接单或检索资料。'; return;
    }
    contextOpened.value=true;
  }
  workspaceSection.value = section; activePanel.value = null;
  if (section === 'schedule') scheduleOpened.value = true;
  if (section === 'agents') agentsOpened.value = true;
}
function openStandaloneLibrary() {
  dockLifecycleController.openApp('backpack');
}
function resizeComposer() {
  const input = composerInput.value;
  if (!input) return;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
}
watch([service, draftKey, workspaceVisible, workspaceSection, () => draft.value.text], resetRetrievalNotice, { flush: 'sync' });
watch([draftKey, () => draft.value.text, workspaceVisible], () => { void nextTick(resizeComposer); }, { flush: "post" });
const copiedKey = ref('');
let copiedTimer: ReturnType<typeof setTimeout> | null = null;
async function copyMessage(text: string, key: string) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copiedKey.value = key;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => { if (copiedKey.value === key) copiedKey.value = ''; }, 1500);
  } catch {}
}
function relativeTimeLabel(ts?: number) {
  if (!ts) return '';
  const mins = Math.floor(Math.max(0, Date.now() - ts) / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时前`;
  return `${Math.floor(hours / 24)}天前`;
}
function turnIndexOf(messages: Array<{ role: string }>, index: number) {
  let count = 0;
  for (let i = 0; i <= index; i++) {
    if (messages[i]?.role === 'assistant') count++;
  }
  return count;
}
const conversationEl = ref<HTMLElement | null>(null);
// 只在用户仍位于底部时跟随输出，不打断向上翻阅。
watch([nativePreview, nativeAgent.activity, nativeSending, () => nativeCurrent.value?.messages.length], async () => {
  if (service.value !== 'native' || !workspaceVisible.value || workspaceSection.value !== 'chat') return;
  const before = conversationEl.value;
  if (before && before.scrollHeight - before.scrollTop - before.clientHeight > 80) return;
  await nextTick();
  const el = conversationEl.value;
  if (el && service.value === 'native' && (!before || el === before)) el.scrollTop = el.scrollHeight;
});
const activeRailIndex = ref(0);
const railAnchors = computed(() => {
  if (service.value === 'native' && nativeCurrent.value) {
    return nativeCurrent.value.messages
      .map((m, idx) => ({ idx, role: m.role, label: m.content.slice(0, 42) }))
      .filter(item => item.role === 'user');
  }
  if (service.value === 'deepseek' && byokCurrent.value) {
    return byokCurrent.value.messages
      .map((m, idx) => ({ idx, role: m.role, label: m.content.slice(0, 42) }))
      .filter(item => item.role === 'user');
  }
  return [];
});
function scrollToTurn(idx: number) {
  activeRailIndex.value = idx;
  const target = conversationEl.value?.querySelector<HTMLElement>(`[data-turn-anchor="${idx}"]`);
  target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
watch(railAnchors, anchors => {
  if (anchors.length) activeRailIndex.value = anchors[anchors.length - 1].idx;
}, { immediate: true });
const hudOpen = ref(false);
const hudAnchorEl = ref<HTMLElement | null>(null);
const hudAnchorRect = ref<{ left: number; right: number; top: number; bottom: number } | null>(null);
const hudAlign = ref<'left' | 'right'>('right');
const isPetThinking = computed(() => {
  if (service.value === 'deepseek' && byokSending.value && byokCurrent.value) {
    const last = byokCurrent.value.messages[byokCurrent.value.messages.length - 1];
    return Boolean(last && last.role === 'assistant' && !last.content);
  }
  if (service.value === 'native' && nativeSending.value) return true;
  return false;
});
const activePetError = computed(() => {
  if (service.value === 'native') return Boolean(nativeError.value);
  return Boolean(byokError.value);
});
watch([workspaceVisible, workspaceSection], ([visible, sec]) => {
  if (!visible || sec !== 'chat') {
    hudOpen.value = false;
    hudAnchorEl.value = null;
  }
});
function syncHudAnchorRect() {
  const el = hudAnchorEl.value;
  if (!hudOpen.value || !el || !el.isConnected) return;
  const rect = el.getBoundingClientRect();
  hudAnchorRect.value = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
}
function toggleHud(event: MouseEvent, align: 'left' | 'right') {
  const el = event.currentTarget as HTMLElement | null;
  if (hudOpen.value && hudAlign.value === align) {
    hudOpen.value = false;
    hudAnchorEl.value = null;
    return;
  }
  hudAlign.value = align;
  hudAnchorEl.value = el;
  const rect = el ? el.getBoundingClientRect() : null;
  hudAnchorRect.value = rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } : null;
  hudOpen.value = true;
}
function refreshHudTelemetry() {
  void refreshByokConfig();
  void refreshLocalConversations();
  void refreshNativeAgent();
  syncHudAnchorRect();
}
onMounted(() => { window.addEventListener('resize', syncHudAnchorRect); });
onBeforeUnmount(() => {
  window.removeEventListener('resize', syncHudAnchorRect);
  if (copiedTimer) { clearTimeout(copiedTimer); copiedTimer = null; }
});
const activeModelLabelForHud = computed(() => {
  if (service.value === 'native') {
    if (nativeActiveAgentId.value === 'pi') return nativeCurrent.value?.model || nativeActiveModel.value || 'Pi 默认模型';
    return [nativeActiveAgentLabel.value, nativeActiveModel.value].filter(Boolean).join(' · ');
  }
  return byokCurrent.value?.model || byokModel.value || 'DeepSeek';
});
const activeMaxContextForHud = computed(() => {
  if (service.value === 'native' && nativeActiveAgentId.value === 'pi') {
    const target = (nativeCurrent.value?.model || nativeActiveModel.value || '').toLowerCase();
    const matched = nativePiModels.value.find(m => m.id.toLowerCase() === target || m.model.toLowerCase() === target);
    const parsed = parseContextWindowSize(matched?.context);
    if (parsed > 0) return parsed;
  }
  const activeId = service.value === 'deepseek' ? (byokCurrent.value?.model || byokModel.value) : '';
  if (activeId) {
    const cap = inferModelCapabilities(activeId);
    if (cap.contextWindow > 0) return cap.contextWindow;
  }
  return 0;
});
const showContextEstimate = computed(() => Boolean(activeMaxContextForHud.value && sessionTelemetry.value.turns.at(-1)?.ctxUsed && !inputInspection.value.local));
const sessionTelemetry = computed(() => {
  const turns: HudTurnInput[] = [];
  if (service.value === 'native' && nativeCurrent.value) {
    let lastUser = '';
    let turnNum = 0;
    for (const msg of nativeCurrent.value.messages) {
      if (msg.role === 'user') lastUser = msg.content;
      else if (msg.role === 'assistant') {
        turnNum++;
        turns.push({
          turn: turnNum,
          model: msg.modelLabel || activeModelLabelForHud.value,
          userPreview: lastUser,
          durationMs: msg.durationMs,
          toolCalls: msg.toolSteps?.length || 0,
          toolNames: (msg.toolSteps || []).map(s => s.name),
          usage: msg.usage || null,
        });
      }
    }
  } else if (service.value === 'deepseek' && byokCurrent.value) {
    let lastUser = '';
    let turnNum = 0;
    for (const msg of byokCurrent.value.messages) {
      if (msg.role === 'user') lastUser = msg.content;
      else if (msg.role === 'assistant' && !msg.incomplete) {
        turnNum++;
        turns.push({
          turn: turnNum,
          model: byokCurrent.value.model,
          userPreview: lastUser,
          durationMs: msg.durationMs,
          toolCalls: msg.toolSteps?.length || 0,
          toolNames: (msg.toolSteps || []).map(s => s.name),
          usage: msg.usage || null,
        });
      }
    }
  }
  return buildSessionTelemetry({
    modelName: activeModelLabelForHud.value,
    maxContext: activeMaxContextForHud.value,
    draftChars: inputInspection.value.chars,
    turns,
  });
});
function fillCompactCommand() {
  draft.value.text = '/compact';
  hudOpen.value = false;
  void nextTick(() => composerInput.value?.focus());
}
function createAutomationWithPrompt() {
  newConversation();
  draft.value.text = '';
  void nextTick(() => {
    resizeComposer();
    composerInput.value?.focus();
  });
}
function onConnectionChanged() {
  void nativeAgent.refreshStatus();
}
function toggleArticle(article: AiHotFeedArticle) {
  if (anySending.value) return;
  const list = draft.value.articles;
  const index = list.findIndex(item => item.url === article.url && item.title === article.title);
  if (index >= 0) list.splice(index, 1); else list.push(article);
}
function selectArticle(article: AiHotFeedArticle) {
  if (anySending.value) return;
  toggleArticle(article);
}
function toggleResource(resource: ResourceAttachment) {
  if (anySending.value) return;
  const list = draft.value.resources;
  const index = list.findIndex(item => item.kind === resource.kind && item.id.toLowerCase() === resource.id.toLowerCase());
  if (index >= 0) list.splice(index, 1);
  else if (list.length >= RESOURCE_LIMIT) notice.value = `每条消息最多添加 ${RESOURCE_LIMIT} 个资源。`;
  else { list.push(resource); notice.value = ''; }
}
function updateResource(resource: ResourceAttachment) {
  const list = draft.value.resources;
  const index = list.findIndex(item => item.kind === resource.kind && item.id.toLowerCase() === resource.id.toLowerCase());
  if (index >= 0) list[index] = resource;
}
const nativeQueue = useNativeQueue(nativeAgent,
  () => workspaceVisible.value && workspaceSection.value === 'chat' && service.value === 'native' && !settingsOpen.value,
  () => buildAcpMcpServersPayload(mcpServers.value, mountedMcpIds.value),
  () => mountedMcpIds.value);
const queueMode = computed(() => service.value === 'native' && (nativeQueue.ready.value || nativeQueue.hasItems.value));
const projectMenu = ref<InstanceType<typeof NativeComposerMenu>>();
const providerPicker = ref<InstanceType<typeof ProviderPicker>>();
const inputInspection = computed(() => inspectInput({
  draft: draft.value, selected: selectedRetrievalItems.value, retrievalOpen: retrievalPanelOpen.value,
  native: service.value === 'native', queue: queueMode.value, project: projectMenu.value?.inspect(),
}));
const contextPlan = computed<ContextPlan>(() => {
  const native = service.value === 'native';
  const input = inputInspection.value;
  const acp = native && nativeAgent.isAcp.value;
  const history = native ? [] : byokCurrent.value?.messages.filter(m => !m.incomplete) || [];
  const contextLimit = activeMaxContextForHud.value;
  return {
    input, target: native ? nativeActiveAgentLabel.value : byokCurrent.value?.providerLabel || byokLabel.value,
    model: native ? nativeActiveModel.value || '由 Agent 决定' : activeModelLabelForHud.value,
    cwd: native ? nativeAgent.activeCwd.value : '',
    session: native ? nativeAgent.sessionHint.value : `附带 ${history.length} 条已完成消息`,
    tools: native ? nativeAgent.toolMode.value + (acp ? ' · 仅限 ACP 主动请求' : ' · 由 CLI 执行') : '按 MCP 工具授权',
    mcp: inspectMcp(mcpServers.value, mountedMcpIds.value, input.local ? 'local' : acp ? 'acp' : native ? 'cli' : 'api'),
    queued: native ? nativeQueue.current.value?.items.length || 0 : 0,
    tracking: native && nativeAgent.tracking.value,
    guidanceSupported: native && Boolean(nativeHostInfo.value?.projectGuidance),
    connected: native ? nativeConnected.value : byokConfigured.value,
    windowSource: contextLimit ? formatCompactK(contextLimit) + (native ? ' · Pi 模型列表' : ' · 按模型推断') : '未知，用量页按 200K 参考',
  };
});
const handoff = useNativeHandoff(nativeAgent, drafts, draft,
  () => workspaceVisible.value && workspaceSection.value === 'chat' && service.value === 'native' && !settingsOpen.value &&
    !anySending.value && !queueMode.value && !draft.value.articles.length && !draft.value.resources.length && !retrievalPanelOpen.value && !retrievalSearching.value,
  () => projectMenu.value, notice, () => { mountedMcpIds.value = []; }, () => { void nextTick(() => composerInput.value?.focus()); });
const contextBlocked = computed(() => {
  if (service.value !== 'native') return '放入草稿前请先选择本机会话，也可以直接分享给终端。';
  if (anySending.value || queueMode.value) return '当前会话有任务或队列，请先处理或切换会话。';
  const value=draft.value;
  return value.text || value.articles.length || value.resources.length || retrievalPanelOpen.value || retrievalSearching.value
    ? '当前输入框有草稿或附件，请先处理，或切换到空白会话。' : '';
});
function insertContext(text:string) {
  if (!workspaceVisible.value || workspaceSection.value!=='context' || contextBlocked.value || !text) return;
  Object.assign(draft.value,{text,recipient:nativeActiveAgentId.value,recipientDir:pathKey(nativeAgent.activeCwd.value)});
  workspaceSection.value='chat';
  notice.value='所选内容已放入当前草稿，尚未发送。';
  void nextTick(()=>composerInput.value?.focus());
}
function composerCommand(cmd: string) {
  const current = draft.value;
  if (cmd === '/model') { void nextTick(() => providerPicker.value?.show(composerInput.value)); return; }
  if (cmd === '/clear') {
    current.text = '';
    current.articles = [];
    current.resources = [];
    clearStagedRetrieval();
    projectMenu.value?.clear();
    notice.value = '';
  } else if (cmd === '/new') newConversation();
  else if (cmd === '/handoff') { handoff.show(); return; }
  else if (cmd === '/compact') { handoff.show(true); return; }
  void nextTick(() => composerInput.value?.focus());
}
function editForResend(text: string) {
  if (projectMenu.value?.hasRefs() || draft.value.text || draft.value.articles.length || draft.value.resources.length || retrievalPanelOpen.value) {
    notice.value = '请先处理当前草稿和资料，再编辑历史消息。';
    return;
  }
  notice.value = '';
  draft.value.text = text;
  void nextTick(() => composerInput.value?.focus());
}
function onComposerKeydown(event: KeyboardEvent) {
  if (projectMenu.value?.keydown(event) || !shouldSendComposer(event)) return;
  event.preventDefault();
  void send();
}
async function send() {
  if (handoff.open.value || projectMenu.value?.intercept()) return;
  if (service.value === 'native' && handoff.wrongTarget.value) {
    notice.value = '目标已改变。请切回原 Agent 和目录，或清空草稿。'; return;
  }
  if (queueMode.value && draft.value.text.trim()) {
    const pending = draft.value, queuedText = pending.text;
    const issue = projectMenu.value?.hasRefs() || pending.articles.length || pending.resources.length || retrievalPanelOpen.value || retrievalSearching.value
      ? '队列仅接受纯文本，请先移除附件或完成资料发送。'
      : await nativeQueue.enqueue(queuedText);
    if (issue) { notice.value = issue; return; }
    if (pending.text === queuedText) pending.text = '';
    notice.value = '';
    return;
  }
  if (anySending.value || !draft.value.text.trim()) return;
  if (service.value === 'deepseek' && nativeAgent.hasRunning.value) {
    notice.value = '本页并行仅支持本机 Agent，请等待本机任务结束后再发送 API 消息。';
    return;
  }
  const currentDraft = draft.value, text = currentDraft.text.trim();
  if (service.value === 'native' && /^\/compact(?:\s|$)/i.test(text)) {
    if (text.toLowerCase() !== '/compact') { notice.value='摘要续接请单独输入 /compact。'; return; }
    handoff.show(true);
    if (handoff.open.value) currentDraft.text='';
    return;
  }

  if (/^@资料(?:\s+|$)/.test(text) && !retrievalPanelOpen.value) {
    await searchStagedResources(text.replace(/^@资料\s*/, ''));
    return;
  }

  resetRetrievalNotice();
  // Bind immutable target + draft + auth snapshot before any async resource resolution.
  const sendSnapshot = {
    service: service.value,
    draftKey: draftKey.value,
    conversationId: service.value === 'native' ? (nativeCurrentId.value || 'new') : (byokCurrentId.value || 'new'),
    providerId: service.value === 'native'
      ? `native:${nativeActiveAgentId.value}`
      : (byokCurrent.value?.providerId || byokProviderId.value || 'byok'),
    modelId: service.value === 'native'
      ? (nativeCurrent.value?.model || nativeActiveModel.value || '')
      : (byokCurrent.value?.model || byokModel.value || ''),
    authRevision: retrievedAuthRevision.value || getCurrentAiAuthRevision(),
    selectedKeys: [...selectedCandidateKeys.value],
    draftVersion: draftMutationVersion.value,
    text,
  };
  const snapshotMatches = () => (
    service.value === sendSnapshot.service &&
    draftKey.value === sendSnapshot.draftKey &&
    (service.value === 'native' ? (nativeCurrentId.value || 'new') : (byokCurrentId.value || 'new')) === sendSnapshot.conversationId &&
    (service.value === 'native'
      ? `native:${nativeActiveAgentId.value}`
      : (byokCurrent.value?.providerId || byokProviderId.value || 'byok')) === sendSnapshot.providerId &&
    (service.value === 'native'
      ? (nativeCurrent.value?.model || nativeActiveModel.value || '')
      : (byokCurrent.value?.model || byokModel.value || '')) === sendSnapshot.modelId &&
    selectedCandidateKeys.value.join('|') === sendSnapshot.selectedKeys.join('|') &&
    draftMutationVersion.value === sendSnapshot.draftVersion &&
    draft.value.text.trim() === sendSnapshot.text
  );

  let destination: DataDestination = 'unknown';
  if (sendSnapshot.service === 'deepseek') {
    try {
      const endpoint = await resolveProviderEndpoint(byokCurrent.value?.providerId || byokProviderId.value);
      destination = resolveProviderDataDestination({ baseUrl: endpoint.baseUrl, isNative: false });
    } catch {
      destination = 'unknown';
    }
  } else {
    destination = resolveProviderDataDestination({ isNative: true });
  }
  const isRemoteProvider = destination !== 'local-device';

  let resourceContextBlock = '';
  const selectedSnapshotItems = [...selectedRetrievalItems.value];
  if (selectedSnapshotItems.length > 0) {
    const staged: StagedAiResourceContext = {
      authRevision: sendSnapshot.authRevision,
      query: text,
      items: selectedSnapshotItems,
      estimatedTokens: estimatedRetrievalTokens.value,
    };
    const gate = await validatePreSendRetrievalContext(staged, {
      destination,
      isRemoteProvider,
      isModuleEnabled: (owner) => pluginMarketController.isInstalled(owner),
    });
    if (!snapshotMatches()) {
      clearStagedRetrieval();
      notice.value = '发送目标、草稿或资料选择已变更，已取消本次附带资料发送。';
      return;
    }
    if (!gate.allowed) {
      clearStagedRetrieval();
      notice.value = gate.reason || '资料授权校验未通过，已取消发送资料上下文。';
      return;
    }
    const resolvedExcerpts = await resolveAuthorizedResourcesByIds(
      selectedSnapshotItems.map((item) => ({
        module: item.module,
        id: item.id,
        expectedUpdatedAt: item.updatedAt,
        expectedContentHash: item.contentHash,
      })),
      {
        expectedAuthRevision: staged.authRevision,
        destination,
        isRemoteProvider,
        projection: 'excerpt',
        isModuleEnabled: (owner) => pluginMarketController.isInstalled(owner),
      }
    );
    if (!snapshotMatches()) {
      clearStagedRetrieval();
      notice.value = '检索期间发送目标、模型或草稿已变更，已取消发送。';
      return;
    }
    if (!resolvedExcerpts.authorized) {
      clearStagedRetrieval();
      notice.value = resolvedExcerpts.blockedReason || '资料授权已撤销，已取消发送。';
      return;
    }
    const blockingIssues = resolvedExcerpts.issues.filter(
      (issue) =>
        issue.reason === 'missing' ||
        issue.reason === 'stale' ||
        issue.reason === 'unauthorized' ||
        issue.reason === 'disabled' ||
        issue.reason === 'unverified'
    );
    if (blockingIssues.length > 0) {
      notice.value = `以下所选资料不可发送：${blockingIssues.map((i) => i.detail).join('；')}。请刷新选择或取消勾选后重试。`;
      return;
    }
    if (resolvedExcerpts.requiresConfirmation) {
      const sig = resolvedExcerpts.results.map((r) => `${r.module}:${r.id}:${r.updatedAt}:${r.contentHash || ''}`).join('|');
      if (confirmedModifiedSignature.value !== sig) {
        confirmedModifiedSignature.value = sig;
        // Refresh staged candidate versions so user sees exact final budget and can confirm cleanly.
        retrievedCandidates.value = [...resolvedExcerpts.results];
        retrievalNotice.value = `部分资料内容已更新（最终预计约 ${resolvedExcerpts.estimatedTokens} tokens），请核对后再次点击发送确认。`;
        return;
      }
    }
    const postCheck = await validatePreSendRetrievalContext(
      {
        authRevision: resolvedExcerpts.authRevision,
        query: text,
        items: resolvedExcerpts.results,
        estimatedTokens: resolvedExcerpts.estimatedTokens,
      },
      {
        destination,
        isRemoteProvider,
        isModuleEnabled: (owner) => pluginMarketController.isInstalled(owner),
      }
    );
    if (!snapshotMatches()) {
      clearStagedRetrieval();
      notice.value = '最终发送前上下文状态已变更，已取消发送。';
      return;
    }
    if (!postCheck.allowed) {
      clearStagedRetrieval();
      notice.value = postCheck.reason || '发送前授权复核失败，已取消发送。';
      return;
    }
    if (resolvedExcerpts.truncated) {
      retrievalNotice.value = `已按上限截断超额正文（最终附带约 ${resolvedExcerpts.estimatedTokens} tokens）。`;
    }
    const chosenBlocks = resolvedExcerpts.results
      .map((item) => item.untrustedExcerpt)
      .filter((block): block is string => Boolean(block));
    if (chosenBlocks.length > 0) {
      resourceContextBlock = `${chosenBlocks.join('\n\n')}\n\n`;
    }
  }

  const local = projectMenu.value;
  let projectBlock = '';
  if (local?.hasRefs()) {
    if (text.startsWith('!') || /^\/sh(?:\s|$)/.test(text) || selectedSnapshotItems.length) {
      notice.value = '项目引用不能与直接命令或跨模块检索合并发送，请分开发送。';
      return;
    }
    try { projectBlock = await local.resolve(); }
    catch (err) { notice.value = (err as Error).message; return; }
    if (!snapshotMatches() || local !== projectMenu.value || anySending.value || !workspaceVisible.value) {
      notice.value = '草稿或目标已变更，已取消项目引用发送。';
      return;
    }
  }
  const combinedText = `${resourceContextBlock}${text}`;
  const content = messageWithResources(messageWithArticles(combinedText, currentDraft.articles), currentDraft.resources);
  const clearAllDrafts = () => {
    delete currentDraft.recipient;
    delete currentDraft.recipientDir;
    currentDraft.text = '';
    currentDraft.articles = [];
    currentDraft.resources = [];
    clearStagedRetrieval();
  };

  if (sendSnapshot.service === 'native') {
    const acpMcp = buildAcpMcpServersPayload(mcpServers.value, mountedMcpIds.value);
    const outgoing = projectBlock ? `${content}\n\n${projectBlock}` : content;
    if (projectBlock && outgoing.length > 100000) { notice.value = '消息和引用过长，请减少引用。'; return; }
    await nativeQueue.send(text, outgoing, () => { notice.value = ''; local?.clear(); clearAllDrafts(); }, acpMcp,
      projectBlock ? content + '\n\n（已附项目引用，正文不保存）' : content);
    return;
  }
  await byok.send(text, content, clearAllDrafts, mountedMcpIds.value);
}
</script>
<template>
  <section v-show="workspaceVisible" id="multica" class="card wide agent-workspace" :class="{ 'card-fullscreen': workspaceVisible, 'workspace-hidden': !workspaceVisible }">
    <div class="workspace-body">
      <ConversationSidebar :section="workspaceSection" :service="service" :selected-id="service === 'native' ? nativeCurrentId : byokCurrentId" :conversations="localConversations" :native-conversations="nativeConversations" :active-cwd="nativeAgent.activeCwd.value" :disabled="navigationLocked" :running="nativeAgent.hasRunning.value" @new="newConversation" @navigate="navigateWorkspace" @select-conversation="openLocalConversation" @delete-conversation="byok.removeChat" @toggle-star-conversation="byok.toggleStar" @toggle-archive-conversation="byok.toggleArchive" @select-native-conversation="openNativeConversation" @delete-native-conversation="nativeAgent.removeChat" @toggle-star-native-conversation="nativeAgent.toggleStar" @toggle-archive-native-conversation="nativeAgent.toggleArchive" @clear-regular-conversations="clearRegularWorkspaceConversations" @open-settings="openSettings()">
        <NativeTaskList :tasks="nativeAgent.tasks.value" :selected="service === 'native' ? nativeCurrentId : ''" :disabled="navigationLocked" @select="openNativeConversation" @stop="nativeAgent.stop" @dismiss="nativeAgent.dismissTask" />
      </ConversationSidebar>
      <main class="workspace-main" :class="{'new-view':workspaceSection === 'chat' && !currentConversation, 'embedded-view':workspaceSection !== 'chat', 'browsing-resources':resourceBrowserOpen}">
        <nav v-if="workspaceSection === 'chat' && !handoff.open.value && railAnchors.length > 1" class="turn-rail" aria-label="对话轮次导航">
          <button v-for="anchor in railAnchors" :key="anchor.idx" type="button" class="rail-dot" :class="{ active: activeRailIndex === anchor.idx }" :title="anchor.label" :aria-label="`跳转到：${anchor.label}`" @click="scrollToTurn(anchor.idx)" />
        </nav>
        <template v-if="workspaceSection === 'chat'">
        <p v-if="notice" class="notice" role="status">{{ notice }}</p>
        <p v-if="service === 'deepseek' && byokError" class="alert" role="alert">{{ byokError }}</p>
        <CipherRippleCanvas v-if="workspaceVisible && !handoff.open.value && workspaceSection === 'chat' && !currentConversation && !resourceBrowserOpen" />
        <HomeUsageCard v-if="!handoff.open.value && workspaceSection === 'chat' && !currentConversation && !resourceBrowserOpen" :native-conversations="nativeConversations" :local-conversations="localConversations" />
        <div v-if="!handoff.open.value && workspaceSection === 'chat' && !currentConversation && !resourceBrowserOpen" class="welcome-topbar-actions">
          <span class="welcome-status-pill" :class="{ ready: service === 'native' ? nativeConnected : byokConfigured }">
            <i class="status-dot" aria-hidden="true" />
            <span>{{ service === 'native' ? (nativeConnected ? `本机终端 · ${nativeActiveAgentLabel}` : '本机终端未连接') : (byokConfigured ? `${byokLabel} · ${byokModel}` : '模型服务未配置') }}</span>
          </span>
          <button type="button" class="welcome-settings-pill" @click="openSettings('providers')">
            <AppIcon name="settings" :size="13" />
            <span>模型与 MCP 设置</span>
          </button>
        </div>
        <component :is="handoff.compact.value ? NativeContinuation : NativeHandoff" v-if="handoff.open.value" :agent="nativeAgent" :paths="handoff.paths.value" :issue="handoff.issue.value" @cancel="handoff.cancel" @prepare="handoff.prepare" />
        <template v-else-if="service === 'deepseek' && byokCurrent">
          <header class="conversation-header"><h2 class="conv-title">{{ byokCurrent.title }}</h2><span class="conv-meta">{{ byokCurrent.model }}</span></header>
          <div ref="conversationEl" class="conversation"><article v-for="(message,index) in byokCurrent.messages" :key="index" :data-turn-anchor="index" class="msg-row" :class="message.role === 'assistant' ? 'is-assistant' : 'is-user'"><template v-if="message.role === 'user'"><div class="msg-user-meta"><span v-if="message.createdAt">{{ relativeTimeLabel(message.createdAt) }}</span><button type="button" class="copy-btn" :title="copiedKey === `ds-${index}` ? '已复制' : '复制'" aria-label="复制" @click="copyMessage(message.content, `ds-${index}`)"><AppIcon v-if="copiedKey === `ds-${index}`" name="check" :size="14" class="copied-icon" /><AppIcon v-else name="copy" :size="14" /></button></div><div class="bubble human-bubble"><MessageMarkdown :content="message.content" /></div></template><template v-else><details v-if="message.reasoning" class="run-summary"><summary>已思考</summary><pre>{{ message.reasoning }}</pre></details><div class="assistant-body"><MessageMarkdown v-if="message.content" :content="message.content" /><span v-else class="muted">{{ byokSending && index === byokCurrent.messages.length - 1 ? (byokPendingApproval ? '等待确认执行 MCP 工具…' : '正在生成…') : '没有回复内容' }}</span></div><details v-if="message.toolSteps?.length" class="turn-steps-card"><summary><span class="steps-summary-left"><span class="steps-count">{{ message.toolSteps.length }} 步 MCP 工具调用</span><span v-if="message.toolSteps.some(step=>step.status==='error' || step.status==='denied')" class="step-warning">有失败或拒绝</span><span v-if="message.toolSummary" class="steps-summary-text">{{ message.toolSummary }}</span><span class="steps-chev">›</span></span></summary><div class="tool-step-list"><span v-for="(step, si) in message.toolSteps" :key="si" class="tool-step-pill" :class="step.status">{{ step.serverName ? `${step.serverName}/` : '' }}{{ step.name }}<template v-if="step.status==='error'"> · 失败</template><template v-if="step.status==='denied'"> · 已拒绝</template><template v-if="step.summary"> · {{ step.summary }}</template></span></div></details><small v-if="message.incomplete && !(byokSending && index >= byokCurrent.messages.length - 2)" class="incomplete">未完成 · 不会作为后续上下文</small><template v-if="message.content && !message.incomplete"><ReplyFooter :turn="turnIndexOf(byokCurrent.messages,index)" :model="byokCurrent.model" :duration="message.durationMs" :time="relativeTimeLabel(message.createdAt)" :copied="copiedKey === `ds-${index}`" @copy="copyMessage(message.content, `ds-${index}`)" /></template></template></article></div>
        </template>
        <template v-else-if="service === 'native' && nativeCurrent">
          <header class="conversation-header"><h2 class="conv-title">{{ nativeCurrent.title }}</h2><span class="conv-meta">{{ nativeActiveAgentLabel }}{{ nativeActiveModel ? ` (${nativeActiveModel})` : '' }} · {{ workspaceName(nativeCurrent.cwd || '默认目录') }}</span><button class="compact-open" type="button" :disabled="anySending || queueMode" @click="handoff.show(true)">摘要续接</button><button class="handoff-open" type="button" :disabled="anySending || queueMode" @click="handoff.show()">交接</button></header>
          <div ref="conversationEl" class="conversation"><article v-for="(message,index) in nativeCurrent.messages" :key="index" :data-turn-anchor="index" class="msg-row" :class="message.role === 'user' ? 'is-user' : 'is-assistant'"><template v-if="message.role === 'user'"><div class="msg-user-meta"><span v-if="message.createdAt">{{ relativeTimeLabel(message.createdAt) }}</span><button v-if="message.plainPrompt" type="button" class="edit-resend" title="放回输入框，作为新消息发送" @click="editForResend(message.content)">编辑重发</button><button type="button" class="copy-btn" :title="copiedKey === `na-${index}` ? '已复制' : '复制'" aria-label="复制" @click="copyMessage(message.content, `na-${index}`)"><AppIcon v-if="copiedKey === `na-${index}`" name="check" :size="14" class="copied-icon" /><AppIcon v-else name="copy" :size="14" /></button></div><div class="bubble human-bubble"><MessageMarkdown :content="message.content" /></div></template><template v-else><NativeRunTrace v-if="message.activity?.length" :rows="message.activity" /><details v-if="message.reasoning" class="run-summary"><summary>Agent 返回的思考内容</summary><pre>{{ message.reasoning }}</pre></details><div class="assistant-body"><MessageMarkdown :content="message.content" /></div><NativeTurnDiff v-if="nativeAgent.turnFor(nativeCurrent.id,index)" :turn="nativeAgent.turnFor(nativeCurrent.id,index)!" /><template v-else v-for="changes in [message.changedFiles || extractChangedFiles(message.toolSteps)]" :key="`chg-${index}`"><details v-if="changes.files.length || (!message.activity?.length && (message.toolSteps?.length || message.toolSummary))" class="turn-steps-card"><summary><span class="steps-summary-left"><template v-if="changes.files.length"><span class="steps-count">{{ changes.files.length }}个文件已更改</span><span v-if="changes.totalAdded" class="diff-add">+{{ changes.totalAdded }}</span><span v-if="changes.totalRemoved" class="diff-del">-{{ changes.totalRemoved }}</span></template><template v-else><span class="steps-count">{{ message.toolSteps?.length ? `${message.toolSteps.length} 步工具操作` : '工具执行' }}</span><span v-if="message.toolSummary" class="steps-summary-text">{{ message.toolSummary }}</span></template><span class="steps-chev">›</span></span><span v-if="changes.files.length" class="steps-action-pill">审阅</span></summary><div v-if="changes.files.length" class="changed-files-list"><div v-for="f in changes.files" :key="f.path" class="changed-file-row" :title="f.path"><span class="changed-file-name">{{ f.name }}</span><span class="changed-file-path">{{ f.path }}</span><span class="changed-file-diff"><span v-if="f.added" class="diff-add">+{{ f.added }}</span><span v-if="f.removed" class="diff-del">-{{ f.removed }}</span></span></div></div><div v-if="message.toolSteps?.length" class="tool-step-list"><span v-for="(step, si) in message.toolSteps" :key="si" class="tool-step-pill">{{ step.name }}</span></div></details></template><ReplyFooter :turn="turnIndexOf(nativeCurrent.messages,index)" :model="message.modelLabel || nativeActiveAgentLabel" :usage="message.usage" :duration="message.durationMs" :time="relativeTimeLabel(message.createdAt)" :copied="copiedKey === `na-${index}`" @copy="copyMessage(message.content, `na-${index}`)" /></template></article>
            <article v-if="nativeSending" class="msg-row is-assistant">
              <NativeRunTrace v-if="nativeActivity.length" :rows="nativeActivity" live />
              <div v-if="nativePreview" class="assistant-body native-preview">{{ nativePreview }}</div>
              <p class="muted"><LoadingIndicator :label="nativeRunLabel" /></p>
            </article>
          </div>
        </template>
        <div v-else class="welcome">
          <div class="welcome-hero">
            <h1>需要我为你做些什么？</h1>
            <p class="welcome-sub">
              把问题交给你的助手，开启一段新会话。
              <button type="button" class="welcome-guide-link" @click="openSettings('providers')">模型与 MCP 设置 ↗</button>
            </p>
          </div>
        </div>
        <div v-show="!handoff.open.value" ref="composerWrap" class="composer-wrap" :class="{centered:!currentConversation, 'drag-over-available':Boolean(dragged) || todoistDragOver}" @dragover="acceptDrag" @dragleave="leaveComposer" @drop="dropResource">
          <TokenHudPopover v-if="hudOpen" :key="hudAlign" :plan="contextPlan" :telemetry="sessionTelemetry" :can-compact="service === 'native' && nativeActiveAgentId === 'pi'" :service="service" :provider-label="byokCurrent?.providerLabel || byokLabel" :pi-models="nativeActiveAgentId === 'pi' ? nativePiModels : []" :deepseek-models="deepseekModels" :anchor-rect="hudAnchorRect" :align="hudAlign" @close="hudOpen = false" @compact="fillCompactCommand" @refresh="refreshHudTelemetry" />
          <p v-if="service === 'native' && !nativeError && nativeAgent.blockReason.value" class="notice" role="status">{{ nativeAgent.blockReason.value }}</p>
          <p v-if="service === 'native' && nativeError" class="alert" role="alert">{{ nativeError }}</p>
          <NativePermissionBar v-if="service === 'native' && nativePermission" :key="`${nativeCurrentId}:${nativePermission.ticket}`" :request="nativePermission" :agent="nativeActiveAgentLabel" @decide="nativeAgent.answerPermission" />
          <div v-if="byokPendingApproval" class="mcp-approval-bar" role="region" aria-label="MCP 工具执行确认">
            <div class="mcp-approval-info">
              <strong>请求执行 MCP 工具：{{ byokPendingApproval.serverName }} / <code>{{ byokPendingApproval.toolName }}</code></strong>
              <code v-if="byokPendingApproval.argumentsJson && byokPendingApproval.argumentsJson !== '{}'" class="mcp-approval-args">{{ byokPendingApproval.argumentsJson }}</code>
            </div>
            <div class="mcp-approval-actions">
              <button type="button" class="mcp-btn-allow" @click="byok.resolvePendingApproval('allow-once')">允许本次</button>
              <button type="button" class="mcp-btn-always" @click="byok.resolvePendingApproval('allow-always')">始终允许</button>
              <button type="button" class="mcp-btn-deny" @click="byok.resolvePendingApproval('deny')">拒绝</button>
            </div>
          </div>
          <div v-if="retrievalNotice" class="retrieval-notice" role="status">{{ retrievalNotice }}</div>
          <div v-if="retrievalPanelOpen && retrievedCandidates.length" class="retrieval-confirm-card" role="region" aria-label="确认附加本地资料">
            <div class="retrieval-confirm-head">
              <strong>找到 {{ retrievedCandidates.length }} 份授权资料（勾选后才随本条消息发送）</strong>
              <button type="button" class="attachment-remove" title="收起资料确认" @click="clearStagedRetrieval">×</button>
            </div>
            <div class="retrieval-candidate-list">
              <label v-for="item in retrievedCandidates" :key="candidateKey(item)" class="retrieval-candidate-item">
                <input type="checkbox" :checked="selectedCandidateKeys.includes(candidateKey(item))" @change="toggleCandidate(item)" />
                <span>[{{ item.module }}] {{ item.title || '未命名' }}</span>
              </label>
            </div>
            <small class="retrieval-meta">将发送至：{{ service === 'native' ? nativeActiveAgentLabel : (byokCurrent?.providerLabel || byokLabel) }} · 预计约 {{ estimatedRetrievalTokens }} tokens</small>
          </div>
          <div v-if="draft.resources.length" class="resource-attachments"><ResourceAttachmentCard v-for="resource in draft.resources" :key="`${draftKey}:${resource.kind}:${resource.id}`" :resource="resource" :disabled="anySending" @update="updateResource" @remove="toggleResource(resource)" /></div>
          <div v-if="draft.articles.length" class="attachments"><span v-for="article in draft.articles" :key="article.url + article.title" class="attachment"><span class="attachment-title" :title="article.title">✦ {{ article.title }}</span><button type="button" class="attachment-remove" :disabled="anySending" :aria-label="`移除 ${article.title}`" title="移除文章" @click="toggleArticle(article)">×</button></span></div>
          <NativeComposerMenu v-if="service === 'native'" ref="projectMenu" :key="JSON.stringify([draftKey,nativeAgent.activeCwd.value,nativeActiveAgentId,nativeActiveModel])" :text="draft.text" :cwd="nativeAgent.activeCwd.value" :target="nativeActiveAgentLabel" :supported="Boolean(nativeHostInfo?.projectReferences)" :disabled="anySending || queueMode" :visible="workspaceVisible && workspaceSection === 'chat' && !settingsOpen" @text="draft.text = $event" @command="composerCommand" @focus="composerInput?.focus()" />
          <NativeQueueBar v-if="service === 'native'" :queue="nativeQueue" :busy="anySending || Boolean(nativeAgent.blockReason.value)" :connected="nativeConnected" />
          <div class="composer"><ClawdMascot :is-running="anySending" :is-thinking="isPetThinking" :has-error="activePetError" :hidden="!workspaceVisible || Boolean(activePanel) || !!byokPendingApproval || (service === 'native' && (!!nativePermission || nativeQueue.hasItems.value))" /><div class="composer-input-row"><textarea ref="composerInput" v-model="draft.text" :disabled="anySending && !queueMode" rows="1" :placeholder="queueMode ? '输入下一条消息，Enter 加入队列…' : service === 'native' ? `${nativeActiveAgentLabel} · / 命令 · @ 项目文件 · ! 终端…` : '描述任务或提出问题…'" @input="resizeComposer" @keydown="onComposerKeydown" /><button v-if="queueMode" type="button" class="turbo-btn queue-add" :disabled="!draft.text.trim()" aria-label="加入队列" @click="send">排队</button><button v-if="nativeCanStop" type="button" class="send-button stop-button" :disabled="nativeStopping" :title="nativeStopping ? '正在停止' : '停止本机 Agent'" aria-label="停止本机 Agent" @click="nativeAgent.stop()">■</button><button v-else-if="byokSending" type="button" class="send-button stop-button" aria-label="停止生成" @click="byok.stop">■</button><button v-else-if="!queueMode" type="button" class="send-button" :class="{ ready: Boolean(draft.text.trim()) }" :disabled="nativeSending || !draft.text.trim() || (service === 'native' ? !nativeConnected : !byokConfigured)" aria-label="发送消息" @click="send">{{ nativeSending ? '…' : '↵' }}</button></div><div class="composer-toolbar"><div class="composer-left"><button v-if="service === 'native'" type="button" class="turbo-btn" :class="{ active: nativeToolsEnabled }" :disabled="anySending || nativeActiveAgentId === 'opencode'" :title="nativeAgent.isAcp.value ? '仅处理 ACP 主动发出的权限请求，不代表所有工具都会询问' : '工具行为由当前 CLI 决定，不支持浏览器逐次审批'" @click="nativeAgent.toggleToolsEnabled()"><AppIcon name="shield-check" :size="14" /><span>{{ nativeAgent.toolMode.value }}</span></button><ComposerTools ref="composerTools" :panel-open="Boolean(activePanel)" :selected="activePanel" :open-up="currentConversation" :busy="anySending" :searching="retrievalSearching" @select="activePanel=$event" @retrieve="searchStagedResources()" @mount="mountPicker?.show($event)" /><McpMountPopover ref="mountPicker" @focus-tools="composerTools?.focus()" :servers="mcpServers" :mounted-ids="mountedMcpIds" :open-up="currentConversation" :disabled="anySending" @toggle-mount="toggleMountedMcp" @open-mcp-settings="openSettings('mcp')" /><NativeWorkspacePicker v-if="service === 'native'" :cwd="nativeAgent.activeCwd.value" :default-cwd="nativeAgent.defaultCwd.value" :picker="Boolean(nativeHostInfo?.directoryPicker)" :disabled="navigationLocked || !nativeConnected" :visible="workspaceVisible && workspaceSection === 'chat'" @select="nativeAgent.switchWorkspace" /><button v-if="sessionTelemetry.turnCount" type="button" class="hud-stats-trigger" data-hud-trigger="1" :aria-expanded="hudOpen && hudAlign==='left'" title="查看轮次、工具、速度、缓存和 Token 用量" @click="toggleHud($event, 'left')">{{ sessionTelemetry.turnCount }} 轮 · {{ sessionTelemetry.totalToolCalls }} 步</button></div><div class="composer-right"><ProviderPicker ref="providerPicker" :service="service" :selected-id="service === 'native' ? (nativeActiveModel || 'native') : byokCurrent?.model || byokModel" :selected-provider-id="byokCurrent?.providerId || byokProviderId" :effort="byokCurrent?.reasoningEffort || byokEffort" :pi-thinking="nativeActiveThinking" :models="deepseekModels" :model-pool="byokModelPool" :byok-label="byokCurrent?.providerLabel || byokLabel" :byok-configured="byokConfigured" :pi-models="nativePiModels" :native-agents="nativeDiscoveredAgents" :acp-profiles="nativeAcpProfiles" :native-agent-id="nativeActiveAgentId" :native-agent-label="nativeActiveAgentLabel" :native-model-mode="nativeAgent.modelMode.value" :session-models="nativeCurrent?.sessionModels" :native-connected="nativeConnected" :pi-available="Boolean(nativeHostInfo?.piAvailable)" :disabled="anySending" @choose-model="service === 'deepseek' ? byok.chooseModel($event) : chooseDeepseek($event)" @choose-provider-model="chooseProviderModel" @choose-native="chooseNative" @choose-effort="byok.chooseEffort" @choose-pi-thinking="nativeAgent.chooseThinking" @open-settings="openSettings('providers')" @open-native-settings="openSettings('native')" /><button type="button" class="hud-ring-btn" data-hud-trigger="1" :aria-expanded="hudOpen && hudAlign==='right'" title="上下文检查器 · 本次发送与用量估算" aria-label="上下文检查器" @click="toggleHud($event, 'right')"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="var(--border,#dce3ec)" stroke-width="2.1"/><circle v-if="showContextEstimate" cx="8" cy="8" r="5.6" fill="none" :stroke="sessionTelemetry.ringColor" stroke-width="2.1" :stroke-dasharray="`${((sessionTelemetry.remainingPct / 100) * 35.19).toFixed(2)} 35.19`" stroke-linecap="round"/></svg><span v-if="showContextEstimate">≈{{ Math.round(sessionTelemetry.remainingPct) }}%</span></button></div></div></div>
          <p class="composer-hint"><template v-if="service === 'deepseek' && !byokConfigured">请先<button class="inline-setting" type="button" @click="openSettings('deepseek')">配置模型服务（或本机 Ollama）</button>。</template><template v-else-if="service === 'native' && !nativeConnected">请先<button class="inline-setting" type="button" @click="openSettings('native')">一键开启本机终端</button>（或切换右上角模型服务使用云端/Ollama）。</template><template v-else-if="service === 'native'"><NativeGitPanel v-if="nativeHostInfo?.gitWorkspace && nativeAgent.activeCwd.value && workspaceVisible && workspaceSection === 'chat'" :key="nativeAgent.activeCwd.value" :cwd="nativeAgent.activeCwd.value" :sending="nativeSending" :supports-tracking="Boolean(nativeHostInfo?.gitTurn)" :tracking="nativeAgent.tracking.value" @toggle-tracking="nativeAgent.toggleTracking" />本机 {{ nativeActiveAgentLabel }} · {{ nativeAgent.sessionHint.value }}</template><template v-else-if="draft.articles.length || draft.resources.length">所选资源将随消息发送，请检查敏感内容。</template><span>{{ queueMode ? 'Enter 排队' : 'Enter 发送' }} · Shift + Enter 换行</span></p>
        </div>
        <AiHotPanel v-if="activePanel === 'aihot'" class="tool-resource-enter" :selected="draft.articles" :disabled="anySending" @close="activePanel=null" @select="selectArticle" @drag-start="dragged={kind:'article',value:$event}" @drag-end="dragged=null" />
        <ResourcePanel v-else-if="activePanel === 'bilibili' || activePanel === 'github'" class="tool-resource-enter" :key="activePanel" :kind="activePanel" :selected-resources="draft.resources" :disabled="anySending" @select="toggleResource" @close="activePanel=null" @drag-start="dragged={kind:'resource',value:$event}" @drag-end="dragged=null" />
        </template>
        <Transition name="tool-panel"><TodoistPanel v-if="todoistPanelOpened" v-show="workspaceSection === 'chat' && activePanel === 'todoist'" :active="workspaceVisible && workspaceSection === 'chat' && activePanel === 'todoist'" @close="activePanel=null" /></Transition>
        <ContextCenter v-if="contextOpened" v-show="workspaceSection==='context'" :active="workspaceVisible && workspaceSection==='context' && !settingsOpen" :native="service==='native'" :cwd="nativeAgent.activeCwd.value" :can-search-files="service==='native' && nativeConnected && !!nativeHostInfo?.projectReferences" :target="service==='native' ? nativeActiveAgentLabel : '当前'" :target-key="JSON.stringify([draftKey,nativeActiveAgentId,nativeActiveModel])" :blocked="contextBlocked" @insert="insertContext" />
        <NativeTaskCenter v-if="workspaceSection === 'tasks'" :agent="nativeAgent" :disabled="navigationLocked" @open="openNativeConversation" />
        <EmployeesPanel v-if="agentsOpened" v-show="workspaceSection === 'agents'" :active="workspaceVisible && workspaceSection === 'agents'" @open-library="openStandaloneLibrary" />
        <AiSchedulePanel v-if="scheduleOpened" v-show="workspaceSection === 'schedule'" embedded :active="workspaceVisible && workspaceSection === 'schedule'" :model="byokCurrent?.model || byokModel" :native-connected="nativeConnected" :native-agent-label="nativeActiveAgentLabel" @create-with-prompt="createAutomationWithPrompt" @open-settings="openSettings" />
      </main>
    </div>
    <AiSettings v-if="settingsOpen" :initial-tab="settingsTab" :native-connected="nativeConnected" @close="!settingsBusy && (settingsOpen=false)" @connection-changed="onConnectionChanged" @config-changed="refreshByokConfig" @mcp-changed="refreshMcpServers" @busy-changed="settingsBusy=$event" />
  </section>
</template>
<style scoped>
.native-preview { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.65; }
.reasoning { margin:6px 0; color:var(--muted); font-size:11px; }.reasoning summary { cursor:pointer; }.reasoning pre { white-space:pre-wrap; overflow-wrap:anywhere; max-height:240px; overflow:auto; font:inherit; line-height:1.6; }.incomplete { display:block; margin-top:4px; color:#b77912; font-size:11px; }.stop-button { font-size:12px!important; }.inline-setting { border:0; background:transparent; color:var(--brand-accent); padding:0 3px; cursor:pointer; font:inherit; font-weight:500; }
/* Override the shared fullscreen inset while preserving space for the Dock. */
#multica.card.card-fullscreen { padding:0 0 74px !important; }
.agent-workspace.workspace-hidden { display:none !important; }
.agent-workspace { display:flex!important; flex-direction:column!important; padding:0!important; background:var(--panel)!important; color:var(--text); font:13.5px/1.55 Inter,-apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Segoe UI",sans-serif; -webkit-font-smoothing:antialiased; overflow:hidden!important; }.agent-workspace * { box-sizing:border-box; }.agent-workspace button,.agent-workspace textarea,.agent-workspace select { font:inherit; }.agent-workspace button { cursor:pointer; }.agent-workspace button:disabled { opacity:.5; cursor:not-allowed; }.subtle { color:var(--text); background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:7px 11px; text-decoration:none; font-size:12px; }.workspace-body { flex:1; min-height:0; display:flex; position:relative; background:transparent; padding:0; gap:0; }
.workspace-main { position:relative; flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; overflow:auto; padding:0 clamp(20px,4vw,48px) 12px; border:0; border-radius:0; background:color-mix(in srgb,var(--panel) 58%,var(--surface)); }
.turn-rail { position:absolute; left:12px; top:50%; transform:translateY(-50%); z-index:5; display:flex; flex-direction:column; gap:8px; padding:4px 2px; }
.rail-dot { width:6px; height:6px; padding:0; border:0; border-radius:50%; background:var(--muted); opacity:.45; transition:background-color .15s,opacity .15s; }
.rail-dot:hover { background:var(--muted); opacity:.78; }
.rail-dot.active { background:var(--muted); opacity:1; }.workspace-main.new-view { background:color-mix(in srgb,var(--panel) 58%,var(--surface)); padding-top:24px; }.conversation-header { display:flex; justify-content:space-between; align-items:center; gap:14px; width:100%; max-width:800px; min-height:44px; margin:0 auto; padding:10px 4px; border-bottom:1px solid var(--border); flex:none; }.conv-title { margin:0; font-size:13.5px; font-weight:500; color:var(--muted); min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.conv-meta { flex:none; font-size:11px; color:var(--muted); white-space:nowrap; }.conversation { flex:1; min-height:0; overflow:auto; width:100%; max-width:800px; margin:0 auto; padding:18px 4px 52px; display:flex; flex-direction:column; gap:20px; }
.msg-row { display:flex; flex-direction:column; min-width:0; }
.msg-row.is-user { align-items:flex-end; align-self:flex-end; max-width:min(540px,84%); }
.msg-row.is-assistant { align-items:flex-start; width:100%; }
.msg-user-meta { display:flex; align-items:center; gap:6px; margin-bottom:4px; font-size:11px; color:var(--muted); opacity:.78; transition:opacity .14s; }
.msg-row.is-user:hover .msg-user-meta { opacity:1; }
.human-bubble { padding:9px 14px; border-radius:12px; background:color-mix(in srgb,var(--panel) 74%,var(--surface)); border:1px solid var(--border); color:var(--text); overflow-wrap:anywhere; }
.run-summary { margin-bottom:8px; font-size:12px; color:var(--muted); width:100%; }
.run-summary summary { cursor:pointer; user-select:none; list-style:none; display:inline-flex; align-items:center; gap:5px; padding:2px 0; }
.run-summary summary::-webkit-details-marker { display:none; }
.run-summary summary::after { content:'›'; font-size:13px; transition:transform .15s; opacity:.75; }
.run-summary[open] summary::after { transform:rotate(90deg); }
.run-summary pre { margin:6px 0 0; padding:10px 12px; border-radius:9px; border:1px solid var(--border); background:var(--surface); white-space:pre-wrap; overflow-wrap:anywhere; max-height:220px; overflow:auto; font:11.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--text); }
.tool-step-list { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
.tool-step-pill { padding:2px 8px; border-radius:6px; border:1px solid var(--border); background:var(--surface); font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--text); }
.tool-step-pill.ok { border-color:rgba(16,185,129,.35); background:rgba(16,185,129,.08); color:var(--tp-status-success-fg); }
.tool-step-pill.error, .tool-step-pill.denied { border-color:rgba(239,68,68,.3); background:rgba(239,68,68,.08); color:var(--tp-control-danger-fg); }
.mcp-approval-bar { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin:0 4px 8px; padding:10px 13px; border:1px solid rgba(2,132,199,.38); border-radius:12px; background:color-mix(in srgb,var(--panel) 92%,var(--brand-accent) 8%); box-shadow:0 4px 14px rgba(2,132,199,.1); }
.mcp-approval-info { display:flex; flex-direction:column; gap:3px; min-width:0; flex:1; }
.mcp-approval-info strong { font-size:12.5px; color:var(--heading); }
.mcp-approval-args { display:block; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:520px; }
.mcp-approval-actions { display:flex; align-items:center; gap:6px; flex:none; }
.mcp-approval-actions button { padding:5px 10px; border-radius:8px; font-size:11.5px; font-weight:650; cursor:pointer; }
.mcp-btn-allow { border:1px solid var(--brand-accent); background:var(--brand-accent); color:#fff; }
.mcp-btn-allow:hover { background:var(--brand-accent-hover); }
.mcp-btn-always { border:1px solid rgba(16,185,129,.4); background:rgba(16,185,129,.12); color:var(--tp-status-success-fg); }
.mcp-btn-always:hover { background:rgba(16,185,129,.2); }
.mcp-btn-deny { border:1px solid rgba(239,68,68,.35); background:rgba(239,68,68,.08); color:var(--tp-surface-danger); }
.mcp-btn-deny:hover { background:rgba(239,68,68,.16); }
.turn-steps-card { width:100%; min-width:0; margin-top:8px; }
.turn-steps-card summary { cursor:pointer; user-select:none; list-style:none; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:5px 0; font-size:12px; color:var(--muted); }
.turn-steps-card summary:hover { color:var(--text); }
.step-warning { flex:none; color:var(--tp-control-danger-fg); }.turn-steps-card summary::-webkit-details-marker { display:none; }
.steps-summary-left { display:inline-flex; align-items:center; gap:7px; min-width:0; font-variant-numeric:tabular-nums; }
.steps-count { font-weight:500; white-space:nowrap; }
.diff-add { color:#16a34a; font-weight:600; font-size:12px; }
.diff-del { color:var(--tp-surface-danger); font-weight:600; font-size:12px; }
.steps-summary-text { color:var(--muted); font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.steps-chev { color:var(--muted); font-size:14px; transition:transform .15s; }
.turn-steps-card[open] .steps-chev { transform:rotate(90deg); }
.steps-action-pill { flex:none; color:var(--brand-accent); }.changed-files-list { display:flex; flex-direction:column; gap:4px; padding:2px 14px 8px; }
.changed-file-row { display:flex; align-items:center; gap:8px; padding:4px 8px; border-radius:7px; background:var(--surface); font-size:12px; }
.changed-file-name { font-weight:550; color:var(--text); white-space:nowrap; }
.changed-file-path { min-width:0; flex:1; font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.changed-file-diff { display:inline-flex; gap:5px; font-variant-numeric:tabular-nums; white-space:nowrap; }
.turn-steps-card .tool-step-list { padding:4px 0; margin-top:0; overflow-wrap:anywhere; }
.assistant-body { width:100%; min-width:0; color:var(--text); padding:2px 0; font-size:14px; line-height:1.7; }
.assistant-body :deep(.message-markdown) { font-size:inherit; }.edit-resend { padding:3px 5px; background:transparent; border:0; color:var(--muted); font-size:11px; cursor:pointer; }.edit-resend:hover { color:var(--brand-accent); }
.handoff-open,.compact-open { cursor:pointer; color:var(--text); background:var(--panel); flex:none; border:1px solid var(--border); border-radius:7px; padding:5px 10px; font-size:12px; }
.handoff-open:disabled,.compact-open:disabled { cursor:default; opacity:.55; }
.conversation-header:has(.handoff-open) .conv-meta { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; }.copy-btn { width:24px; height:24px; display:inline-grid; place-items:center; border:0; background:transparent; color:var(--muted); padding:0; border-radius:6px; cursor:pointer; transition:background-color .14s,color .14s; }
.copy-btn svg { width:13.5px; height:13.5px; }
.copy-btn .copied-icon { color:#16a34a; }
.copy-btn:hover { background:var(--surface); color:var(--text); }
.welcome-topbar-actions { position:absolute; top:16px; right:20px; z-index:12; display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.welcome-status-pill,
.welcome-settings-pill { display:inline-flex; align-items:center; gap:6px; border:1px solid var(--border); border-radius:999px; padding:5px 11px; background:color-mix(in srgb,var(--panel) 84%,transparent); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); color:var(--muted); font-size:11.5px; line-height:1.2; transition:background-color .15s ease,border-color .15s ease,color .15s ease; }
.welcome-status-pill .status-dot { width:7px; height:7px; border-radius:50%; background:var(--tp-status-warning); flex:none; }
.welcome-status-pill.ready { color:var(--text); }
.welcome-status-pill.ready .status-dot { background:var(--brand-success); }
.welcome-settings-pill { cursor:pointer; }
.welcome-settings-pill:hover { background:var(--panel); border-color:var(--window-focus-color,#0ea5e9); color:var(--heading); }
.welcome { position:relative; z-index:1; width:100%; max-width:800px; margin:auto auto 22px; display:flex; flex-direction:column; }
.welcome-hero { text-align:center; }
.welcome-hero h1 { font-size:clamp(24px,2.8vw,32px); font-weight:700; letter-spacing:-.02em; margin:0 0 10px; color:var(--heading); }
.welcome-sub { margin:0; color:var(--muted); font-size:13px; line-height:1.6; }
.welcome-guide-link { border:0; background:transparent; padding:0 4px; margin-left:4px; color:var(--window-focus-color,#0ea5e9); font:inherit; font-size:12.5px; font-weight:600; cursor:pointer; }
.welcome-guide-link:hover { text-decoration:underline; }
.composer-wrap { position:relative; z-index:2; width:100%; max-width:800px; margin:6px auto 0; will-change:transform; }.composer-wrap.centered { max-width:800px; margin:0 auto auto; }.composer { position:relative; display:flex; flex-direction:column; gap:6px; padding:12px 14px 9px; border:1px solid var(--border); border-radius:16px; background:color-mix(in srgb,var(--panel) 92%,transparent); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); box-shadow:0 4px 18px rgba(15,23,42,.06); transition:border-color .15s ease,box-shadow .15s ease; }.composer:focus-within { border-color:color-mix(in srgb,var(--window-focus-color,#0ea5e9) 68%,var(--border)); box-shadow:0 0 0 2px color-mix(in srgb,var(--window-focus-color,#0ea5e9) 18%,transparent),0 8px 24px rgba(15,23,42,.08); }.composer-input-row { display:flex; align-items:flex-end; gap:8px; }.composer textarea { flex:1; width:100%; min-width:0; min-height:24px; max-height:160px; border:0; outline:0; resize:none; background:transparent; color:var(--text); padding:2px; line-height:1.55; overflow-y:auto; }.composer-toolbar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding-top:2px; }.composer-left,.composer-right { display:flex; flex-wrap:wrap; align-items:center; gap:6px; min-width:0; max-width:100%; }.composer-right { margin-left:auto; justify-content:flex-end; }.turbo-btn { display:inline-flex; align-items:center; gap:4px; border:0; background:transparent; padding:3px 6px; border-radius:6px; font-size:11.5px; color:var(--muted); white-space:nowrap; cursor:pointer; transition:background .15s,color .15s; }.turbo-btn svg { width:13px; height:13px; flex:none; }.turbo-btn:hover:not(:disabled) { background:var(--surface); color:var(--text); }.turbo-btn.active { color:var(--text); font-weight:500; }.turbo-btn.active svg { color:#16a34a; }.turbo-btn:disabled { opacity:.5; cursor:not-allowed; }.hud-stats-trigger { border:0; background:transparent; padding:3px 6px; border-radius:6px; font-size:11px; color:var(--muted); white-space:nowrap; font-variant-numeric:tabular-nums; cursor:pointer; }.hud-stats-trigger:hover { background:var(--surface); color:var(--text); }.hud-ring-btn { display:inline-flex; white-space:nowrap; align-items:center; gap:5px; border:0; background:transparent; padding:4px 6px; border-radius:7px; font-size:11.5px; font-weight:550; color:var(--text); font-variant-numeric:tabular-nums; cursor:pointer; }.hud-ring-btn:hover { background:var(--surface); }.hud-ring-btn svg { width:15px; height:15px; transform:rotate(-90deg); flex:none; }.send-button { flex:none; width:28px; height:28px; border:0; border-radius:7px; font-size:14px!important; font-weight:600; background:transparent; color:var(--muted); display:grid; place-items:center; padding:0; line-height:1; transition:background .15s,color .15s; }.send-button.ready:not(:disabled) { background:rgba(2,132,199,.14); color:var(--brand-accent); }.send-button.ready:not(:disabled):hover { background:var(--brand-accent); color:#fff; }.stop-button { background:rgba(239,68,68,.12); color:var(--tp-surface-danger); }.composer-hint { color:var(--muted); font-size:10.5px; margin:7px 6px 0; opacity:.88; }.composer-hint span { float:right; }.attachments { display:flex; flex-wrap:wrap; gap:6px; margin:0 8px 8px; }.attachment { max-width:270px; padding:5px 8px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; background:rgba(92,177,230,.12); border-radius:8px; color:var(--text); font-size:11px; }.attachment button { border:0; background:transparent; color:inherit; }.muted { color:var(--muted); font-size:12px; }.alert { color:var(--tp-control-warning-fg); background:rgba(245,158,11,.12); padding:9px; border-radius:7px; }.notice { color:#a05b14; font-size:12px; }.primary { border:0; border-radius:8px; padding:9px 15px; background:var(--brand-accent); color:white; }
.resource-attachments { display:flex; flex-wrap:wrap; gap:8px; max-height:40vh; overflow:auto; margin:0 8px 8px; }
.attachment { display:inline-flex; align-items:center; gap:6px; max-width:min(320px,100%); overflow:visible; }
.attachment-title { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.attachment .attachment-remove { flex:none; display:grid; place-items:center; width:20px; height:20px; padding:0; border-radius:50%; font-size:16px; line-height:1; color:var(--text); cursor:pointer; }
.attachment .attachment-remove:hover,.attachment .attachment-remove:focus-visible { background:rgba(82,98,122,.16); }
.workspace-main.embedded-view { padding:0; overflow:hidden; }
.workspace-main.browsing-resources { overflow:hidden; padding-top:18px; }
.workspace-main.browsing-resources .welcome,.workspace-main.browsing-resources .conversation,.workspace-main.browsing-resources .conversation-header { display:none; }
.workspace-main.browsing-resources .composer-wrap,.workspace-main.browsing-resources .composer-wrap.centered { flex:none; max-width:800px; margin:0 auto 12px; padding-right:0; }
.workspace-main.browsing-resources .resource-attachments { max-height:18vh; }
.tool-resource-enter { animation:tool-resource-in .56s cubic-bezier(.22,1,.36,1); }
.tool-panel-enter-active { transition:opacity .44s ease,transform .56s cubic-bezier(.22,1,.36,1); }
.tool-panel-enter-from { opacity:0; transform:translateY(22px); }
@keyframes tool-resource-in { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
@media(prefers-reduced-motion:reduce) { .tool-resource-enter { animation:none; } .tool-panel-enter-active { transition:none; } }
.composer-wrap.drag-over-available .composer { outline:2px dashed var(--window-focus-color,#0ea5e9); outline-offset:3px; }
@media(max-width:850px) { .workspace-main.browsing-resources .composer-wrap,.workspace-main.browsing-resources .composer-wrap.centered { margin-top:12px; } .welcome-topbar-actions { display:none; } }
.side-loading { padding:4px 9px; }
.retrieval-notice { margin:0 8px 8px; padding:7px 10px; border-radius:8px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-size:12px; }
.retrieval-confirm-card { margin:0 8px 8px; padding:10px 12px; border-radius:11px; border:1px solid var(--border); background:var(--surface); display:flex; flex-direction:column; gap:6px; font-size:12px; color:var(--text); }
.retrieval-confirm-head { display:flex; align-items:center; justify-content:space-between; gap:8px; color:var(--heading); }
.retrieval-candidate-list { display:flex; flex-wrap:wrap; gap:6px 12px; max-height:110px; overflow-y:auto; }
.retrieval-candidate-item { display:inline-flex; align-items:center; gap:5px; cursor:pointer; }
.retrieval-meta { color:var(--muted); font-size:11px; }
@media(max-width:850px) { .side-panel { width:190px; }.connection{ display:none; }.workspace-main { padding:20px; }.composer-hint span { display:none; }.msg-row.is-user { max-width:92%; } }
</style>
