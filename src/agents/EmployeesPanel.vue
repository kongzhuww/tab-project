<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import CustomSelect from '../core/CustomSelect.vue';
import { getGlassSurfaceProps } from '../toolkit';
import {
  AVAILABLE_EMPLOYEE_SKILLS,
  DIGITAL_EMPLOYEES_KEY,
  EMPLOYEE_RUN_LOG_KEY,
  EMPLOYEE_WORKER_STAMP,
  createDefaultBiliEmployee,
  exportEmployeeBlueprint,
  formatShortTime,
  localDayKey,
  normalizeEmployee,
  parseEmployeeImport,
  resolveEmployeeModel,
  type DigitalEmployee,
  type EmployeePeekSnapshot,
  type EmployeeRunRecord,
  type EmployeeSkillId,
} from './employee-contract';
import { callEmployeeBackend, type EmployeeSnapshotResult } from './employee-client';
import { bilibiliService } from '../services/bilibili.service';
import { fetchOpenAiCompatibleModels, findOpenAiCompatPreset, loadConfig, type ByokConfig } from '../services/byok.service';
import { listPiModels, loadNativeBridgeConfig, pingNativeHost, type PiModelInfo } from '../services/native-bridge.service';
import LivePeekModal from './LivePeekModal.vue';
import OrganizerPeekModal from './OrganizerPeekModal.vue';
import GitHubOrganizerModal from './GitHubOrganizerModal.vue';
import SiteFinderModal from './SiteFinderModal.vue';
import EmployeeRunLogsTab from './EmployeeRunLogsTab.vue';

declare const chrome: any;

const props = defineProps<{
  active?: boolean;
}>();

const emit = defineEmits<{
  openLibrary: [];
}>();

const drawerGlass = getGlassSurfaceProps({ role: 'drawer', active: true, radius: 0 });
const employees = ref<DigitalEmployee[]>([]);
const runs = ref<EmployeeRunRecord[]>([]);
const loading = ref(true);
const busyId = ref('');
const saving = ref(false);
const notice = ref('');
const errorText = ref('');
const backendStale = ref(false);
const importFileInput = ref<HTMLInputElement | null>(null);

// Drawer editor state
const drawerOpen = ref(false);
const drawerTab = ref<'runtime' | 'skills' | 'prompts' | 'logs'>('runtime');
const draft = ref<DigitalEmployee | null>(null);
const categoriesInput = ref('');
const skipCategoriesInput = ref('');

// Bilibili folders for bili-fav selector
const biliFolders = ref<Array<{ id: string; title: string; count: number }>>([]);
const foldersLoading = ref(false);

// Available models for both API and Pi engines
const byokConfig = ref<ByokConfig | null>(null);
const apiModels = ref<string[]>([]);
const piModels = ref<PiModelInfo[]>([]);
const defaultPiModel = ref('');
const modelsLoading = ref(false);
const customModelMode = ref(false);

const peekModal = ref<{
  open: boolean;
  mode: 'live' | 'replay';
  employeeId?: string;
  employeeName?: string;
  replayFrames?: EmployeePeekSnapshot[];
}>({ open: false, mode: 'live' });

const organizerGenerationError = ref('');
const organizerModal = ref<{
  open: boolean;
  employeeId: string;
  employeeName: string;
  runId?: string;
}>({ open: false, employeeId: '', employeeName: '' });

const siteFinderModal = ref<{
  open: boolean;
  employeeId: string;
  employeeName: string;
}>({ open: false, employeeId: '', employeeName: '' });

function openSiteFinder(emp: DigitalEmployee) {
  siteFinderModal.value = { open: true, employeeId: emp.id, employeeName: emp.name };
}

const activeOrganizerRun = computed<EmployeeRunRecord | null>(() => {
  if (!organizerModal.value.open || !organizerModal.value.employeeId) return null;
  if (organizerModal.value.runId) {
    const exact = runs.value.find(r => r.id === organizerModal.value.runId);
    if (exact) return exact;
  }
  return runs.value.find(r => r.employeeId === organizerModal.value.employeeId && r.kind === 'organizer') || null;
});

const githubOrganizerModal = ref<{
  open: boolean;
  employeeId: string;
  employeeName: string;
  runId?: string;
}>({ open: false, employeeId: '', employeeName: '' });
const githubOrganizerGenerationError = ref('');

const activeGitHubOrganizerRun = computed<EmployeeRunRecord | null>(() => {
  if (!githubOrganizerModal.value.open || !githubOrganizerModal.value.employeeId) return null;
  if (githubOrganizerModal.value.runId) {
    const exact = runs.value.find(r => r.id === githubOrganizerModal.value.runId);
    if (exact) return exact;
  }
  return runs.value.find(r => r.employeeId === githubOrganizerModal.value.employeeId && r.kind === 'github-organizer') || null;
});

function openGitHubOrganizerModal(emp: { id: string; name: string }, runId?: string) {
  if (githubOrganizerModal.value.employeeId !== emp.id) githubOrganizerGenerationError.value = '';
  githubOrganizerModal.value = {
    open: true,
    employeeId: emp.id,
    employeeName: emp.name,
    runId,
  };
}

function openOrganizerModal(emp: { id: string; name: string }, runId?: string) {
  if (organizerModal.value.employeeId !== emp.id) organizerGenerationError.value = '';
  organizerModal.value = {
    open: true,
    employeeId: emp.id,
    employeeName: emp.name,
    runId,
  };
}

function openLivePeek(emp: DigitalEmployee) {
  if (emp.source.kind === 'workspace-organizer') {
    openOrganizerModal(emp);
    return;
  }
  if (emp.source.kind === 'github-organizer') {
    openGitHubOrganizerModal(emp);
    return;
  }
  peekModal.value = {
    open: true,
    mode: 'live',
    employeeId: emp.id,
    employeeName: emp.name,
  };
}

function openReplayPeek(run: EmployeeRunRecord, empName?: string) {
  if (run.kind === 'organizer') {
    openOrganizerModal({ id: run.employeeId, name: empName || '整理专员' }, run.id);
    return;
  }
  if (run.kind === 'github-organizer') {
    openGitHubOrganizerModal({ id: run.employeeId, name: empName || 'GitHub 仓库分类专员' }, run.id);
    return;
  }
  peekModal.value = {
    open: true,
    mode: 'replay',
    employeeId: run.employeeId,
    employeeName: empName,
    replayFrames: run.peekFrames || [],
  };
}

const todayKey = computed(() => localDayKey());
const enabledCount = computed(() => employees.value.filter(e => e.enabled).length);
const todayTotalCount = computed(() =>
  runs.value.filter(r => r.status !== 'error' && localDayKey(r.createdAt) === todayKey.value).length
);

function runsForEmployee(employeeId: string): EmployeeRunRecord[] {
  return runs.value.filter(r => r.employeeId === employeeId);
}

function employeeTodayStats(employeeId: string): { analyzed: number; skipped: number } {
  let analyzed = 0;
  let skipped = 0;
  const today = todayKey.value;
  for (const r of runs.value) {
    if (r.employeeId !== employeeId || localDayKey(r.createdAt) !== today) continue;
    if (r.status === 'analyzed') analyzed++;
    else if (r.status === 'skipped-gate' || r.status === 'skipped-no-sub') skipped++;
  }
  return { analyzed, skipped };
}

async function refresh() {
  loading.value = true;
  errorText.value = '';
  try {
    const res = await callEmployeeBackend<EmployeeSnapshotResult>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'list'
    );
    employees.value = Array.isArray(res?.employees) ? res.employees : [];
    runs.value = Array.isArray(res?.runs) ? res.runs : [];
    backendStale.value = typeof chrome !== 'undefined' && res?.workerStamp !== EMPLOYEE_WORKER_STAMP;
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '读取数字员工失败。';
  } finally {
    loading.value = false;
  }
}

function reloadExtensionWorker() {
  if (typeof chrome !== 'undefined' && chrome.runtime?.reload) {
    chrome.runtime.reload();
  }
}

async function loadBiliFolders() {
  if (foldersLoading.value) return;
  foldersLoading.value = true;
  try {
    const folders = await bilibiliService.getCreatedFolders();
    biliFolders.value = (folders || []).map((f: any) => ({
      id: String(f.id),
      title: String(f.title || '未命名收藏夹'),
      count: Number(f.media_count || 0),
    }));
  } catch {
    biliFolders.value = [];
  } finally {
    foldersLoading.value = false;
  }
}

async function refreshAvailableModels(fetchRemote = false) {
  if (modelsLoading.value) return;
  modelsLoading.value = true;
  try {
    const [cfg, nCfg, ping] = await Promise.all([
      loadConfig().catch(() => null),
      loadNativeBridgeConfig().catch(() => null),
      pingNativeHost().catch(() => null),
    ]);
    byokConfig.value = cfg;
    defaultPiModel.value = nCfg?.piModel || '';

    const seedSet = new Set<string>();
    if (cfg?.model) seedSet.add(cfg.model);
    if (Array.isArray(cfg?.models)) {
      for (const m of cfg.models) if (m) seedSet.add(m);
    }
    if (cfg?.presetId) {
      const preset = findOpenAiCompatPreset(cfg.presetId);
      if (preset.defaultModel) seedSet.add(preset.defaultModel);
    }
    if (cfg?.configured && (fetchRemote || seedSet.size <= 1)) {
      try {
        const fetched = await fetchOpenAiCompatibleModels(cfg);
        for (const m of fetched) if (m) seedSet.add(m);
      } catch {}
    }
    apiModels.value = Array.from(seedSet);

    const hasPi = Boolean(ping?.piAvailable || ping?.agents?.some(a => a.id === 'pi' && a.installed));
    if (ping?.ok && hasPi) {
      piModels.value = await listPiModels().catch(() => []);
    } else {
      piModels.value = [];
    }
  } finally {
    modelsLoading.value = false;
  }
}

const apiProviderLabel = computed(() => byokConfig.value?.label || 'API 模型服务');

const currentEngineModelOptions = computed<Array<{ value: string; label: string }>>(() => {
  if (!draft.value) return [];
  if (draft.value.runtime.analyzer === 'native-pi') {
    const out: Array<{ value: string; label: string }> = [];
    const seen = new Set<string>();
    for (const m of piModels.value) {
      const id = m.provider && !m.id.includes('/') ? `${m.provider}/${m.id}` : m.id;
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const shortName = m.model || (id.includes('/') ? id.split('/').slice(1).join('/') : id);
      out.push({ value: id, label: m.provider ? `${m.provider} · ${shortName}` : shortName });
    }
    return out;
  }
  return apiModels.value.map(id => ({ value: id, label: id }));
});

const defaultModelHint = computed(() => {
  if (!draft.value) return '全局默认';
  if (draft.value.runtime.analyzer === 'native-pi') {
    return defaultPiModel.value || '本机 Pi 默认';
  }
  return byokConfig.value?.model || '全局 API 默认';
});

const currentDraftModel = computed(() => {
  if (!draft.value) return '';
  return resolveEmployeeModel(draft.value.runtime);
});

const showCustomModelInput = computed(() =>
  customModelMode.value
  || (Boolean(currentDraftModel.value) && !currentEngineModelOptions.value.some(opt => opt.value === currentDraftModel.value))
);

const modelSelectValue = computed(() => (showCustomModelInput.value ? '__custom__' : currentDraftModel.value));

function setDraftModel(modelId: string) {
  if (!draft.value) return;
  draft.value.runtime.model = modelId;
  draft.value.runtime.piModel = draft.value.runtime.analyzer === 'native-pi' ? modelId : '';
}

function onAnalyzerChange() {
  customModelMode.value = false;
  setDraftModel('');
}

function onModelSelectChange(rawValue: string | number) {
  const value = String(rawValue);
  if (value === '__custom__') {
    customModelMode.value = true;
    return;
  }
  customModelMode.value = false;
  setDraftModel(value);
}

function onCustomModelInput(event: Event) {
  setDraftModel((event.target as HTMLInputElement).value);
}

function formatEmployeeEngineChip(emp: DigitalEmployee): string {
  const model = resolveEmployeeModel(emp.runtime);
  const shortModel = model ? (model.includes('/') ? model.split('/').slice(1).join('/') : model) : '';
  const base = emp.runtime.analyzer === 'native-pi'
    ? '本机 Pi'
    : (byokConfig.value?.label || 'API 模型');
  return shortModel ? `${base} · ${shortModel}` : base;
}

function openEmployeeDrawer(emp: DigitalEmployee, tab: 'runtime' | 'skills' | 'prompts' | 'logs' = 'runtime') {
  const cloned = JSON.parse(JSON.stringify(emp)) as DigitalEmployee;
  cloned.runtime.model = resolveEmployeeModel(cloned.runtime);
  draft.value = cloned;
  customModelMode.value = false;
  categoriesInput.value = emp.decisionGate.categories.join(', ');
  skipCategoriesInput.value = emp.decisionGate.skipCategories.join(', ');
  drawerTab.value = tab;
  drawerOpen.value = true;
  if (!biliFolders.value.length) void loadBiliFolders();
  if (!apiModels.value.length && !piModels.value.length) void refreshAvailableModels(false);
}

function createNewEmployee() {
  const fresh = createDefaultBiliEmployee();
  fresh.id = `emp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  fresh.name = `数字员工 #${employees.value.length + 1}`;
  openEmployeeDrawer(fresh, 'runtime');
}

function closeDrawer() {
  drawerOpen.value = false;
  draft.value = null;
}

function toggleSkill(skillId: EmployeeSkillId) {
  if (!draft.value) return;
  const idx = draft.value.skills.indexOf(skillId);
  if (idx >= 0) draft.value.skills.splice(idx, 1);
  else draft.value.skills.push(skillId);
}

function onFolderSelectChange(rawValue?: string | number) {
  if (!draft.value) return;
  if (rawValue !== undefined) {
    draft.value.source.folderId = String(rawValue);
  }
  const match = biliFolders.value.find(f => f.id === draft.value?.source.folderId);
  if (match) {
    draft.value.source.folderTitle = match.title;
  }
}

async function saveDraft() {
  if (!draft.value || saving.value) return;
  saving.value = true;
  errorText.value = '';
  notice.value = '';
  try {
    const cats = categoriesInput.value
      .split(/[,，\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const skips = skipCategoriesInput.value
      .split(/[,，\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    draft.value.decisionGate.categories = cats.length ? cats : ['AI 与 Agent', '工程与效率', '行业洞察', '娱乐/低信息跳过'];
    draft.value.decisionGate.skipCategories = skips.filter(s => draft.value!.decisionGate.categories.includes(s));

    const payload = normalizeEmployee(draft.value);
    const saved = await callEmployeeBackend<DigitalEmployee>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'save',
      { employee: payload }
    );
    draft.value = JSON.parse(JSON.stringify(saved));
    notice.value = `已保存员工「${saved.name}」配置。`;
    await refresh();
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '保存员工配置失败。';
  } finally {
    saving.value = false;
  }
}

async function togglePatrol(emp: DigitalEmployee) {
  if (busyId.value) return;
  busyId.value = emp.id;
  errorText.value = '';
  notice.value = '';
  try {
    const next = !emp.enabled;
    await callEmployeeBackend(typeof chrome === 'undefined' ? null : chrome.runtime, 'toggle', {
      id: emp.id,
      enabled: next,
    });
    notice.value = next ? `已开启「${emp.name}」后台自动巡检。` : `已暂停「${emp.name}」后台巡检。`;
    await refresh();
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '切换状态失败。';
  } finally {
    busyId.value = '';
  }
}

async function runOneNow(emp: DigitalEmployee) {
  if (emp.source.kind === 'site-finder') {
    openSiteFinder(emp);
    return;
  }
  if (busyId.value) return;
  const isOrg = emp.source.kind === 'workspace-organizer';
  const isGhOrg = emp.source.kind === 'github-organizer';
  busyId.value = emp.id;
  errorText.value = '';
  if (isOrg) organizerGenerationError.value = '';
  if (isGhOrg) githubOrganizerGenerationError.value = '';
  notice.value = isOrg
    ? `「${emp.name}」正在盘点桌面分类与书签，生成待审批提案…`
    : isGhOrg
      ? `「${emp.name}」正在盘点 GitHub Star 仓库与本地文件夹，生成分类提案…`
      : `「${emp.name}」正在抓取并分拣 1 条视频…`;
  if (isOrg) {
    openOrganizerModal(emp);
  } else if (isGhOrg) {
    openGitHubOrganizerModal(emp);
  }
  try {
    const res = await callEmployeeBackend<{ message: string; record?: EmployeeRunRecord }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'run-one',
      { id: emp.id, organizerConsent: true }
    );
    notice.value = res?.message || '试跑完成。';
    await refresh();
    if (isOrg && res?.record?.id && organizerModal.value.open && organizerModal.value.employeeId === emp.id) {
      openOrganizerModal(emp, res.record.id);
    } else if (isGhOrg && res?.record?.id && githubOrganizerModal.value.open && githubOrganizerModal.value.employeeId === emp.id) {
      openGitHubOrganizerModal(emp, res.record.id);
    }
    if (drawerOpen.value && draft.value?.id === emp.id) {
      const updated = employees.value.find(e => e.id === emp.id);
      if (updated) draft.value = JSON.parse(JSON.stringify(updated));
    }
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '试跑执行失败。';
    if (isOrg) organizerGenerationError.value = errorText.value;
    if (isGhOrg) githubOrganizerGenerationError.value = errorText.value;
    notice.value = '';
    await refresh();
  } finally {
    busyId.value = '';
  }
}

async function removeEmployee(emp: DigitalEmployee) {
  if (!window.confirm(`确定删除数字员工「${emp.name}」及其运行记录吗？资料库已沉淀的文章不会被删除。`)) return;
  try {
    await callEmployeeBackend(typeof chrome === 'undefined' ? null : chrome.runtime, 'delete', { id: emp.id });
    if (draft.value?.id === emp.id) closeDrawer();
    notice.value = `已删除员工「${emp.name}」。`;
    await refresh();
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '删除失败。';
  }
}

function exportEmployee(emp: DigitalEmployee) {
  const pkg = exportEmployeeBlueprint(emp);
  const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = emp.name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_') || 'employee';
  a.href = url;
  a.download = `${safeName}.tab-agent.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  notice.value = `已导出分享包「${safeName}.tab-agent.json」（已自动脱敏私人收藏夹 ID 与反馈记忆）。`;
}

function triggerImport() {
  importFileInput.value?.click();
}

function onImportFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try {
      const text = String(e.target?.result || '');
      const imported = parseEmployeeImport(text);
      await callEmployeeBackend(typeof chrome === 'undefined' ? null : chrome.runtime, 'save', {
        employee: imported,
      });
      await refresh();
      openEmployeeDrawer(imported, 'runtime');
      notice.value = `已导入员工「${imported.name}」，请确认数据源与模型后开启巡检。`;
    } catch (err) {
      errorText.value = err instanceof Error ? err.message : '导入失败，请检查文件格式。';
    } finally {
      input.value = '';
    }
  };
  reader.readAsText(file);
}

async function clearRunLogs(employeeId: string) {
  try {
    await callEmployeeBackend(typeof chrome === 'undefined' ? null : chrome.runtime, 'clear-history', { id: employeeId });
    await refresh();
    notice.value = '已清空该员工的去重与运行历史。';
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '清空失败。';
  }
}

function isProposalOrganizer(kind: DigitalEmployee['source']['kind']): boolean {
  return kind === 'workspace-organizer' || kind === 'github-organizer';
}

function isPatrolEmployee(emp: DigitalEmployee): boolean {
  return !isProposalOrganizer(emp.source.kind) && emp.source.kind !== 'site-finder';
}

function hasOrganizerRun(emp: DigitalEmployee): boolean {
  const targetKind = emp.source.kind === 'github-organizer' ? 'github-organizer' : 'organizer';
  return runs.value.some(r => r.employeeId === emp.id && r.kind === targetKind);
}

function empOrganizerStats(emp: DigitalEmployee): { pending: number; applied: number } {
  return organizerRunStats(
    emp.id,
    emp.source.kind === 'github-organizer' ? 'github-organizer' : 'workspace-organizer'
  );
}

function sourceLabel(emp: DigitalEmployee): string {
  if (emp.source.kind === 'workspace-organizer') return '桌面与书签';
  if (emp.source.kind === 'github-organizer') return 'GitHub Star';
  if (emp.source.kind === 'site-finder') return '即时找站';
  if (emp.source.kind === 'bili-history') return '播放历史';
  if (emp.source.kind === 'bili-fav') return emp.source.folderTitle || '指定收藏夹';
  return '稍后再看';
}

function organizerRunStats(employeeId: string, kind: 'workspace-organizer' | 'github-organizer' = 'workspace-organizer'): { pending: number; applied: number } {
  if (kind === 'github-organizer') {
    const latest = runs.value.find(r => r.employeeId === employeeId && r.kind === 'github-organizer');
    const steps = latest?.githubPlanSteps || [];
    return {
      pending: steps.filter(s => s.status === 'pending').length,
      applied: steps.filter(s => s.status === 'applied').length,
    };
  }
  const latest = runs.value.find(r => r.employeeId === employeeId && r.kind === 'organizer');
  const steps = latest?.planSteps || [];
  return {
    pending: steps.filter(s => s.status === 'pending').length,
    applied: steps.filter(s => s.status === 'applied').length,
  };
}

function onStorageChanged(changes: any, area: string) {
  if (area === 'local' && (changes[DIGITAL_EMPLOYEES_KEY] || changes[EMPLOYEE_RUN_LOG_KEY])) {
    void refresh();
  }
}

watch(
  () => props.active,
  val => {
    if (val) void refresh();
  }
);

onMounted(() => {
  void refresh();
  void refreshAvailableModels(false);
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged?.addListener) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
});

onBeforeUnmount(() => {
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged?.removeListener) {
    chrome.storage.onChanged.removeListener(onStorageChanged);
  }
});
</script>

<template>
  <section class="emp-shell" aria-label="数字员工工作台">
    <header class="emp-header">
      <div class="emp-title-group">
        <h2>数字员工</h2>
        <span class="emp-stats-pill">{{ employees.length }} 位专员 · 今日处理 {{ todayTotalCount }} 条</span>
        <div
          v-if="errorText || notice"
          class="emp-head-toast"
          :class="errorText ? 'error' : 'notice'"
          :role="errorText ? 'alert' : 'status'"
          :title="errorText || notice"
        >
          <span class="emp-head-toast-text">{{ errorText || notice }}</span>
          <button
            type="button"
            class="emp-head-toast-close"
            aria-label="关闭提醒"
            @click="errorText = ''; notice = ''"
          >
            <AppIcon name="close" :size="12" />
          </button>
        </div>
      </div>
      <div class="emp-head-actions">
        <button type="button" class="emp-pill-btn subtle" title="导入员工配置包" @click="triggerImport">
          <AppIcon name="upload" :size="14" />
          <span>导入</span>
        </button>
        <input ref="importFileInput" type="file" accept=".json" style="display:none" @change="onImportFile" />
        <button type="button" class="emp-pill-btn primary" @click="createNewEmployee">
          <AppIcon name="plus" :size="14" />
          <span>新建</span>
        </button>
      </div>
    </header>

    <div class="emp-body">
      <div class="emp-main">
        <div v-if="backendStale" class="emp-banner stale" role="alert">
          <span>检测到扩展后台服务脚本尚未更新（仅刷新了页面），请重载扩展以启用最新版能力。</span>
          <button type="button" class="emp-mini-btn" @click="reloadExtensionWorker">立即热重载扩展</button>
        </div>

        <div v-if="loading && !employees.length" class="emp-empty">正在加载数字员工…</div>

        <div v-else-if="!employees.length" class="emp-empty">
          <h3>还没有数字员工</h3>
          <p>创建一个专职助手来自动分拣 B 站视频、整理书签或分类 GitHub Star 仓库。</p>
          <button type="button" class="emp-pill-btn primary" @click="createNewEmployee">新建第一位员工</button>
        </div>

        <div v-else class="emp-grid">
          <article
            v-for="emp in employees"
            :key="emp.id"
            class="emp-card"
            :class="{ active: drawerOpen && draft?.id === emp.id, running: busyId === emp.id }"
            @click="openEmployeeDrawer(emp, 'runtime')"
          >
            <div class="emp-card-top">
              <div class="emp-card-name-wrap">
                <h3 class="emp-card-name" :title="emp.name">{{ emp.name }}</h3>
                <span class="emp-card-role">{{ emp.role }}</span>
              </div>
              <div class="emp-card-top-right" @click.stop>
                <button
                  v-if="isPatrolEmployee(emp)"
                  type="button"
                  class="emp-switch"
                  :class="{ on: emp.enabled }"
                  role="switch"
                  :aria-checked="emp.enabled"
                  :aria-label="`${emp.name}后台巡检`"
                  :title="emp.enabled ? '已开启后台自动巡检（点击暂停）' : '已暂停（点击开启后台自动巡检）'"
                  :disabled="busyId === emp.id"
                  @click="togglePatrol(emp)"
                >
                  <span class="emp-switch-knob"></span>
                </button>
                <button
                  type="button"
                  class="emp-icon-btn"
                  title="设置与运行记录"
                  aria-label="设置与运行记录"
                  @click="openEmployeeDrawer(emp, 'runtime')"
                >
                  <AppIcon name="settings" :size="14" />
                </button>
              </div>
            </div>

            <div class="emp-card-chips">
              <span class="emp-chip" :class="emp.source.kind === 'github-organizer' ? 'emerald' : 'sky'">{{ sourceLabel(emp) }}</span>
              <span class="emp-chip neutral" :title="resolveEmployeeModel(emp.runtime) || undefined">{{ formatEmployeeEngineChip(emp) }}</span>
            </div>

            <div v-if="emp.lastError" class="emp-card-err" :title="emp.lastError">{{ emp.lastError }}</div>

            <div class="emp-card-foot" @click.stop>
              <div class="emp-card-stat">
                <i class="emp-dot" :class="{ on: isPatrolEmployee(emp) ? emp.enabled : !emp.lastError, err: Boolean(emp.lastError) }"></i>
                <span v-if="isProposalOrganizer(emp.source.kind)">
                  <template v-if="empOrganizerStats(emp).pending || empOrganizerStats(emp).applied">
                    {{ empOrganizerStats(emp).pending }} 待审批 · {{ empOrganizerStats(emp).applied }} 已生效
                  </template>
                  <template v-else>只读盘点 · 逐条审批后生效</template>
                </span>
                <span v-else-if="emp.source.kind === 'site-finder'">
                  <template v-if="runs.filter(r => r.employeeId === emp.id && r.kind === 'site-finder').length">
                    已找站 {{ runs.filter(r => r.employeeId === emp.id && r.kind === 'site-finder').length }} 次
                  </template>
                  <template v-else>按模糊记忆快速找回书签</template>
                </span>
                <span v-else>今日 {{ employeeTodayStats(emp.id).analyzed }} 精读 · {{ employeeTodayStats(emp.id).skipped }} 跳过</span>
              </div>

              <div class="emp-card-btns">
                <button
                  v-if="emp.source.kind === 'site-finder'"
                  type="button"
                  class="emp-mini-btn"
                  @click="openSiteFinder(emp)"
                >
                  输入描述找站
                </button>
                <template v-else-if="isProposalOrganizer(emp.source.kind)">
                  <button
                    v-if="empOrganizerStats(emp).pending > 0"
                    type="button"
                    class="emp-mini-btn solid"
                    @click="openLivePeek(emp)"
                  >
                    继续审批 ({{ empOrganizerStats(emp).pending }})
                  </button>
                  <button
                    v-else
                    type="button"
                    class="emp-mini-btn"
                    :disabled="Boolean(busyId)"
                    @click="runOneNow(emp)"
                  >
                    {{ busyId === emp.id ? '分析中…' : '开始整理' }}
                  </button>
                  <button
                    v-if="empOrganizerStats(emp).pending > 0"
                    type="button"
                    class="emp-mini-btn ghost"
                    :disabled="Boolean(busyId)"
                    @click="runOneNow(emp)"
                  >
                    {{ busyId === emp.id ? '分析中…' : '重新生成' }}
                  </button>
                  <button
                    v-else-if="hasOrganizerRun(emp)"
                    type="button"
                    class="emp-mini-btn ghost"
                    @click="openLivePeek(emp)"
                  >
                    查看提案
                  </button>
                </template>
                <template v-else>
                  <button
                    type="button"
                    class="emp-mini-btn"
                    :disabled="Boolean(busyId)"
                    @click="runOneNow(emp)"
                  >
                    {{ busyId === emp.id ? '运行中…' : '试跑 1 条' }}
                  </button>
                  <button
                    type="button"
                    class="emp-mini-btn ghost"
                    @click="openLivePeek(emp)"
                  >
                    窥屏
                  </button>
                </template>
              </div>
            </div>
          </article>
        </div>
      </div>

      <!-- 右侧极简单页设置抽屉 -->
      <aside v-if="drawerOpen && draft" class="emp-drawer" :class="drawerGlass.class" :style="drawerGlass.style" aria-label="编辑数字员工">
        <header class="emp-drawer-head">
          <div class="emp-drawer-title-wrap">
            <h3>{{ draft.name || '未命名员工' }}</h3>
            <small>最近运行：{{ formatShortTime(draft.lastRunAt) }}</small>
          </div>
          <button type="button" class="emp-close-btn" aria-label="关闭抽屉" @click="closeDrawer">×</button>
        </header>

        <div class="emp-drawer-body">
          <!-- 1. 核心：模型引擎 -->
          <div class="emp-section">
            <div class="emp-section-title">模型引擎</div>
            <div class="emp-field">
              <label>推理引擎</label>
              <CustomSelect
                v-model="draft.runtime.analyzer"
                :options="[
                  { value: 'deepseek', label: byokConfig?.configured ? `${apiProviderLabel} (API)` : 'API 模型服务' },
                  { value: 'native-pi', label: '本机 Pi Agent' },
                ]"
                @change="onAnalyzerChange"
              />
            </div>

            <div :class="draft.runtime.analyzer === 'native-pi' ? 'emp-row-model' : 'emp-field'">
              <div class="emp-field">
                <div class="emp-label-inline">
                  <label title="留空则跟随当前引擎默认模型">指定模型（可选）</label>
                  <button type="button" class="emp-link-btn" :disabled="modelsLoading" @click="refreshAvailableModels(true)">
                    {{ modelsLoading ? '读取中…' : '刷新模型' }}
                  </button>
                </div>
                <CustomSelect
                  :model-value="modelSelectValue"
                  :options="[
                    { value: '', label: `跟随默认（${defaultModelHint}）` },
                    ...currentEngineModelOptions,
                    { value: '__custom__', label: '手动输入模型 ID…' },
                  ]"
                  @change="onModelSelectChange"
                />
                <input
                  v-if="showCustomModelInput"
                  :value="currentDraftModel"
                  type="text"
                  style="margin-top: 6px"
                  :placeholder="draft.runtime.analyzer === 'native-pi' ? '如 openai-codex/gpt-5 或 anthropic/claude-sonnet-4' : '如 deepseek-chat 或 gpt-4o-mini'"
                  @input="onCustomModelInput"
                />
              </div>
              <div v-if="draft.runtime.analyzer === 'native-pi'" class="emp-field">
                <label class="emp-label-line">思考强度</label>
                <CustomSelect
                  :model-value="draft.runtime.piThinking || 'medium'"
                  :options="[
                    { value: 'off', label: '关闭' },
                    { value: 'low', label: '低' },
                    { value: 'medium', label: '中' },
                    { value: 'high', label: '高' },
                  ]"
                  @update:model-value="val => { if (draft) draft.runtime.piThinking = String(val) as 'off' | 'low' | 'medium' | 'high'; }"
                />
              </div>
            </div>
          </div>

          <!-- 2. 当前专员专属核心参数 -->
          <div class="emp-section">
            <div class="emp-section-title">工作偏好</div>

            <template v-if="isPatrolEmployee(draft)">
              <div class="emp-field">
                <label>B站数据源</label>
                <CustomSelect
                  v-model="draft.source.kind"
                  :options="[
                    { value: 'bili-toview', label: '稍后再看' },
                    { value: 'bili-fav', label: '指定 B 站收藏夹' },
                    { value: 'bili-history', label: '播放历史' },
                  ]"
                />
              </div>

              <div v-if="draft.source.kind === 'bili-fav'" class="emp-field">
                <div class="emp-label-inline">
                  <label>选择收藏夹</label>
                  <button type="button" class="emp-link-btn" :disabled="foldersLoading" @click="loadBiliFolders">
                    {{ foldersLoading ? '读取中…' : '刷新收藏夹' }}
                  </button>
                </div>
                <CustomSelect
                  :model-value="draft.source.folderId || ''"
                  :options="[
                    { value: '', label: '请选择收藏夹…' },
                    ...biliFolders.map(f => ({ value: f.id, label: `${f.title} (${f.count})` })),
                  ]"
                  @update:model-value="onFolderSelectChange"
                />
              </div>

              <div class="emp-row-3">
                <div class="emp-field">
                  <label>巡检间隔(分)</label>
                  <input v-model.number="draft.schedulePolicy.intervalMinutes" type="number" min="5" max="1440" />
                </div>
                <div class="emp-field">
                  <label>每日上限</label>
                  <input v-model.number="draft.schedulePolicy.dailyLimit" type="number" min="1" max="50" />
                </div>
                <div class="emp-field">
                  <label>扫描条数</label>
                  <input v-model.number="draft.schedulePolicy.maxFetchItems" type="number" min="1" max="40" />
                </div>
              </div>

              <label class="emp-check-row">
                <input v-model="draft.enabled" type="checkbox" />
                <span>启用后台自动巡检（每次处理 1 条未读视频，不主动弹窗）</span>
              </label>
            </template>

            <template v-else-if="draft.source.kind === 'github-organizer'">
              <div class="emp-field">
                <label>单次盘点未分组仓库上限</label>
                <input v-model.number="draft.schedulePolicy.maxFetchItems" type="number" min="8" max="60" />
              </div>
              <div class="emp-field">
                <label>分类偏好（可选）</label>
                <textarea
                  v-model="draft.customSkillInstructions"
                  rows="2"
                  placeholder="例如：机器人项目归入「具身智能」，AI 工具统一按「AI/子领域」建子文件夹。"
                />
              </div>
            </template>

            <template v-else>
              <div class="emp-field">
                <label>{{ draft.source.kind === 'site-finder' ? '找站偏好（可选）' : '整理偏好（可选）' }}</label>
                <textarea
                  v-model="draft.customSkillInstructions"
                  rows="2"
                  :placeholder="draft.source.kind === 'site-finder' ? '例如：优先推荐开源或官方文档站点。' : '例如：开发工具、AI 相关书签按主题建子文件夹，不改动现有大分区。'"
                />
              </div>
            </template>
          </div>

          <!-- 3. 最近运行记录（折叠） -->
          <details class="emp-collapse">
            <summary>运行记录 ({{ runsForEmployee(draft.id).length }})</summary>
            <div class="emp-collapse-body">
              <EmployeeRunLogsTab
                :is-organizer="isProposalOrganizer(draft.source.kind)"
                :runs="runsForEmployee(draft.id)"
                @clear="clearRunLogs(draft.id)"
                @replay="r => openReplayPeek(r, draft?.name)"
                @open-library="emit('openLibrary')"
              />
            </div>
          </details>

          <!-- 4. 高级设置（默认折叠） -->
          <details class="emp-collapse">
            <summary>高级设置（名称、提示词设置与权限）</summary>
            <div class="emp-collapse-body">
              <div class="emp-row-2">
                <div class="emp-field">
                  <label>员工名称</label>
                  <input v-model="draft.name" type="text" maxlength="48" />
                </div>
                <div class="emp-field">
                  <label>专员类型</label>
                  <CustomSelect
                    v-model="draft.source.kind"
                    :options="[
                      { value: 'workspace-organizer', label: '桌面与书签整理' },
                      { value: 'github-organizer', label: 'GitHub 仓库分类' },
                      { value: 'site-finder', label: '记忆找站' },
                      { value: 'bili-toview', label: 'B站 · 稍后再看' },
                      { value: 'bili-fav', label: 'B站 · 收藏夹' },
                      { value: 'bili-history', label: 'B站 · 播放历史' },
                    ]"
                  />
                </div>
              </div>

              <div class="emp-field">
                <label>一句话定位</label>
                <input v-model="draft.role" type="text" maxlength="64" />
              </div>

              <template v-if="isPatrolEmployee(draft)">
                <div class="emp-field">
                  <label>精读最低分阈值（≥ {{ draft.decisionGate.minScore.toFixed(2) }}）</label>
                  <input v-model.number="draft.decisionGate.minScore" type="range" min="0" max="1" step="0.05" />
                </div>
                <div class="emp-field">
                  <label>资料库分类（逗号隔开）</label>
                  <input v-model="categoriesInput" type="text" />
                </div>
                <div class="emp-field">
                  <label>跳过分类（逗号隔开）</label>
                  <input v-model="skipCategoriesInput" type="text" />
                </div>
                <label class="emp-check-row">
                  <input v-model="draft.decisionGate.skipWithoutSubtitle" type="checkbox" />
                  <span>无字幕视频自动跳过</span>
                </label>
                <label class="emp-check-row">
                  <input v-model="draft.decisionGate.retryOnSkip" type="checkbox" />
                  <span>跳过后继续扫描下一条</span>
                </label>
              </template>

              <div class="emp-field">
                <label>提示词设置 (System Prompt)</label>
                <textarea v-model="draft.prompt.systemPrompt" rows="4" />
              </div>
              <div class="emp-field">
                <label>输出模板</label>
                <textarea v-model="draft.prompt.reportTemplate" rows="3" class="mono" />
              </div>

              <div class="emp-field">
                <label>能力权限 (Skills)</label>
                <div class="emp-skill-list">
                  <label v-for="sk in AVAILABLE_EMPLOYEE_SKILLS" :key="sk.id" class="emp-skill-item">
                    <input
                      type="checkbox"
                      :checked="draft.skills.includes(sk.id)"
                      @change="toggleSkill(sk.id)"
                    />
                    <div>
                      <strong>{{ sk.name }}</strong>
                      <small>{{ sk.description }}</small>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </details>
        </div>

        <footer class="emp-drawer-foot">
          <button type="button" class="emp-pill-btn danger-text" @click="removeEmployee(draft)">删除</button>
          <div class="emp-drawer-foot-right">
            <button type="button" class="emp-pill-btn subtle" @click="exportEmployee(draft)">导出</button>
            <button type="button" class="emp-pill-btn primary" :disabled="saving" @click="saveDraft">
              {{ saving ? '保存中…' : '保存配置' }}
            </button>
          </div>
        </footer>
      </aside>
    </div>
    <LivePeekModal
      v-if="peekModal.open"
      :mode="peekModal.mode"
      :employee-id="peekModal.employeeId"
      :employee-name="peekModal.employeeName"
      :replay-frames="peekModal.replayFrames"
      :running="Boolean(busyId)"
      :backend-stale="backendStale"
      @close="peekModal.open = false"
      @run-now="id => { const target = employees.find(e => e.id === id); if (target) void runOneNow(target); }"
      @reload-extension="reloadExtensionWorker"
    />
    <OrganizerPeekModal
      v-if="organizerModal.open"
      :employee-id="organizerModal.employeeId"
      :employee-name="organizerModal.employeeName"
      :latest-run="activeOrganizerRun"
      :running="busyId === organizerModal.employeeId"
      :generation-error="organizerGenerationError"
      :backend-stale="backendStale"
      @close="organizerModal.open = false"
      @run-now="id => { const target = employees.find(e => e.id === id); if (target) void runOneNow(target); }"
      @updated="void refresh()"
      @reload-extension="reloadExtensionWorker"
    />
    <GitHubOrganizerModal
      v-if="githubOrganizerModal.open"
      :employee-id="githubOrganizerModal.employeeId"
      :employee-name="githubOrganizerModal.employeeName"
      :latest-run="activeGitHubOrganizerRun"
      :running="busyId === githubOrganizerModal.employeeId"
      :generation-error="githubOrganizerGenerationError"
      :backend-stale="backendStale"
      @close="githubOrganizerModal.open = false"
      @run-now="id => { const target = employees.find(e => e.id === id); if (target) void runOneNow(target); }"
      @updated="void refresh()"
      @reload-extension="reloadExtensionWorker"
    />
    <SiteFinderModal
      v-if="siteFinderModal.open"
      :employee-id="siteFinderModal.employeeId"
      :employee-name="siteFinderModal.employeeName"
      :recent-runs="runs"
      @close="siteFinderModal.open = false"
      @updated="void refresh()"
    />
  </section>
</template>

<style scoped src="./employees-panel.css"></style>
