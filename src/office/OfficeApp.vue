<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue';
import AppButton from '../sdk/ui/AppButton.vue';
import AppIcon from '../components/AppIcon.vue';
import { readExtensionStorage, writeExtensionStorage, watchLocalStorageKeys } from '../core/storage-repo';
import { normalizeSystemTheme } from '../theme/system-theme';
import { OfficeSession, type OfficeSessionState } from './session';
import { createOfficeRepository, scopedOfficeStorage } from './repository';
import { OFFICE_DOCUMENTS_KEY, OFFICE_SDK_VERSION, type OfficeDocument } from './schema';
import { UniverOfficeEditor } from './univer-editor';
import { workbookToCsv } from './csv';
import { sheetFiles, previewSheetFile, exportValues, type SheetPreview } from './file-io';
import { documentPreviewFiles } from './document-preview-router';
import type { DocPreviewResult } from './ooxml-preview.worker';
import { createFileReferenceRepository } from '../services/file-references';
import {
  createLocalVersionHistoryRepository,
  createUnifiedTrashRepository,
  TrashConflictError,
  type RestoreResolution,
  type TrashRecord,
  type VersionRevision,
} from '../services/trash-and-history';
import { queryFileCatalog } from '../services/file-catalog';
import { createModuleCapabilityBroker, createModuleLifecycleController, createScopedModuleStorage } from '../sdk/modules';

const lifetime = new AbortController();
const pending = shallowRef<SheetPreview | null>(null);
const docPreview = shallowRef<DocPreviewResult | null>(null);

const MODULE_KEY = 'logicweaver_installed_dock_modules';
const ACTIVE_KEY = 'officeActiveDocumentV1'; // local-only presentation preference, never a document identity/backup field.
const isEmbedded = typeof window !== 'undefined' && window.location.hash === '#embedded';
const canvas = ref<HTMLElement | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const docPreviewInput = ref<HTMLInputElement | null>(null);
const enabled = ref(false), ready = ref(false), actionBusy = ref(false), paused = ref(false);
const importing = ref(false), helpOpen = ref(false), preserveFormulas = ref(false);
const drawerOpen = ref(false), drawerTab = ref<'history' | 'trash'>('history'), copiedMarkdown = ref(false);
const revisions = shallowRef<readonly VersionRevision<OfficeDocument>[]>([]);
const trashItems = shallowRef<readonly TrashRecord<OfficeDocument>[]>([]);
const deleteImpactWarning = ref('');
const historyQuotaWarning = ref('');
const trashConflictId = ref('');
const sidebarSearch = ref('');
const state = shallowRef<OfficeSessionState>({ documents: [], current: null, name: '', dirty: false, saving: false, loading: false, conflict: false, error: '' });
const busy = computed(() => actionBusy.value || state.value.loading);
const status = computed(() => state.value.error ? '操作受阻，请查看提示' : importing.value ? '正在解析文件…' : busy.value ? '加载中…' : state.value.saving ? '正在保存…' : state.value.dirty ? '有未保存草稿' : state.value.current ? '已保存到本机' : '尚无表格');
const documents = computed(() => {
  const entries = queryFileCatalog(
    state.value.documents.map(doc => ({ module: 'office', id: doc.id, title: doc.name, updatedAt: doc.updatedAt })),
    { query: sidebarSearch.value, sortBy: 'updatedAt', sortOrder: 'desc' }
  );
  const byId = new Map(state.value.documents.map(doc => [doc.id, doc]));
  return entries.map(entry => byId.get(entry.id)!).filter(Boolean);
});
let drainingDraft = false, installationVersion = 0;
const officeCapabilityBroker = createModuleCapabilityBroker(
  {
    id: 'office',
    settingsKeys: [OFFICE_DOCUMENTS_KEY, ACTIVE_KEY],
    sharedReadKeys: [MODULE_KEY, 'theme'],
    capabilities: ['storage:own-keys', 'storage:shared-read', 'worker:compute', 'sync:registered'],
  },
  { isEnabled: () => !disposed && enabled.value }
);
const officeScopedStorage = createScopedModuleStorage(officeCapabilityBroker, {
  read: keys => readExtensionStorage(keys as string[]),
  write: values => writeExtensionStorage(values),
});
// Only an already-open draft can finish its final save after opt-out. This
// broker cannot authorize imports, workers, shared reads or preference writes.
const draftStorage = createScopedModuleStorage(createModuleCapabilityBroker(
  { id: 'office', settingsKeys: [OFFICE_DOCUMENTS_KEY], capabilities: ['storage:own-keys'] },
  { isEnabled: () => !disposed && (enabled.value || drainingDraft) }
), { read: keys => readExtensionStorage(keys as string[]), write: values => writeExtensionStorage(values) });
const trashRepo = createUnifiedTrashRepository<OfficeDocument>();
const historyRepo = createLocalVersionHistoryRepository<OfficeDocument>(undefined, { maxPerDocument: 15 });
const refRepo = createFileReferenceRepository();
let editor: UniverOfficeEditor | undefined, session: OfficeSession | undefined;
let unwatch: (() => void) | undefined;
let importAbort: AbortController | null = null;
let disposed = false, initialized = false, lastDocumentId = '', preferredId: string | undefined;
let parentVisible = true;
let actions = Promise.resolve();
const confirmAction = ref<'delete' | 'reload' | ''>('');

function applyTheme(rawTheme: unknown) {
  const theme = normalizeSystemTheme(rawTheme);
  document.documentElement.dataset.theme = theme;
  editor?.setDarkMode(theme === 'dark');
}
function onStorageChange(event: StorageEvent) {
  if (event.storageArea === localStorage && event.key === 'theme' && event.newValue) {
    applyTheme(event.newValue);
  }
}
function sendStatus() {
  if (window.parent !== window) window.parent.postMessage({ type: 'tab-project:office-status', dirty: state.value.dirty || Boolean(editor?.isEditing()), saving: state.value.saving, loading: busy.value }, window.location.origin);
}
function updateState() {
  if (!session || disposed) return;
  state.value = { ...session.state, documents: [...session.state.documents] };
  const id = state.value.current?.id;
  if (id && id !== lastDocumentId) {
    lastDocumentId = id;
    void officeScopedStorage.write({ [ACTIVE_KEY]: id }).catch(() => {});
  }
  sendStatus();
}
function run(operation: () => Promise<void> | void) {
  actions = actions.then(async () => {
    if (disposed) return;
    actionBusy.value = true; sendStatus();
    try { await operation(); }
    catch (error) { session?.report(error); }
    finally { actionBusy.value = false; updateState(); }
  });
  return actions;
}
async function refreshLifecycleDrawer() {
  if (!enabled.value || disposed) return;
  try {
    const [allTrash, currentRevs] = await Promise.all([
      trashRepo.list(),
      state.value.current ? historyRepo.list({ module: 'office', id: state.value.current.id }) : Promise.resolve([]),
    ]);
    if (disposed) return;
    trashItems.value = allTrash.filter(item => item.origin.module === 'office');
    revisions.value = currentRevs;
  } catch {}
}
async function toggleDrawer(tab?: 'history' | 'trash') {
  if (tab && (!drawerOpen.value || drawerTab.value !== tab)) {
    drawerTab.value = tab;
    drawerOpen.value = true;
    await refreshLifecycleDrawer();
    return;
  }
  drawerOpen.value = !drawerOpen.value;
  if (drawerOpen.value) await refreshLifecycleDrawer();
}
const editorLifecycle = createModuleLifecycleController('office', {
  canOpen: () => !disposed && enabled.value && parentVisible && !document.hidden,
  canUnmount: () => !state.value.dirty && !state.value.saving && !editor?.isEditing(),
  async loadView() {
    if (!session) throw new Error('表格会话未就绪');
    if (!initialized) {
      const values = await officeScopedStorage.read(ACTIVE_KEY);
      const requested = new URLSearchParams(location.search).get('document');
      preferredId = requested || (typeof values[ACTIVE_KEY] === 'string' ? values[ACTIVE_KEY] : undefined);
      await session.init(preferredId);
      initialized = true;
    } else if (paused.value) await session.reloadLatest();
  },
  onShow() { paused.value = false; },
  dispose() { editor?.dispose(); paused.value = true; }
});
async function pause() {
  if (!session || !editor || paused.value) return;
  session.setSuspended(true);
  drainingDraft = !enabled.value && Boolean(state.value.current);
  try {
    await session.flush(); // Do not time out a write already in progress.
    const result = await editorLifecycle.quit();
    if (!result.unmounted) throw new Error(result.reason);
  } finally { drainingDraft = false; }
}
async function resume() {
  if (!session || !enabled.value || !parentVisible || document.hidden) return;
  session.setSuspended(false);
  if (!await editorLifecycle.open()) {
    if (editorLifecycle.error) throw new Error(editorLifecycle.error);
    return;
  }
  if (drawerOpen.value) void refreshLifecycleDrawer();
}
function select(id: string) {
  confirmAction.value = '';
  deleteImpactWarning.value = '';
  void run(async () => {
    await resume();
    await session?.select(id);
    if (drawerOpen.value) await refreshLifecycleDrawer();
  });
}
function rename(event: Event) { session?.rename((event.target as HTMLInputElement).value); }
function onEditorInput(event: Event) {
  if (enabled.value && (event.target as HTMLElement)?.closest?.('.office-canvas, .univer-theme')) session?.markChanged();
}
function beforeUnload(event: BeforeUnloadEvent) {
  if (state.value.dirty || state.value.saving || editor?.isEditing()) { event.preventDefault(); event.returnValue = ''; }
}
function visibility() { void run(() => document.hidden ? pause() : resume()); }
function parentMessage(event: MessageEvent) {
  if (event.source !== window.parent || event.origin !== window.location.origin || event.data?.type !== 'tab-project:office-visibility' || typeof event.data.visible !== 'boolean') return;
  parentVisible = event.data.visible;
  void run(() => parentVisible ? resume() : pause());
}
function save() { void run(() => session?.flush()); }
function newDocument() { confirmAction.value = ''; deleteImpactWarning.value = ''; void run(async () => { await resume(); await session?.create(); }); }
function saveCopy() { confirmAction.value = ''; deleteImpactWarning.value = ''; void run(async () => { await session?.saveCopy(); paused.value = false; }); }
async function confirm(kind: 'delete' | 'reload') {
  if (confirmAction.value !== kind) {
    confirmAction.value = kind;
    deleteImpactWarning.value = '';
    if (kind === 'delete' && state.value.current) {
      try {
        const impact = await refRepo.analyzeDeleteImpact({ module: 'office', id: state.value.current.id });
        if (!impact.safeToDeleteDirectly) {
          deleteImpactWarning.value = `仍有 ${impact.referencedBy.length} 处跨模块引用；删除后表格会移入统一回收站，原引用不会自动清理。`;
        }
      } catch {}
    }
    return;
  }
  confirmAction.value = '';
  deleteImpactWarning.value = '';
  void run(async () => {
    if (kind === 'delete') await session?.removeCurrent();
    else await session?.reloadLatest();
    paused.value = false;
    if (drawerOpen.value) await refreshLifecycleDrawer();
  });
}
function dismissError() {
  confirmAction.value = '';
  session?.clearError();
}
function cancelPending() {
  pending.value = null;
}
function cancelImport() {
  importAbort?.abort();
}
function download(content: BlobPart, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function exportJson() {
  void run(async () => {
    const current = state.value.current;
    if (!current || !editor) return;
    if (!paused.value) await editor.commitEditing();
    const name = state.value.name.trim() || current.name;
    const data = { ...(paused.value ? current.data : editor.snapshot()), id: current.id, name };
    // Recovery export deliberately does not reject a draft that grew beyond the local storage guardrail.
    download(JSON.stringify({ format: 'tab-project-sheet', version: 1, sdkVersion: OFFICE_SDK_VERSION, exportedAt: new Date().toISOString(), document: { ...current, name, data } }, null, 2), `${name}.tab-sheet.json`, 'application/json');
  });
}
function exportCsv() {
  void run(async () => {
    if (!state.value.current || !editor) return;
    await editor.waitForCalculation();
    download(workbookToCsv(editor.snapshot(), editor.activeSheetId()), `${state.value.name || '工作表'}.csv`, 'text/csv;charset=utf-8');
  });
}
async function runWithImportAbort<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
  importAbort?.abort();
  const controller = new AbortController();
  const onLifetimeAbort = () => controller.abort(lifetime.signal.reason);
  lifetime.signal.addEventListener('abort', onLifetimeAbort, { once: true });
  importAbort = controller;
  importing.value = true;
  try {
    await officeCapabilityBroker.assertCapability('worker:compute');
    const res = await task(controller.signal);
    if (!enabled.value || disposed || controller.signal.aborted) return null;
    return res;
  } catch (error) {
    if ((error as { name?: string })?.name === 'AbortError') return null;
    throw error;
  } finally {
    lifetime.signal.removeEventListener('abort', onLifetimeAbort);
    if (importAbort === controller) importAbort = null;
    importing.value = false;
  }
}
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement, file = input.files?.[0];
  input.value = '';
  if (!file || !enabled.value) return;
  await run(async () => {
    pending.value = null;
    const preview = await runWithImportAbort(signal => previewSheetFile(file, signal, { preserveFormulas: preserveFormulas.value }));
    if (!preview) return;
    if (preview.formulas !== undefined) { pending.value = preview; return; }
    await resume();
    await session?.create(preview.data.name, preview.data);
  });
}
async function previewOfficeDocument(event: Event) {
  const input = event.target as HTMLInputElement, file = input.files?.[0];
  input.value = '';
  if (!file || !enabled.value) return;
  await run(async () => {
    const preview = await runWithImportAbort(signal => documentPreviewFiles.preview(file, signal));
    if (preview) {
      copiedMarkdown.value = false;
      docPreview.value = preview;
    }
  });
}
async function copyPreviewMarkdown() {
  if (!docPreview.value) return;
  try {
    await navigator.clipboard.writeText(docPreview.value.markdown);
    copiedMarkdown.value = true;
    setTimeout(() => { copiedMarkdown.value = false; }, 1800);
  } catch {}
}
function acceptPreview() {
  void run(async () => {
    const preview = pending.value;
    if (!preview || !enabled.value) return;
    await resume();
    if (disposed || !enabled.value || pending.value !== preview) return;
    await session?.create(preview.data.name, preview.data);
    pending.value = null;
  });
}
function rollbackRevision(revisionId: string) {
  void run(async () => {
    const current = state.value.current;
    if (!current || !session || !enabled.value) return;
    await resume();
    const { restoredSnapshot, quotaWarning } = await historyRepo.rollbackTo({ module: 'office', id: current.id }, revisionId, current);
    if (quotaWarning) historyQuotaWarning.value = quotaWarning;
    await session.replaceCurrentData(restoredSnapshot.name, restoredSnapshot.data);
    await refreshLifecycleDrawer();
  });
}
function deleteHistoryRevision(revisionId: string) {
  void run(async () => {
    const current = state.value.current;
    if (!current) return;
    await historyRepo.removeRevision({ module: 'office', id: current.id }, revisionId);
    historyQuotaWarning.value = '';
    await refreshLifecycleDrawer();
  });
}
function clearDocumentHistory() {
  void run(async () => {
    const current = state.value.current;
    if (!current) return;
    await historyRepo.clearDocument({ module: 'office', id: current.id });
    historyQuotaWarning.value = '';
    await refreshLifecycleDrawer();
  });
}
function restoreTrashRecord(trashId: string, resolution?: RestoreResolution) {
  void run(async () => {
    if (!session || !enabled.value) return;
    await resume();
    try {
      await trashRepo.restoreTransactional(trashId, {
        activeExists: origin => state.value.documents.some(doc => doc.id === origin.id),
        onConflict: resolution,
        async commitTarget({ origin, snapshot, replacedExisting }) {
          const nextName = replacedExisting || origin.id === snapshot.id
            ? snapshot.name
            : `${snapshot.name.slice(0, 110)}（已恢复）`;
          await session!.restoreSnapshot(nextName, snapshot.data, {
            id: origin.id,
            replaceExisting: replacedExisting,
          });
        },
      });
      trashConflictId.value = '';
    } catch (error) {
      if (error instanceof TrashConflictError || (error as { code?: string })?.code === 'trash-conflict') {
        trashConflictId.value = trashId;
      }
      throw error;
    } finally {
      await refreshLifecycleDrawer();
    }
  });
}
function purgeTrashRecord(trashId: string) {
  void run(async () => {
    await trashRepo.purge(trashId);
    if (trashConflictId.value === trashId) trashConflictId.value = '';
    await refreshLifecycleDrawer();
  });
}
function exportXlsx() {
  void run(async () => {
    if (!editor || !enabled.value || !state.value.current) return;
    await editor.waitForCalculation();
    const name = state.value.name;
    await officeCapabilityBroker.assertCapability('worker:compute');
    const bytes = await exportValues(editor.snapshot(), lifetime.signal);
    if (!disposed && enabled.value) download(bytes, `${name}.values.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  });
}
function openSettings() { window.open(new URL('options.html', location.href).href, '_blank', 'noopener'); }
function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); save(); }
}
function formatTime(ts: number): string {
  try { return new Date(ts).toLocaleString(); } catch { return String(ts); }
}
onMounted(async () => {
  if (!canvas.value) return;
  const initialTheme = normalizeSystemTheme(document.documentElement.dataset.theme || localStorage.getItem('theme'));
  document.documentElement.dataset.theme = initialTheme;
  editor = new UniverOfficeEditor(canvas.value, initialTheme === 'dark');
  session = new OfficeSession(createOfficeRepository(scopedOfficeStorage(draftStorage)), editor, updateState, {
    async onSaved(doc) {
      const res = await historyRepo.recordWithReport({ module: 'office', id: doc.id }, doc, { reason: 'autosave' });
      if (res.quotaWarning) historyQuotaWarning.value = res.quotaWarning;
      if (drawerOpen.value) void refreshLifecycleDrawer();
    },
    async onBeforeRemove(doc) {
      const res = await historyRepo.recordWithReport({ module: 'office', id: doc.id }, doc, { reason: 'milestone', pinned: true });
      if (res.quotaWarning) historyQuotaWarning.value = res.quotaWarning;
      await trashRepo.moveToTrash({ module: 'office', id: doc.id }, doc.name, doc);
    },
  });
  window.addEventListener('message', parentMessage);
  window.addEventListener('beforeunload', beforeUnload);
  window.addEventListener('keydown', onKeydown, true);
  window.addEventListener('storage', onStorageChange);
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('input', onEditorInput, true);
  unwatch = watchLocalStorageKeys([MODULE_KEY, OFFICE_DOCUMENTS_KEY, 'theme'], changes => {
    if (changes.theme?.newValue !== undefined) {
      applyTheme(changes.theme.newValue);
    }
    if (changes[MODULE_KEY]) {
      installationVersion++;
      const ids = changes[MODULE_KEY].newValue;
      enabled.value = Array.isArray(ids) && ids.includes('office');
      if (!enabled.value) {
        pending.value = null;
        docPreview.value = null;
        confirmAction.value = '';
        deleteImpactWarning.value = '';
        importAbort?.abort();
      }
      void run(() => enabled.value ? resume() : pause());
    }
    if (enabled.value && changes[OFFICE_DOCUMENTS_KEY]) void session?.refreshExternal().catch(error => session?.report(error));
  });
  try {
    // Bootstrap only the host's installation and theme flags, never private document keys.
    const version = installationVersion;
    const values = await readExtensionStorage([MODULE_KEY, 'theme']);
    if (disposed) return;
    if (version === installationVersion) enabled.value = Array.isArray(values[MODULE_KEY]) && (values[MODULE_KEY] as string[]).includes('office');
    if (values.theme !== undefined && values.theme !== null && values.theme !== '') {
      applyTheme(values.theme);
    } else {
      applyTheme(document.documentElement.dataset.theme || localStorage.getItem('theme'));
    }
    ready.value = true;
    await run(() => resume());
  } catch (error) { ready.value = true; session.report(error); }
  updateState();
});
onBeforeUnmount(() => {
  importAbort?.abort();
  lifetime.abort();
  disposed = true; unwatch?.(); session?.dispose();
  window.removeEventListener('message', parentMessage);
  window.removeEventListener('beforeunload', beforeUnload);
  window.removeEventListener('keydown', onKeydown, true);
  window.removeEventListener('storage', onStorageChange);
  document.removeEventListener('visibilitychange', visibility);
  document.removeEventListener('input', onEditorInput, true);
});
</script>

<template>
  <div class="office-app" :class="{ 'is-embedded': isEmbedded }">
    <header class="office-toolbar">
      <div class="office-heading">
        <div class="office-heading-left">
          <div v-if="!isEmbedded" class="office-brand">
            <AppIcon name="office" :size="18" />
            <strong>表格编辑器</strong>
            <span class="office-experimental">实验性</span>
          </div>
          <span v-if="!isEmbedded" class="office-head-divider" aria-hidden="true" />
          <div class="office-doc-title-wrap">
            <AppIcon name="grid" :size="14" class="office-doc-title-icon" />
            <input class="office-name" :value="state.name" maxlength="120" aria-label="表格名称" placeholder="未命名表格" :disabled="!state.current || !enabled || busy" @input="rename" />
          </div>
          <span class="office-status" :class="{ 'is-dirty': state.dirty, 'is-error': Boolean(state.error), 'is-saved': !state.error && !state.dirty && !busy && !state.saving && Boolean(state.current) }" role="status">{{ status }}</span>
        </div>
        <div class="office-heading-meta">
          <AppButton size="xs" variant="ghost" :active="preserveFormulas" :disabled="!enabled || busy" title="开启后仅保留本地纯计算白名单公式，外链与高风险函数仍降级为缓存值" @click="preserveFormulas = !preserveFormulas">
            <AppIcon name="shield-check" :size="12" />{{ preserveFormulas ? '公式：保留白名单' : '公式：仅导入值' }}
          </AppButton>
          <AppButton size="xs" variant="ghost" :active="helpOpen" :aria-expanded="helpOpen" aria-controls="office-help-panel" @click="helpOpen = !helpOpen">
            <AppIcon name="book-open" :size="12" />
            <span>{{ helpOpen ? '收起说明' : '格式与限制说明' }}</span>
            <AppIcon :name="helpOpen ? 'chevron-down' : 'chevron-right'" :size="11" />
          </AppButton>
        </div>
      </div>

      <div class="office-tools">
        <div class="office-tool-group">
          <AppButton size="xs" variant="primary" :disabled="!enabled || busy" @click="newDocument"><AppIcon name="plus" :size="13" />新建</AppButton>
          <AppButton size="xs" variant="secondary" :disabled="!state.current || busy || paused" @click="save"><AppIcon name="check" :size="12" />保存</AppButton>
          <AppButton size="xs" variant="ghost" :disabled="!state.current || busy || paused" @click="saveCopy"><AppIcon name="copy" :size="12" />另存副本</AppButton>
        </div>
        <span class="office-tool-divider" aria-hidden="true" />
        <div class="office-tool-group">
          <AppButton size="xs" variant="ghost" :disabled="!enabled || busy" title="导入 XLSX / CSV / JSON 表格" @click="fileInput?.click()"><AppIcon name="upload" :size="12" />导入表格</AppButton>
          <input ref="fileInput" type="file" :accept="sheetFiles.accept" hidden @change="importFile" />
          <AppButton size="xs" variant="ghost" :disabled="!enabled || busy" title="只读预览 Word (.docx) / PPT (.pptx) 文档" @click="docPreviewInput?.click()"><AppIcon name="book-open" :size="12" />预览 Word / PPT</AppButton>
          <input ref="docPreviewInput" type="file" :accept="documentPreviewFiles.accept" hidden @change="previewOfficeDocument" />
        </div>
        <span class="office-tool-divider" aria-hidden="true" />
        <div class="office-tool-group office-tool-group-end">
          <AppButton size="xs" variant="ghost" :disabled="!state.current || busy || paused || !enabled" title="导出全部工作表为 XLSX（仅值）" @click="exportXlsx"><AppIcon name="download" :size="12" />导出 XLSX</AppButton>
          <AppButton size="xs" variant="ghost" :disabled="!state.current || busy || paused" title="导出当前工作表为 CSV（仅值）" @click="exportCsv"><AppIcon name="download" :size="12" />导出 CSV</AppButton>
          <AppButton size="xs" variant="ghost" :disabled="!state.current || busy" title="导出完整 JSON 快照用于备份或抢救" @click="exportJson"><AppIcon name="file-text" :size="12" />JSON 备份</AppButton>
        </div>
      </div>

      <section v-if="helpOpen" id="office-help-panel" class="office-help" aria-label="导入与格式限制说明">
        <div class="office-help-item">
          <strong>导入与容量限制</strong>
          <p>XLSX 上限 8 MiB（ZIP ≤ 512 项、展开 ≤ 24 MiB、≤ 16 张工作表、15 秒超时，拒绝宏/加密/DTD）；CSV/TSV ≤ 2 MiB（≤ 10,000 行、256 列）；JSON 快照 ≤ 6 MiB。本机保存上限：单文档 4 MiB（50,000 行 / 256 列 / 200,000 单元格），整库最多 50 份 / 12 MiB。</p>
        </div>
        <div class="office-help-item">
          <strong>值交换、安全公式与日期序列</strong>
          <p>默认仅导入缓存值；开启「保留白名单」后仅保留本地安全公式并展开共享公式，外链 `[book.xlsx]`、DDE 与网络函数自动降级为缓存值。日期通常转为数字序列值。DOCX/PPTX 仅作只读结构化预览，不写入文档库。</p>
        </div>
        <div class="office-help-item">
          <strong>隐藏数据与缓存公式</strong>
          <p>XLSX 导入和导出均包含隐藏工作表与隐藏行列，导入后隐藏内容将变为可见。含公式单元格默认仅读取原工作簿已保存的缓存结果（可能已过期）；若公式缺少缓存值，导入将被拒绝。</p>
        </div>
        <div class="office-help-item">
          <strong>本机草稿、历史与回收站</strong>
          <p>导入始终新建文档，不覆盖原文件。每次保存自动去重记录本机版本历史（仅留本机）；删除的表格移入统一回收站（30 天 TTL 并纳入 WebDAV 同步，恢复时自动规避 ID 冲突）。</p>
        </div>
      </section>

      <div v-if="pending && enabled" class="office-banner office-confirm" role="alert">
        <div class="office-banner-body">
          <AppIcon name="alert-triangle" :size="16" class="office-banner-icon" />
          <span>
            <strong>{{ pending.data.name }}</strong> · {{ pending.data.sheetOrder.length }} 张表，共 {{ pending.formulas }} 个公式
            <template v-if="(pending.preservedFormulas || 0) > 0">（保留白名单公式 {{ pending.preservedFormulas }} 个，降级为缓存值 {{ pending.downgradedFormulas || 0 }} 个）</template>
            <template v-else>仅取缓存值（可能过期）</template>
            。隐藏内容将变为可见，日期可能显示为数字序列，不保留格式、合并、图片、批注或图表；确认后将作为新文档导入，不覆盖原文件。
            <template v-if="pending.formulaWarnings?.length"> 策略提示：{{ pending.formulaWarnings.join('；') }}。</template>
          </span>
        </div>
        <div class="office-banner-actions">
          <AppButton size="sm" variant="primary" :disabled="busy" @click="acceptPreview">{{ (pending.preservedFormulas || 0) > 0 ? '导入为新文档（保留安全公式）' : '仅导入值为新文档' }}</AppButton>
          <AppButton size="sm" variant="secondary" :disabled="busy" @click="cancelPending">取消</AppButton>
        </div>
      </div>
    </header>

    <div v-if="state.error" class="office-banner office-error" role="alert">
      <div class="office-banner-body">
        <AppIcon name="alert-triangle" :size="16" class="office-banner-icon" />
        <span>{{ state.error }}</span>
      </div>
      <div class="office-banner-actions">
        <AppButton v-if="state.current" size="xs" variant="secondary" :disabled="busy" @click="confirm('reload')">{{ confirmAction === 'reload' ? '确认丢弃当前草稿并载入最新' : '载入最新（先备份草稿）' }}</AppButton>
        <AppButton v-if="confirmAction === 'reload'" size="xs" variant="secondary" @click="confirmAction = ''">取消</AppButton>
        <AppButton v-if="!state.conflict" size="xs" variant="ghost" @click="dismissError">关闭提示</AppButton>
      </div>
    </div>

    <div class="office-workspace">
      <aside class="office-sidebar">
        <div class="office-sidebar-head">
          <div class="office-library-title"><span>本机文档</span><span class="office-doc-count">{{ documents.length }}/50</span></div>
          <input v-model="sidebarSearch" class="office-sidebar-search" type="search" placeholder="筛选文档标题…" aria-label="筛选本机文档" :disabled="!enabled" />
        </div>
        <div class="office-document-list">
          <button v-for="doc in documents" :key="doc.id" type="button" class="office-document" :class="{ selected: doc.id === state.current?.id }" :disabled="!enabled || busy" :title="doc.name" @click="select(doc.id)"><AppIcon name="grid" :size="13" /><span>{{ doc.name }}</span></button>
        </div>
        <div class="office-sidebar-foot">
          <div class="office-library-actions">
            <AppButton size="xs" variant="ghost" :active="drawerOpen" :disabled="!enabled || busy" @click="toggleDrawer()">
              <AppIcon name="history" :size="12" />版本历史 / 回收站
            </AppButton>
            <AppButton size="xs" :variant="confirmAction === 'delete' ? 'danger' : 'ghost'" :disabled="!state.current || busy || !enabled" @click="confirm('delete')"><AppIcon name="trash" :size="12" />{{ confirmAction === 'delete' ? '确认移入回收站' : '删除当前表格' }}</AppButton>
            <AppButton v-if="confirmAction === 'delete'" size="xs" variant="secondary" @click="confirmAction = ''; deleteImpactWarning = ''">取消</AppButton>
            <p v-if="confirmAction === 'delete' && deleteImpactWarning" class="office-impact-warn">{{ deleteImpactWarning }}</p>
          </div>
          <p class="office-library-note">草稿仅存扩展本机；WebDAV 同步遵循现有设置，不会上传至 Univer。</p>
        </div>
      </aside>
      <main class="office-stage">
        <div ref="canvas" class="office-canvas" />
        <div v-if="!ready || !enabled || busy || !state.current || paused" class="office-overlay">
          <template v-if="!ready || busy">
            <AppIcon name="refresh" :size="28" :spin="true" />
            <strong>{{ importing ? '正在解析文件…' : '正在准备表格…' }}</strong>
            <p v-if="importing">大文件或复杂 XML 将在隔离 Worker 中校验，取消不会写入任何文档。</p>
            <AppButton v-if="importing" size="sm" variant="secondary" @click="cancelImport">取消导入</AppButton>
          </template>
          <template v-else-if="!enabled">
            <AppIcon name="shield-check" :size="32" />
            <strong>实验性表格模块尚未启用</strong>
            <p>请在组件商店单独开启。新用户默认关闭，全部启用不会自动加入此模块。</p>
            <AppButton variant="primary" @click="openSettings">打开设置</AppButton>
          </template>
          <template v-else-if="paused">
            <strong>编辑器已暂停</strong>
            <AppButton variant="primary" @click="run(resume)">恢复编辑</AppButton>
          </template>
          <template v-else>
            <AppIcon name="office" :size="42" />
            <strong>从一张表格开始</strong>
            <p>支持基础编辑、公式、多个工作表和自动保存。导入始终创建新文档，不覆盖原文件。</p>
            <AppButton variant="primary" @click="newDocument"><AppIcon name="plus" :size="14" />新建空白表格</AppButton>
          </template>
        </div>

        <section v-if="drawerOpen && enabled" class="office-drawer" aria-label="版本历史与统一回收站">
          <header class="office-drawer-head">
            <div class="office-drawer-tabs">
              <AppButton size="xs" :variant="drawerTab === 'history' ? 'primary' : 'secondary'" @click="toggleDrawer('history')">本机版本历史 ({{ revisions.length }})</AppButton>
              <AppButton size="xs" :variant="drawerTab === 'trash' ? 'primary' : 'secondary'" @click="toggleDrawer('trash')">统一回收站 ({{ trashItems.length }})</AppButton>
            </div>
            <AppButton size="xs" variant="ghost" @click="drawerOpen = false"><AppIcon name="close" :size="13" />关闭</AppButton>
          </header>
          <div class="office-drawer-body">
            <template v-if="drawerTab === 'history'">
              <p v-if="historyQuotaWarning" class="office-impact-warn">{{ historyQuotaWarning }}</p>
              <div v-if="state.current && revisions.length" class="office-drawer-actions-bar">
                <AppButton size="xs" variant="ghost" :disabled="busy" @click="clearDocumentHistory">清空本表历史</AppButton>
              </div>
              <p v-if="!state.current" class="office-drawer-empty">请先打开一份表格以查看其本机版本历史。</p>
              <p v-else-if="!revisions.length" class="office-drawer-empty">尚无历史快照，保存后将自动去重记录。</p>
              <div v-for="rev in revisions" :key="rev.revisionId" class="office-drawer-row">
                <div>
                  <strong>{{ rev.snapshot.name }}</strong>
                  <small>{{ formatTime(rev.createdAt) }} · {{ rev.reason }}<template v-if="rev.pinned">（固定）</template> · {{ Math.max(1, Math.round(rev.byteLength / 1024)) }} KB</small>
                </div>
                <div class="office-drawer-row-actions">
                  <AppButton size="xs" variant="secondary" :disabled="busy" @click="rollbackRevision(rev.revisionId)">回滚到此版本</AppButton>
                  <AppButton size="xs" variant="ghost" :disabled="busy" @click="deleteHistoryRevision(rev.revisionId)">删除</AppButton>
                </div>
              </div>
            </template>
            <template v-else>
              <p v-if="!trashItems.length" class="office-drawer-empty">回收站为空。</p>
              <div v-for="item in trashItems" :key="item.trashId" class="office-drawer-row">
                <div>
                  <strong>{{ item.title }}</strong>
                  <small>删除于 {{ formatTime(item.deletedAt) }} · {{ Math.max(1, Math.round(item.byteLength / 1024)) }} KB</small>
                </div>
                <div class="office-drawer-row-actions">
                  <template v-if="trashConflictId === item.trashId">
                    <AppButton size="xs" variant="primary" :disabled="busy" @click="restoreTrashRecord(item.trashId, 'restore-as-copy')">恢复为副本</AppButton>
                    <AppButton size="xs" variant="danger" :disabled="busy" @click="restoreTrashRecord(item.trashId, 'replace-existing')">替换现有表格</AppButton>
                  </template>
                  <AppButton v-else size="xs" variant="primary" :disabled="busy" @click="restoreTrashRecord(item.trashId)">恢复</AppButton>
                  <AppButton size="xs" variant="danger" :disabled="busy" @click="purgeTrashRecord(item.trashId)">彻底清除</AppButton>
                </div>
              </div>
            </template>
          </div>
        </section>

        <section v-if="docPreview && enabled" class="office-doc-preview" aria-label="Word 与 PPT 只读预览">
          <header class="office-drawer-head">
            <div class="office-brand">
              <AppIcon name="book-open" :size="16" />
              <strong>{{ docPreview.model.title }}</strong>
              <span class="office-experimental">{{ docPreview.model.kind.toUpperCase() }} 只读预览</span>
            </div>
            <div class="office-drawer-row-actions">
              <AppButton size="xs" variant="secondary" @click="copyPreviewMarkdown"><AppIcon name="copy" :size="12" />{{ copiedMarkdown ? '已复制 Markdown' : '复制 Markdown 摘要' }}</AppButton>
              <AppButton size="xs" variant="ghost" @click="docPreview = null"><AppIcon name="close" :size="13" />关闭预览</AppButton>
            </div>
          </header>
          <div v-if="docPreview.model.warnings.length || docPreview.model.truncated" class="office-preview-warn">
            <span v-for="w in docPreview.model.warnings" :key="w">{{ w }}</span>
            <span v-if="docPreview.model.truncated">内容过长，已按安全上限截断展示。</span>
          </div>
          <div class="office-doc-preview-body">
            <template v-if="docPreview.model.kind === 'docx'">
              <template v-for="(block, idx) in docPreview.model.blocks" :key="idx">
                <h3 v-if="block.type === 'heading'" class="office-doc-heading">{{ block.text }}</h3>
                <p v-else-if="block.type === 'paragraph'" class="office-doc-para">
                  {{ block.text }}
                  <span v-if="block.links?.length" class="office-doc-links">
                    <a v-for="link in block.links" :key="link.href" :href="link.href" target="_blank" rel="noopener noreferrer">[{{ link.text }}]</a>
                  </span>
                </p>
                <p v-else-if="block.type === 'list-item'" class="office-doc-list">• {{ block.text }}</p>
                <table v-else-if="block.type === 'table'" class="office-doc-table">
                  <tr v-for="(row, rIdx) in block.rows" :key="rIdx">
                    <td v-for="(cell, cIdx) in row" :key="cIdx">{{ cell }}</td>
                  </tr>
                </table>
              </template>
            </template>
            <template v-else>
              <article v-for="slide in docPreview.model.slides" :key="slide.index" class="office-slide-card">
                <h4>{{ slide.index }}. {{ slide.title }}</h4>
                <ul>
                  <li v-for="(line, lIdx) in slide.blocks" :key="lIdx">{{ line }}</li>
                </ul>
                <table v-for="(tbl, tIdx) in slide.tables" :key="tIdx" class="office-doc-table">
                  <tr v-for="(row, rIdx) in tbl" :key="rIdx">
                    <td v-for="(cell, cIdx) in row" :key="cIdx">{{ cell }}</td>
                  </tr>
                </table>
                <p v-if="slide.notes" class="office-slide-notes">演讲备注：{{ slide.notes }}</p>
              </article>
            </template>
          </div>
        </section>
      </main>
    </div>
    <footer class="office-footer">
      <span>Univer {{ OFFICE_SDK_VERSION }} · Apache-2.0 · 编辑页面禁止外网连接</span>
      <span>实验版：单文档 4 MB、整库 12 MB；关闭前请确认“已保存到本机”</span>
    </footer>
  </div>
</template>

<style scoped>
.office-app { height: 100dvh; display: flex; flex-direction: column; overflow: hidden; color: var(--text); background: var(--background); font-family: system-ui, sans-serif; color-scheme: light; }
:global(html[data-theme="dark"]) .office-app { color-scheme: dark; }

.office-toolbar { padding: 6px 12px; display: flex; flex-direction: column; gap: 6px; border-bottom: 1px solid var(--border); background: var(--panel); flex-shrink: 0; }
.office-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; min-height: 30px; }
.office-heading-left, .office-brand, .office-heading-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.office-heading-left { flex: 1 1 260px; }
.office-brand strong { color: var(--heading); font-size: 13px; white-space: nowrap; }
.office-experimental { padding: 1px 6px; border-radius: 5px; border: 1px solid color-mix(in srgb, #f59e0b 32%, var(--border)); background: color-mix(in srgb, #f59e0b 12%, var(--panel)); color: var(--heading); font-size: 10px; white-space: nowrap; }
.office-head-divider, .office-tool-divider { width: 1px; height: 14px; background: var(--border); flex-shrink: 0; }
.office-doc-title-wrap { display: flex; align-items: center; gap: 5px; flex: 0 1 180px; min-width: 118px; max-width: 240px; }
.office-doc-title-icon { color: var(--muted); flex-shrink: 0; }
.office-name { width: 100%; min-width: 100px; height: 28px; border: 1px solid transparent; border-radius: 6px; padding: 0 7px; color: var(--heading); background: transparent; font: inherit; font-size: 13px; font-weight: 600; transition: border-color 0.15s ease, background-color 0.15s ease; }
.office-name:hover:not(:disabled) { border-color: var(--border); background: var(--surface); }
.office-name::placeholder { color: var(--muted); font-weight: 400; }
.office-name:focus { outline: none; border-color: var(--brand-accent); background: var(--surface); }
.office-name:disabled { opacity: 0.55; cursor: not-allowed; }
.office-status { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--muted); white-space: nowrap; padding: 2px 7px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); }
.office-status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--muted); flex-shrink: 0; }
.office-status.is-saved::before { background: #10b981; }
.office-status.is-dirty::before { background: #f59e0b; }
.office-status.is-error { color: #dc2626; border-color: color-mix(in srgb, #ef4444 35%, var(--border)); }
.office-status.is-error::before { background: #ef4444; }
:global(html[data-theme="dark"]) .office-status.is-error { color: #f87171; }

.office-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding-top: 4px; border-top: 1px solid color-mix(in srgb, var(--border) 55%, transparent); }
.office-tool-group { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
.office-tool-group-end { margin-left: auto; }

.office-help { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); max-height: 220px; overflow-y: auto; }
.office-help-item strong { display: block; margin-bottom: 2px; font-size: 11px; color: var(--heading); }
.office-help-item p { margin: 0; font-size: 11px; line-height: 1.5; color: var(--muted); }

.office-banner { padding: 8px 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; font-size: 12px; border-bottom: 1px solid var(--border); color: var(--text); }
.office-banner-body { display: flex; align-items: flex-start; gap: 8px; flex: 1 1 260px; min-width: 0; line-height: 1.5; }
.office-banner-icon { flex-shrink: 0; margin-top: 2px; }
.office-banner-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.office-confirm { border-radius: 8px; border: 1px solid color-mix(in srgb, #f59e0b 32%, var(--border)); background: color-mix(in srgb, #f59e0b 12%, var(--panel)); }
.office-confirm .office-banner-icon { color: #d97706; }
:global(html[data-theme="dark"]) .office-confirm .office-banner-icon { color: #fbbf24; }
.office-error { border-color: color-mix(in srgb, #ef4444 30%, var(--border)); background: color-mix(in srgb, #ef4444 11%, var(--panel)); }
.office-error .office-banner-icon { color: #dc2626; }
:global(html[data-theme="dark"]) .office-error .office-banner-icon { color: #f87171; }

.office-workspace { display: flex; flex: 1; min-height: 0; }
.office-sidebar { width: 196px; flex-shrink: 0; padding: 10px 8px 8px; background: var(--panel); border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.office-sidebar-head { flex-shrink: 0; }
.office-library-title { display: flex; align-items: center; justify-content: space-between; padding: 2px 4px 6px; color: var(--muted); font-size: 11px; font-weight: 600; }
.office-doc-count { font-weight: 500; font-variant-numeric: tabular-nums; }
.office-sidebar-search { width: 100%; height: 28px; padding: 0 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--heading); font: inherit; font-size: 11px; }
.office-sidebar-search::placeholder { color: var(--muted); }
.office-sidebar-search:focus { outline: none; border-color: var(--brand-accent); }
.office-drawer-actions-bar { display: flex; justify-content: flex-end; }
.office-document-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
.office-document { width: 100%; display: flex; align-items: center; gap: 7px; padding: 7px 8px; border: 0; border-radius: 6px; background: transparent; color: var(--text); text-align: left; cursor: pointer; flex-shrink: 0; }
.office-document span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; }
.office-document.selected { color: var(--brand-accent); background: var(--brand-accent-soft); font-weight: 600; }
.office-document:hover:not(:disabled) { background: var(--surface-hover); }
.office-document:disabled { opacity: 0.5; cursor: not-allowed; }
.office-sidebar-foot { margin-top: auto; flex-shrink: 0; padding-top: 8px; border-top: 1px solid color-mix(in srgb, var(--border) 70%, transparent); display: flex; flex-direction: column; gap: 6px; }
.office-library-actions { display: flex; flex-direction: column; align-items: stretch; gap: 3px; }
.office-library-actions :deep(.sdk-btn) { width: 100%; justify-content: flex-start; }
.office-impact-warn { margin: 2px 0; padding: 6px; border-radius: 6px; font-size: 10px; line-height: 1.45; color: var(--heading); background: color-mix(in srgb, #f59e0b 14%, var(--panel)); border: 1px solid color-mix(in srgb, #f59e0b 32%, var(--border)); }
.office-library-note { margin: 0; padding: 2px 4px; color: var(--muted); font-size: 10px; line-height: 1.45; opacity: 0.85; }

.office-stage { position: relative; flex: 1; min-width: 0; min-height: 0; overflow: hidden; background: var(--panel); }
.office-canvas { position: absolute; inset: 0; }
.office-overlay { position: absolute; inset: 0; z-index: 10; background: var(--panel); display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 12px; padding: 24px; text-align: center; color: var(--heading); }
.office-overlay p { max-width: 420px; font-size: 12px; line-height: 1.7; color: var(--muted); margin: 0; }

.office-drawer, .office-doc-preview { position: absolute; inset: 12px; z-index: 20; display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: 10px; background: var(--panel); box-shadow: 0 18px 48px rgba(0, 0, 0, 0.22); overflow: hidden; }
.office-drawer-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 10px 14px; border-bottom: 1px solid var(--border); background: var(--surface); }
.office-drawer-tabs, .office-drawer-row-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.office-drawer-body, .office-doc-preview-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.office-drawer-empty { margin: 20px auto; font-size: 12px; color: var(--muted); }
.office-drawer-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); }
.office-drawer-row strong { display: block; font-size: 12px; color: var(--heading); }
.office-drawer-row small { display: block; margin-top: 2px; font-size: 11px; color: var(--muted); }

.office-preview-warn { display: flex; flex-direction: column; gap: 4px; padding: 8px 14px; font-size: 11px; color: var(--heading); background: color-mix(in srgb, #f59e0b 12%, var(--panel)); border-bottom: 1px solid var(--border); }
.office-doc-heading { margin: 6px 0 2px; font-size: 15px; color: var(--heading); }
.office-doc-para, .office-doc-list { margin: 0; font-size: 13px; line-height: 1.65; color: var(--text); }
.office-doc-list { padding-left: 12px; }
.office-doc-links { margin-left: 6px; font-size: 12px; }
.office-doc-links a { color: var(--brand-accent); margin-right: 6px; }
.office-doc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.office-doc-table td { border: 1px solid var(--border); padding: 6px 8px; color: var(--text); }
.office-slide-card { padding: 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); display: flex; flex-direction: column; gap: 8px; }
.office-slide-card h4 { margin: 0; font-size: 14px; color: var(--heading); }
.office-slide-card ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }
.office-slide-notes { margin: 0; padding-top: 6px; border-top: 1px dashed var(--border); font-size: 12px; color: var(--muted); }

.office-footer { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; padding: 6px 12px; color: var(--muted); background: var(--panel); border-top: 1px solid var(--border); font-size: 10px; flex-shrink: 0; }

@media (max-width: 960px) {
  .office-tool-group-end { margin-left: 0; }
}
@media (max-width: 850px) {
  .office-sidebar { width: 156px; }
  .office-doc-title-wrap { max-width: 200px; }
}
@media (max-width: 720px) {
  .office-help { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .office-toolbar { padding: 6px 8px; gap: 5px; }
  .office-head-divider, .office-tool-divider { display: none; }
  .office-workspace { flex-direction: column; }
  .office-sidebar { width: 100%; max-height: 148px; border-right: 0; border-bottom: 1px solid var(--border); padding: 8px; gap: 6px; }
  .office-document-list { flex-direction: row; flex-wrap: wrap; gap: 4px; }
  .office-document { width: auto; max-width: 170px; padding: 6px 8px; }
  .office-sidebar-foot { margin-top: 0; padding-top: 6px; }
  .office-library-actions { flex-direction: row; flex-wrap: wrap; }
  .office-library-actions :deep(.sdk-btn) { width: auto; }
  .office-library-note { display: none; }
}
</style>
