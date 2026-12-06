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
  busyId.value = emp.id;
  errorText.value = '';
  if (isOrg) organizerGenerationError.value = '';
  notice.value = isOrg
    ? `「${emp.name}」正在盘点桌面分类与书签，生成待审批提案…`
    : `「${emp.name}」正在抓取并分拣 1 条视频…`;
  if (isOrg) {
    openOrganizerModal(emp);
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
    }
    if (drawerOpen.value && draft.value?.id === emp.id) {
      const updated = employees.value.find(e => e.id === emp.id);
      if (updated) draft.value = JSON.parse(JSON.stringify(updated));
    }
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : '试跑执行失败。';
    if (isOrg) organizerGenerationError.value = errorText.value;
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

function sourceLabel(emp: DigitalEmployee): string {
  if (emp.source.kind === 'workspace-organizer') return '桌面分类 + 书签';
  if (emp.source.kind === 'site-finder') return '记忆找站 · 书签检索';
  if (emp.source.kind === 'bili-history') return '播放历史';
  if (emp.source.kind === 'bili-fav') return emp.source.folderTitle || '指定收藏夹';
  return '稍后再看';
}

function organizerRunStats(employeeId: string): { pending: number; applied: number } {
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
        <span class="emp-stats-pill">巡检中 {{ enabledCount }} / {{ employees.length }} · 今日处理 {{ todayTotalCount }} 条</span>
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
        <button type="button" class="emp-pill-btn subtle" @click="triggerImport">
          <AppIcon name="upload" :size="14" />
          <span>导入员工</span>
        </button>
        <input ref="importFileInput" type="file" accept=".json" style="display:none" @change="onImportFile" />
        <button type="button" class="emp-pill-btn primary" @click="createNewEmployee">
          <AppIcon name="plus" :size="14" />
          <span>新建员工</span>
        </button>
      </div>
    </header>

    <div class="emp-body">
      <div class="emp-main">
        <div v-if="backendStale" class="emp-banner stale" role="alert">
          <span>检测到扩展后台服务脚本尚未更新（仅刷新了页面），实况窥屏与自动重试需重启后台服务后生效。</span>
          <button type="button" class="emp-mini-btn" @click="reloadExtensionWorker">🔄 立即热重载扩展</button>
        </div>

        <div v-if="loading && !employees.length" class="emp-empty">正在加载数字员工…</div>

        <div v-else-if="!employees.length" class="emp-empty">
          <h3>还没有数字员工</h3>
          <p>创建一个驻留后台的员工，或导入他人分享的 <code>.tab-agent.json</code> 员工包。</p>
          <button type="button" class="emp-pill-btn primary" @click="createNewEmployee">新建第一个员工</button>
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
              <button
                type="button"
                class="emp-switch"
                :class="{ on: emp.enabled }"
                role="switch"
                :aria-checked="emp.enabled"
                :aria-label="`${emp.name}后台巡检`"
                :title="emp.enabled ? '已启用后台巡检（点击暂停）' : emp.source.kind === 'workspace-organizer' ? '开启后台巡检：按间隔将网站和书签样本交给配置的模型生成待审批提案' : '已暂停（点击开启后台自动巡检）'"
                :disabled="busyId === emp.id"
                @click.stop="togglePatrol(emp)"
              >
                <span class="emp-switch-knob"></span>
              </button>
            </div>

            <p class="emp-card-desc">{{ emp.description || '按自定义规则与 Skills 自动分拣处理数据。' }}</p>

            <div class="emp-card-chips">
              <span class="emp-chip sky">{{ sourceLabel(emp) }}</span>
              <span class="emp-chip neutral" :title="resolveEmployeeModel(emp.runtime) || undefined">{{ formatEmployeeEngineChip(emp) }}</span>
              <span class="emp-chip neutral">{{ emp.skills.length }} Skills</span>
            </div>

            <div v-if="emp.lastError" class="emp-card-err" :title="emp.lastError">异常：{{ emp.lastError }}</div>

            <div class="emp-card-foot" @click.stop>
              <div class="emp-card-stat">
                <i class="emp-dot" :class="{ on: emp.enabled, err: Boolean(emp.lastError) }"></i>
                <span v-if="emp.source.kind === 'workspace-organizer'">
                  提案 {{ organizerRunStats(emp.id).pending }} 待批 / {{ organizerRunStats(emp.id).applied }} 已生效
                </span>
                <span v-else-if="emp.source.kind === 'site-finder'">
                  累计找站 {{ runs.filter(r => r.employeeId === emp.id && r.kind === 'site-finder').length }} 次
                </span>
                <span v-else>今日 {{ employeeTodayStats(emp.id).analyzed }} 精读 / {{ employeeTodayStats(emp.id).skipped }} 跳过</span>
              </div>
              <div class="emp-card-btns">
                <button
                  v-if="emp.source.kind === 'site-finder'"
                  type="button"
                  class="emp-mini-btn"
                  @click="openSiteFinder(emp)"
                >
                  🔍 输入描述找站
                </button>
                <template v-else>
                  <button
                    type="button"
                    class="emp-mini-btn"
                    :disabled="Boolean(busyId)"
                    :title="emp.source.kind === 'workspace-organizer' ? '只读盘点桌面分类与书签并生成提案' : '立即抓取 1 条未处理视频试跑'"
                    @click="runOneNow(emp)"
                  >
                    {{ busyId === emp.id ? '运行中…' : (emp.source.kind === 'workspace-organizer' ? '生成提案' : '试跑 1 条') }}
                  </button>
                  <button
                    type="button"
                    class="emp-mini-btn ghost"
                    :title="emp.source.kind === 'workspace-organizer' ? '打开整理预览与逐条审批清单' : '打开仿真实况窥屏窗口'"
                    @click="openLivePeek(emp)"
                  >
                    {{ emp.source.kind === 'workspace-organizer' ? '预览审批' : '窥屏' }}
                  </button>
                </template>
                <button type="button" class="emp-mini-btn ghost" title="导出脱敏员工包分享给别人" @click="exportEmployee(emp)">导出</button>
                <button type="button" class="emp-mini-btn ghost" title="编辑配置与查看运行记录" @click="openEmployeeDrawer(emp, 'runtime')">配置</button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <!-- 右侧无模态员工配置与运行流水抽屉 -->
      <aside v-if="drawerOpen && draft" class="emp-drawer" :class="drawerGlass.class" :style="drawerGlass.style" aria-label="编辑数字员工">
        <header class="emp-drawer-head">
          <div class="emp-drawer-title-wrap">
            <h3>{{ draft.name || '未命名员工' }}</h3>
            <small>最近运行：{{ formatShortTime(draft.lastRunAt) }}</small>
          </div>
          <button type="button" class="emp-close-btn" aria-label="关闭抽屉" @click="closeDrawer">×</button>
        </header>

        <nav class="emp-drawer-tabs" role="tablist">
          <button type="button" :class="{ active: drawerTab === 'runtime' }" @click="drawerTab = 'runtime'">基础与来源</button>
          <button type="button" :class="{ active: drawerTab === 'skills' }" @click="drawerTab = 'skills'">规则与 Skills</button>
          <button type="button" :class="{ active: drawerTab === 'prompts' }" @click="drawerTab = 'prompts'">提示词设置</button>
          <button type="button" :class="{ active: drawerTab === 'logs' }" @click="drawerTab = 'logs'">运行记录 ({{ runsForEmployee(draft.id).length }})</button>
        </nav>

        <div class="emp-drawer-body">
          <!-- Tab 1: 基础与来源 -->
          <template v-if="drawerTab === 'runtime'">
            <div class="emp-field">
              <label>员工名称</label>
              <input v-model="draft.name" type="text" maxlength="48" placeholder="例如：B站分拣研究员" />
            </div>
            <div class="emp-field">
              <label>定位标签</label>
              <input v-model="draft.role" type="text" maxlength="64" placeholder="例如：后台静默分拣 · 精读沉淀" />
            </div>
            <div class="emp-field">
              <label>职责简述</label>
              <textarea v-model="draft.description" rows="2" maxlength="240" />
            </div>

            <div class="emp-row-2">
              <div class="emp-field">
                <label>工作数据源</label>
                <CustomSelect
                  v-model="draft.source.kind"
                  :options="[
                    { value: 'workspace-organizer', label: '桌面分类 + 浏览器书签（整理审批）' },
                    { value: 'site-finder', label: '记忆找站（模糊检索书签与分类 + 推荐入口）' },
                    { value: 'bili-toview', label: '稍后再看' },
                    { value: 'bili-fav', label: '指定 B 站收藏夹' },
                    { value: 'bili-history', label: '播放历史' },
                  ]"
                />
              </div>
              <div class="emp-field">
                <label>精读分析引擎</label>
                <CustomSelect
                  v-model="draft.runtime.analyzer"
                  :options="[
                    { value: 'deepseek', label: byokConfig?.configured ? `${apiProviderLabel} (API)` : 'API 模型服务' },
                    { value: 'native-pi', label: '本机 Pi Agent' },
                  ]"
                  @change="onAnalyzerChange"
                />
              </div>
            </div>

            <div v-if="draft.source.kind === 'bili-fav'" class="emp-field">
              <div class="emp-label-inline">
                <label>选择收藏夹（导出分享时自动脱敏）</label>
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

            <p v-if="draft.source.kind === 'workspace-organizer'" class="emp-field">整理专员采用「提案 preview + 右侧逐条点击生效」模式，不自动改动任何数据。</p>
            <div class="emp-row-3">
              <div class="emp-field">
                <label>巡检间隔 (分)</label>
                <input v-model.number="draft.schedulePolicy.intervalMinutes" type="number" min="5" max="1440" />
              </div>
              <div class="emp-field">
                <label>{{ draft.source.kind === 'workspace-organizer' ? '每日提案上限' : '每日上限 (条)' }}</label>
                <input v-model.number="draft.schedulePolicy.dailyLimit" type="number" min="1" max="50" />
              </div>
              <div v-if="draft.source.kind !== 'workspace-organizer'" class="emp-field">
                <label>每次扫前 N 条</label>
                <input v-model.number="draft.schedulePolicy.maxFetchItems" type="number" min="1" max="40" />
              </div>
            </div>

            <label class="emp-check-row">
              <input v-model="draft.enabled" type="checkbox" />
              <span>{{ draft.source.kind === 'workspace-organizer' ? '启用后台巡检（用配置的模型生成提案，审批后才修改）' : '启用后台自动巡检（每次仅温柔处理 1 条未读视频，不主动弹窗打扰）' }}</span>
            </label>
          </template>

          <!-- Tab 2: 判断规则与 Skills -->
          <template v-else-if="drawerTab === 'skills'">
            <div class="emp-field">
              <div class="emp-label-inline">
                <label>精读最低分阈值（≥ {{ draft.decisionGate.minScore.toFixed(2) }}）</label>
              </div>
              <input v-model.number="draft.decisionGate.minScore" type="range" min="0" max="1" step="0.05" />
            </div>

            <div class="emp-field">
              <label>分类标签选项（逗号隔开，同时作为资料库文章分类）</label>
              <input v-model="categoriesInput" type="text" placeholder="AI 与 Agent, 工程与效率, 行业洞察, 娱乐/低信息跳过" />
            </div>

            <div class="emp-field">
              <label>命中后直接跳过的分类（逗号隔开）</label>
              <input v-model="skipCategoriesInput" type="text" placeholder="娱乐/低信息跳过" />
            </div>

            <label class="emp-check-row">
              <input v-model="draft.decisionGate.skipWithoutSubtitle" type="checkbox" />
              <span>无字幕视频自动跳过（避免无根据编造内容，节省 Token）</span>
            </label>

            <label class="emp-check-row">
              <input v-model="draft.decisionGate.retryOnSkip" type="checkbox" />
              <span>跳过的任务自动重来一轮（继续抓取下一条候选视频，默认打开）</span>
            </label>

            <div class="emp-field">
              <label>员工挂载 Skills 能力权限</label>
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

            <div class="emp-field">
              <label>自定义 Skill 补充规则（随员工包导出分享）</label>
              <textarea
                v-model="draft.customSkillInstructions"
                rows="3"
                placeholder="例如：如果视频提到 GitHub 开源项目，必须在总结末尾单独列出仓库要点。"
              />
            </div>
          </template>

          <!-- Tab 3: 提示词设置 -->
          <template v-else-if="drawerTab === 'prompts'">
            <div class="emp-field">
              <label>员工核心提示词 (System Prompt)</label>
              <textarea v-model="draft.prompt.systemPrompt" rows="6" />
            </div>
            <div class="emp-field">
              <label>沉淀笔记输出模板 (Markdown)</label>
              <textarea v-model="draft.prompt.reportTemplate" rows="6" class="mono" />
            </div>
          </template>

          <!-- Tab 4: 运行记录 -->
          <EmployeeRunLogsTab
            v-else
            :is-organizer="draft.source.kind === 'workspace-organizer'"
            :runs="runsForEmployee(draft.id)"
            @clear="clearRunLogs(draft.id)"
            @replay="r => openReplayPeek(r, draft?.name)"
            @open-library="emit('openLibrary')"
          />
        </div>

        <footer class="emp-drawer-foot">
          <button type="button" class="emp-pill-btn danger-text" @click="removeEmployee(draft)">删除</button>
          <div class="emp-drawer-foot-right">
            <button type="button" class="emp-pill-btn subtle" @click="exportEmployee(draft)">导出分享</button>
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
