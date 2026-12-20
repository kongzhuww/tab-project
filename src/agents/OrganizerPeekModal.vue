<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  EMPLOYEE_LIVE_PEEK_KEY,
  type EmployeePeekSnapshot,
  type EmployeeRunRecord,
  type OrganizerPlanStep,
  type OrganizerWorkspaceSnapshot,
} from './employee-contract';
import { callEmployeeBackend } from './employee-client';
import { cleanHttpUrl, computeOrganizerPreview, refreshOrganizerStepTitles, resolveOrganizerParams } from './workspace-organizer';
import { AppIcon, useWindowDraggable } from '../sdk/ui';
import { pageLifecycle } from '../core/page-lifecycle';
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys } from '../core/storage-repo';
import { getGlassSurfaceProps } from '../toolkit';
import LauncherTileContent from '../launcher/LauncherTileContent.vue';
import OrganizerPeekChecklist from './OrganizerPeekChecklist.vue';
import {
  buildBookmarkFolderTileData as buildBookmarkFolderTileDataHelper,
  buildBookmarkRootLinks,
  buildPendingAnnotations,
  computeConnectorLines,
  findBookmarkRootChildId as findBookmarkRootChildIdInFolders,
  findOwningBookmarkRootId as findOwningBookmarkRootIdInFolders,
  linkBadgeText,
  resolveStageTargetElementInDom,
  type FlowConnectorLine,
  type GridDisplayLink,
} from './organizer-peek-helpers';

const modalGlass = getGlassSurfaceProps({ role: 'modal', active: true, radius: 16 });

declare const chrome: any;

const props = defineProps<{
  employeeId: string;
  employeeName: string;
  latestRun?: EmployeeRunRecord | null;
  running?: boolean;
  backendStale?: boolean;
  generationError?: string;
}>();

const emit = defineEmits<{
  close: [];
  runNow: [employeeId: string];
  updated: [];
  reloadExtension: [];
}>();

const liveSnapshot = ref<EmployeePeekSnapshot | null>(null);
const localRun = ref<EmployeeRunRecord | null>(null);
const activeRun = computed(() => (localRun.value?.id === props.latestRun?.id ? localRun.value : props.latestRun));
watch(
  () => props.latestRun,
  (next, previous) => {
    if (next?.id !== previous?.id) {
      localRun.value = null;
      editingStepId.value = '';
      hoveredStepId.value = undefined;
      batchConfirm.value = false;
    } else if (next && (next.organizerRevision || 0) >= (localRun.value?.organizerRevision || 0)) {
      localRun.value = next;
    }
  }
);

const previewMode = ref<'proposal' | 'actual' | 'step'>('step');
watch(
  () => props.employeeId,
  () => {
    liveSnapshot.value = null;
    hoveredStepId.value = undefined;
  }
);

const batchConfirm = ref(false);
const { panelRef, headerRef, initialStyle, onHeaderPointerDown } = useWindowDraggable({
  windowId: 'organizer-approval',
  managed: false,
  defaultWidth: 1140,
  defaultHeight: 740,
  minWidth: 360,
  minHeight: 320,
});

const stageRef = ref<HTMLElement | null>(null);
const gridWrapRef = ref<HTMLElement | null>(null);
const selectedBookmarkRootId = ref('');
const openedBookmarkFolderId = ref('');
const hoveredStepId = ref<string | undefined>(undefined);
const busyStepId = ref('');
const applyingAll = ref(false);
const stepNotice = ref('');
const stepError = ref('');
const editingStepId = ref('');
const editFolderName = ref('');

const cursorPos = ref<{ x: number; y: number; visible: boolean }>({ x: 110, y: 90, visible: false });
const pulseKey = ref(0);

const isLiveGenerating = computed(() =>
  Boolean(props.running) || (!activeRun.value && Boolean(liveSnapshot.value?.active && liveSnapshot.value?.employeeId === props.employeeId))
);

const activeWorkspaceSnapshot = computed<OrganizerWorkspaceSnapshot | null>(() => {
  if (activeRun.value?.organizerSnapshot && !isLiveGenerating.value) return activeRun.value.organizerSnapshot;
  return liveSnapshot.value?.employeeId === props.employeeId ? liveSnapshot.value.organizerSnapshot || null : null;
});

const steps = computed<OrganizerPlanStep[]>(() => {
  if (isLiveGenerating.value) return liveSnapshot.value?.employeeId === props.employeeId ? liveSnapshot.value.organizerSteps || [] : [];
  if (activeRun.value) return activeRun.value.planSteps || [];
  return liveSnapshot.value?.organizerSteps || [];
});

const previewSteps = computed(() => {
  const copy: OrganizerPlanStep[] = JSON.parse(JSON.stringify(steps.value));
  const edited = copy.find(s => s.id === editingStepId.value);
  if (edited) {
    edited.params.folderName = editFolderName.value;
  }
  refreshOrganizerStepTitles(copy);
  return copy;
});

const activeFocusStepId = computed<string | undefined>(() =>
  hoveredStepId.value || busyStepId.value || undefined
);

const activeFocusStep = computed<OrganizerPlanStep | null>(() => {
  if (!activeFocusStepId.value) return null;
  return previewSteps.value.find(s => s.id === activeFocusStepId.value) || null;
});

const visiblePendingStepIds = computed<Set<string>>(() => {
  if (previewMode.value === 'actual') return new Set();
  if (previewMode.value === 'step' && activeFocusStep.value) {
    return ['pending', 'error'].includes(activeFocusStep.value.status)
      ? new Set([activeFocusStep.value.id])
      : new Set();
  }
  return new Set(previewSteps.value.filter(s => ['pending', 'error'].includes(s.status)).map(s => s.id));
});

const stageStepsForPreview = computed(() => {
  const step = activeFocusStep.value;
  if (
    previewMode.value === 'step'
    && step
    && ['pending', 'error'].includes(step.status)
    && (step.type === 'remove_folder' || step.type === 'merge_folders')
  ) {
    // Keep the pending source folder visible in step preview so remove/merge badges and cursor stay anchored to it.
    return previewSteps.value.map(s => (s.id === step.id ? { ...s, status: 'skipped' as const } : s));
  }
  return previewSteps.value;
});

const preview = computed(() => {
  if (!activeWorkspaceSnapshot.value) return { bookmarkFolders: [], warnings: [] };
  return computeOrganizerPreview(
    activeWorkspaceSnapshot.value,
    stageStepsForPreview.value,
    previewMode.value === 'step' ? activeFocusStepId.value : undefined,
    previewMode.value === 'actual' ? 'actual' : 'proposal'
  );
});

const actualPreview = computed(() => {
  if (!activeWorkspaceSnapshot.value) return { bookmarkFolders: [], warnings: [] };
  return computeOrganizerPreview(activeWorkspaceSnapshot.value, previewSteps.value, undefined, 'actual');
});

const uncertain = computed(() => steps.value.some(s => s.status === 'applying' || s.status === 'undoing'));

type PreviewBookmarkFolder = (typeof preview.value.bookmarkFolders)[number];

const bookmarkRoots = computed(() => {
  const all = preview.value.bookmarkFolders;
  const ids = new Set(all.map(f => f.id));
  const roots = all.filter(f => !f.parentId || f.parentId === '0' || !ids.has(f.parentId));
  return roots.length ? roots : all.slice(0, 1);
});

watch(
  bookmarkRoots,
  roots => {
    if (!roots.length) return;
    if (!selectedBookmarkRootId.value || !roots.some(r => r.id === selectedBookmarkRootId.value)) {
      selectedBookmarkRootId.value = roots[0].id;
    }
  },
  { immediate: true }
);

const currentBookmarkRoot = computed(() =>
  bookmarkRoots.value.find(r => r.id === selectedBookmarkRootId.value) || bookmarkRoots.value[0] || null
);

watch(
  [() => selectedBookmarkRootId.value, () => previewMode.value],
  () => {
    if (openedBookmarkFolderId.value && !preview.value.bookmarkFolders.some(f => f.id === openedBookmarkFolderId.value)) {
      openedBookmarkFolderId.value = '';
    }
  }
);

const bookmarkRootFolders = computed(() => {
  const root = currentBookmarkRoot.value;
  if (!root) return [];
  return preview.value.bookmarkFolders.filter(f => f.parentId === root.id);
});

function findBookmarkRootChildId(folderIdOrTitle: string, rootId: string): string {
  return findBookmarkRootChildIdInFolders(preview.value.bookmarkFolders, folderIdOrTitle, rootId);
}

function findOwningBookmarkRootId(folderIdOrTitle: string): string {
  const rootIds = new Set(bookmarkRoots.value.map(r => r.id));
  return findOwningBookmarkRootIdInFolders(preview.value.bookmarkFolders, rootIds, folderIdOrTitle);
}

const bookmarkRootLinks = computed<GridDisplayLink[]>(() => {
  const root = currentBookmarkRoot.value;
  if (!root) return [];
  const actualRoot = actualPreview.value.bookmarkFolders.find(f => f.id === root.id);
  return buildBookmarkRootLinks(
    root,
    actualRoot,
    preview.value.bookmarkFolders,
    previewSteps.value,
    visiblePendingStepIds.value
  );
});

function buildBookmarkFolderTileData(folder: PreviewBookmarkFolder) {
  return buildBookmarkFolderTileDataHelper(preview.value.bookmarkFolders, folder);
}

const openedBookmarkFolder = computed(() =>
  openedBookmarkFolderId.value
    ? preview.value.bookmarkFolders.find(f => f.id === openedBookmarkFolderId.value) || null
    : null
);

const openedBookmarkChildFolders = computed(() =>
  openedBookmarkFolder.value
    ? preview.value.bookmarkFolders.filter(f => f.parentId === openedBookmarkFolder.value?.id)
    : []
);

function selectBookmarkRoot(rootId: string) {
  selectedBookmarkRootId.value = rootId;
  openedBookmarkFolderId.value = '';
}

function toggleBookmarkFolder(folderId: string) {
  openedBookmarkFolderId.value = openedBookmarkFolderId.value === folderId ? '' : folderId;
}

function goUpBookmarkFolder() {
  const parentId = openedBookmarkFolder.value?.parentId;
  if (!parentId || parentId === currentBookmarkRoot.value?.id || parentId === '0') {
    openedBookmarkFolderId.value = '';
  } else {
    openedBookmarkFolderId.value = parentId;
  }
}

const connectorLines = ref<FlowConnectorLine[]>([]);

function updateConnectorLines() {
  connectorLines.value = computeConnectorLines({
    wrap: gridWrapRef.value,
    bookmarkRootLinks: bookmarkRootLinks.value,
    rootId: currentBookmarkRoot.value?.id,
    previewSteps: previewSteps.value,
    activePending: visiblePendingStepIds.value,
    activeFocusStepId: activeFocusStepId.value,
    hoveredBookmarkId: hoveredResolvedParams.value?.bookmarkId,
    allFolders: preview.value.bookmarkFolders,
  });
}

const pendingCount = computed(() => steps.value.filter(s => s.status === 'pending' || s.status === 'error').length);
const appliedCount = computed(() => steps.value.filter(s => s.status === 'applied').length);

const liveTimeline = computed<string[]>(() => {
  if (liveSnapshot.value?.employeeId === props.employeeId && liveSnapshot.value?.timelineSteps?.length) {
    return liveSnapshot.value.timelineSteps;
  }
  return [];
});

const hoveredStep = computed<OrganizerPlanStep | null>(() => activeFocusStep.value);

const cursorTooltip = computed(() => {
  if (isLiveGenerating.value && liveSnapshot.value?.cursorLabel) {
    return liveSnapshot.value.cursorLabel;
  }
  if (hoveredStep.value) {
    return hoveredStep.value.title;
  }
  return '';
});

const pendingAnnotations = computed(() =>
  buildPendingAnnotations(
    preview.value.bookmarkFolders,
    previewSteps.value,
    visiblePendingStepIds.value
  )
);

const hoveredResolvedParams = computed<Record<string, string> | null>(() => {
  if (!hoveredStep.value) return null;
  try {
    return resolveOrganizerParams(hoveredStep.value, previewSteps.value);
  } catch {
    return hoveredStep.value.params;
  }
});

function isBookmarkFolderFocused(folderId: string, folderTitle: string): boolean {
  const p = hoveredResolvedParams.value;
  if (!p) return false;
  return (
    p.targetFolder === folderId
    || p.targetFolder === folderTitle
    || p.folderName === folderTitle
    || p.parentBookmarkId === folderId
    || p.sourceFolder === folderId
    || p.sourceFolder === folderTitle
  );
}

function isBookmarkItemFocused(bookmarkId: string): boolean {
  const p = hoveredResolvedParams.value;
  if (!p) return false;
  return Boolean(p.bookmarkId) && p.bookmarkId === bookmarkId;
}

function resolveStageTargetElement(): HTMLElement | null {
  return resolveStageTargetElementInDom({
    stage: stageRef.value,
    isLiveGenerating: isLiveGenerating.value,
    hoveredStep: hoveredStep.value,
    hoveredParams: hoveredResolvedParams.value,
    liveTargetKey: liveSnapshot.value?.cursorTarget,
  });
}

async function updateCursorPosition() {
  await nextTick();
  updateConnectorLines();
  const stage = stageRef.value;
  if (!stage || (!activeWorkspaceSnapshot.value && !isLiveGenerating.value)) {
    cursorPos.value.visible = false;
    return;
  }
  const stageRect = stage.getBoundingClientRect();
  if (stageRect.width <= 0 || stageRect.height <= 0) return;

  if (isLiveGenerating.value && liveSnapshot.value?.cursorTarget === 'org-approval') {
    cursorPos.value = {
      x: Math.max(24, Math.round(stageRect.width - 190)),
      y: 78,
      visible: Boolean(cursorTooltip.value),
    };
    pulseKey.value++;
    return;
  }

  const target = resolveStageTargetElement();
  if (!target) {
    cursorPos.value = {
      x: Math.round(stageRect.width * 0.42),
      y: Math.round(stageRect.height * 0.36),
      visible: Boolean(cursorTooltip.value),
    };
    return;
  }
  const rect = target.getBoundingClientRect();
  const x = Math.max(18, Math.min(stageRect.width - 170, rect.left - stageRect.left + Math.min(rect.width * 0.48, 72)));
  const y = Math.max(46, Math.min(stageRect.height - 42, rect.top - stageRect.top + Math.min(rect.height * 0.52, 42)));
  cursorPos.value = { x: Math.round(x), y: Math.round(y), visible: true };
  pulseKey.value++;
}

watch(
  [
    currentBookmarkRoot,
    openedBookmarkFolderId,
    previewMode,
    activeFocusStepId,
    previewSteps,
    isLiveGenerating,
    () => liveSnapshot.value?.cursorTarget,
    () => liveSnapshot.value?.cursorLabel,
  ],
  () => {
    void updateCursorPosition();
  },
  { immediate: true }
);

function focusStepPreview(step: OrganizerPlanStep) {
  hoveredStepId.value = step.id;
  let params = step.params;
  try {
    params = resolveOrganizerParams(step, previewSteps.value);
  } catch { /* Blocked dependencies remain visible in the checklist. */ }

  const bm = activeWorkspaceSnapshot.value?.bookmarks.find(b => b.id === params.bookmarkId);
  const folderRef = params.sourceFolder || params.targetFolder || params.folderName || params.parentBookmarkId || bm?.parentId;
  const rootId = folderRef ? findOwningBookmarkRootId(folderRef) : (bm?.parentId ? findOwningBookmarkRootId(bm.parentId) : '');
  if (rootId && selectedBookmarkRootId.value !== rootId) {
    selectBookmarkRoot(rootId);
  }

  const previewFolders = preview.value.bookmarkFolders;
  if (step.type === 'rename_link' && bm?.parentId && bm.parentId !== rootId && bm.parentId !== '0') {
    openedBookmarkFolderId.value = bm.parentId;
  } else if (step.type === 'move_bookmark' && params.targetFolder) {
    const targetFolder = previewFolders.find(f => f.id === params.targetFolder || f.title === params.targetFolder);
    const bmParentIsRoot = !bm || !bm.parentId || bm.parentId === rootId || bm.parentId === '0';
    if (!bmParentIsRoot || (targetFolder && targetFolder.parentId !== rootId)) {
      openedBookmarkFolderId.value = targetFolder?.id || '';
    } else {
      openedBookmarkFolderId.value = '';
    }
  } else if (step.type === 'create_bookmark_folder' && params.parentBookmarkId && params.parentBookmarkId !== rootId && params.parentBookmarkId !== '0') {
    openedBookmarkFolderId.value = params.parentBookmarkId;
  } else if (params.sourceFolder) {
    const src = previewFolders.find(f => f.id === params.sourceFolder);
    openedBookmarkFolderId.value = src && src.parentId && src.parentId !== rootId && src.parentId !== '0' ? src.parentId : '';
  } else {
    openedBookmarkFolderId.value = '';
  }
}

function startEditStep(step: OrganizerPlanStep) {
  if (!['pending', 'error'].includes(step.status)) return;
  if (editingStepId.value === step.id) {
    editingStepId.value = '';
    return;
  }
  editingStepId.value = step.id;
  editFolderName.value = step.params.folderName || '';
}

async function applyStep(step: OrganizerPlanStep) {
  if (!activeRun.value?.id || busyStepId.value || applyingAll.value || isLiveGenerating.value || !['pending', 'error'].includes(step.status)) return;
  busyStepId.value = step.id;
  stepError.value = '';
  stepNotice.value = '';
  try {
    const patch =
      editingStepId.value === step.id && step.type === 'create_bookmark_folder'
        ? { folderName: editFolderName.value }
        : undefined;

    const res = await callEmployeeBackend<{ note?: string; run: EmployeeRunRecord }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'apply-plan-step',
      {
        runId: activeRun.value.id,
        stepId: step.id,
        ...(patch ? { patch } : {}),
      }
    );
    localRun.value = res.run;
    editingStepId.value = '';
    stepNotice.value = res?.note || `已生效：${step.title}`;
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '执行步骤失败。';
    await refreshAfterFailure();
  } finally {
    busyStepId.value = '';
  }
}

async function toggleSkipStep(step: OrganizerPlanStep) {
  if (!activeRun.value?.id || busyStepId.value || applyingAll.value || isLiveGenerating.value || !['pending', 'error', 'skipped'].includes(step.status)) return;
  busyStepId.value = step.id;
  stepError.value = '';
  try {
    const res = await callEmployeeBackend<{ run: EmployeeRunRecord; note: string }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'skip-plan-step',
      { runId: activeRun.value.id, stepId: step.id }
    );
    localRun.value = res.run;
    if (editingStepId.value === step.id) editingStepId.value = '';
    stepNotice.value = res.note;
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '更新状态失败。';
  } finally {
    busyStepId.value = '';
  }
}

async function applyAllRemaining() {
  if (!activeRun.value?.id || applyingAll.value || busyStepId.value || isLiveGenerating.value || uncertain.value || editingStepId.value) return;
  if (!batchConfirm.value) {
    batchConfirm.value = true;
    return;
  }
  batchConfirm.value = false;
  const runId = activeRun.value.id;
  const remaining = steps.value.filter(s => s.status === 'pending' || s.status === 'error');
  if (!remaining.length) return;
  applyingAll.value = true;
  stepError.value = '';
  stepNotice.value = '';
  let applied = 0;
  try {
    for (const step of remaining) {
      busyStepId.value = step.id;
      focusStepPreview(step);
      try {
        const res = await callEmployeeBackend<{ run: EmployeeRunRecord }>(
          typeof chrome === 'undefined' ? null : chrome.runtime,
          'apply-plan-step',
          { runId, stepId: step.id }
        );
        localRun.value = res.run;
        applied++;
      } catch (err) {
        stepError.value = `已生效 ${applied} 步，第 #${step.order} 步停止：${err instanceof Error ? err.message : '失败'}`;
        await refreshAfterFailure();
        break;
      }
    }
    emit('updated');
    if (applied > 0 && !stepError.value) {
      stepNotice.value = `已依次生效全部 ${applied} 步，新标签页与书签已同步更新！`;
    }
  } finally {
    busyStepId.value = '';
    applyingAll.value = false;
  }
}

async function refreshAfterFailure() {
  try {
    const list = await callEmployeeBackend<{ runs: EmployeeRunRecord[] }>(typeof chrome === 'undefined' ? null : chrome.runtime, 'list', {});
    const run = list.runs.find(r => r.id === activeRun.value?.id);
    if (run) localRun.value = run;
  } catch { /* Original failure remains visible. */ }
  emit('updated');
}

async function undoStep(step: OrganizerPlanStep) {
  if (!activeRun.value || busyStepId.value || applyingAll.value || isLiveGenerating.value) return;
  busyStepId.value = step.id;
  stepError.value = '';
  try {
    const res = await callEmployeeBackend<{ run: EmployeeRunRecord; note: string }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'undo-plan-step',
      { runId: activeRun.value.id, stepId: step.id }
    );
    localRun.value = res.run;
    stepNotice.value = res.note;
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '撤销失败。';
    await refreshAfterFailure();
  } finally {
    busyStepId.value = '';
  }
}

function onOutsidePointer(event: PointerEvent) {
  if (panelRef.value && !event.composedPath().includes(panelRef.value) && !busyStepId.value && !applyingAll.value) emit('close');
}
function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && !busyStepId.value && !applyingAll.value) emit('close');
}
let unwatchOrganizerPeekStorage: (() => void) | undefined;

async function loadLivePeek() {
  if (!hasExtensionLocalStorage()) return;
  try {
    const res = await readExtensionStorage(EMPLOYEE_LIVE_PEEK_KEY);
    const snap = res?.[EMPLOYEE_LIVE_PEEK_KEY] as EmployeePeekSnapshot | undefined;
    if (snap && snap.employeeId === props.employeeId && snap.mode === 'organizer') {
      liveSnapshot.value = snap;
    }
  } catch {}
}

watch(
  () => props.running,
  (running, previous, onCleanup) => {
    if (!running) return;
    if (previous === false) void loadLivePeek();
    onCleanup(
      pageLifecycle.registerInterval(
        'organizer-peek-poll',
        'organizer-peek-modal',
        450,
        () => {
          void loadLivePeek();
        },
        { runOnResumeIfMissed: true }
      )
    );
  },
  { immediate: true }
);

onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointer);
  document.addEventListener('keydown', onEscape);
  window.addEventListener('resize', updateConnectorLines);
  void loadLivePeek();
  unwatchOrganizerPeekStorage = watchLocalStorageKeys([EMPLOYEE_LIVE_PEEK_KEY], (changes) => {
    const snap = changes[EMPLOYEE_LIVE_PEEK_KEY]?.newValue as EmployeePeekSnapshot | undefined;
    if (snap && snap.employeeId === props.employeeId && snap.mode === 'organizer') {
      liveSnapshot.value = snap;
    }
  });
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsidePointer);
  document.removeEventListener('keydown', onEscape);
  window.removeEventListener('resize', updateConnectorLines);
  unwatchOrganizerPeekStorage?.();
  unwatchOrganizerPeekStorage = undefined;
});
</script>

<template>
  <Teleport to="body">
    <section ref="panelRef" class="org-modal" :class="modalGlass.class" :style="[modalGlass.style, initialStyle]" role="dialog" aria-modal="false" :aria-label="`${employeeName} 预览与审批`">
      <header ref="headerRef" class="org-head" @pointerdown="onHeaderPointerDown">
        <div class="org-head-left">
          <span class="org-dot" :class="{ live: isLiveGenerating }" />
          <div>
            <strong>{{ employeeName }} · 整理窥屏与逐条审批</strong>
            <small v-if="activeRun?.planSummary">{{ activeRun.planSummary }}</small>
            <small v-else>只读生成建议：左侧实时预演整理效果，右侧每点击 1 步才真正写入那 1 步。</small>
          </div>
        </div>
        <div class="org-head-actions">
          <button
            v-if="backendStale"
            type="button"
            class="org-btn warn"
            @click="emit('reloadExtension')"
          >
            <AppIcon name="refresh" :size="13" />
            <span>热重载扩展</span>
          </button>
          <button
            type="button"
            class="org-btn primary"
            :disabled="isLiveGenerating || Boolean(busyStepId) || applyingAll"
            @click="emit('runNow', employeeId)"
          >
            <AppIcon name="refresh" :size="13" :spin="isLiveGenerating" />
            <span>{{ isLiveGenerating ? '盘点规划中…' : '重新盘点提案' }}</span>
          </button>
          <button type="button" class="org-btn subtle" :disabled="Boolean(busyStepId) || applyingAll" aria-label="关闭审批窗" @click="emit('close')"><AppIcon name="close" :size="14" /></button>
        </div>
      </header>

      <div class="org-body">
        <!-- 左侧：真实桌面网格预演 + 动态 AI 鼠标光标 -->
        <div ref="stageRef" class="org-stage">
          <div class="org-stage-bar">
            <div class="org-view-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                data-peek-target="org-bookmarks"
                aria-selected="true"
                class="active"
              >
                🔖 浏览器书签树
              </button>
            </div>

            <div class="org-stage-right">
              <div class="org-view-tabs org-mode-tabs" role="tablist" aria-label="预览视角">
                <button
                  type="button"
                  role="tab"
                  :aria-selected="previewMode === 'step'"
                  :class="{ active: previewMode === 'step' }"
                  title="悬停或执行某一步时，仅隔离展示这一步及其前置效果"
                  @click="previewMode = 'step'"
                >
                  跟随单步
                </button>
                <button
                  type="button"
                  role="tab"
                  :aria-selected="previewMode === 'proposal'"
                  :class="{ active: previewMode === 'proposal' }"
                  title="预览全部待生效步骤叠加后的最终状态"
                  @click="previewMode = 'proposal'"
                >
                  全案终态
                </button>
                <button
                  type="button"
                  role="tab"
                  :aria-selected="previewMode === 'actual'"
                  :class="{ active: previewMode === 'actual' }"
                  title="仅展示目前已写入 Chrome 的真实状态"
                  @click="previewMode = 'actual'"
                >
                  当前真实
                </button>
              </div>
              <span class="org-flow-hint" :data-mode="previewMode === 'step' ? 'step' : 'flow'">
                <i class="hint-dash" aria-hidden="true"></i>
                <span>{{ previewMode === 'actual' ? '当前已生效现状' : '虚线指向待操作目标' }}</span>
              </span>
            </div>
          </div>

          <div class="stage-scroll" @scroll="void updateCursorPosition()">
            <p v-for="warning in preview.warnings" :key="warning" class="step-toast err">{{ warning }}</p>

            <div v-if="!activeWorkspaceSnapshot" class="org-stage-empty">
              <div class="empty-icon">🧭</div>
              <h4>准备就绪 · 点击右上角开始盘点</h4>
              <p>专员会只读读取你的浏览器书签树，并在右侧生成类似 Todoist 的待审批列表。</p>
              <button
                type="button"
                class="org-btn primary"
                :disabled="isLiveGenerating"
                @click="emit('runNow', employeeId)"
              >
                {{ isLiveGenerating ? '盘点中…' : '▶ 开始生成整理提案' }}
              </button>
            </div>

            <!-- 书签视图：与书签看板一致的分区胶囊 + 文件夹/书签图标网格 + 虚线归入动画 + 底部展开文件夹卡片 -->
            <div v-else class="org-desktop-preview org-bookmarks-preview" data-peek-target="org-folders">
              <div class="part-tabs">
                <button
                  v-for="root in bookmarkRoots"
                  :key="root.id"
                  type="button"
                  class="part-tab"
                  :data-peek-bm-folder="root.title"
                  :data-peek-bm-id="root.id"
                  :class="{ active: currentBookmarkRoot?.id === root.id, isNew: root.badge === 'new', isApplied: root.badge === 'applied' }"
                  @click="selectBookmarkRoot(root.id)"
                >
                  <span>{{ root.title }}</span>
                  <em v-if="root.badge === 'new'">+待建</em>
                  <em v-else-if="root.badge === 'applied'">✓已生效</em>
                </button>
              </div>

              <div v-if="currentBookmarkRoot" class="part-canvas" data-peek-target="org-links">
                <div ref="gridWrapRef" class="grid-stage-wrap">
                  <div
                    v-if="bookmarkRootFolders.length || bookmarkRootLinks.length"
                    class="launcher-items launcher-site-items org-preview-grid"
                  >
                    <div
                      v-for="bf in bookmarkRootFolders"
                      :key="bf.id"
                      class="launcher-folder size-small"
                      :class="[
                        bf.badge ? `peek-${bf.badge}` : '',
                        isBookmarkFolderFocused(bf.id, bf.title) ? 'peek-focus' : '',
                        openedBookmarkFolderId === bf.id ? 'is-open' : '',
                      ]"
                      :data-peek-bm-folder="bf.title"
                      :data-peek-bm-id="bf.id"
                      :title="`${bf.path || bf.title}（点击在下方展开文件夹）`"
                      role="button"
                      tabindex="0"
                      @click="toggleBookmarkFolder(bf.id)"
                      @keydown.enter.prevent="toggleBookmarkFolder(bf.id)"
                    >
                      <LauncherTileContent :folder="buildBookmarkFolderTileData(bf)" size="small">
                        <span v-if="pendingAnnotations.bookmarkFolders.get(bf.id)" class="peek-corner-badge" :class="pendingAnnotations.bookmarkFolders.get(bf.id)!.kind">
                          {{ pendingAnnotations.bookmarkFolders.get(bf.id)!.text }}
                        </span>
                        <span v-else-if="bf.badge" class="peek-corner-badge" :class="bf.badge">
                          {{ bf.badge === 'applied' ? '✓已建' : '+待建' }}
                        </span>
                      </LauncherTileContent>
                    </div>

                    <a
                      v-for="bm in bookmarkRootLinks"
                      :href="cleanHttpUrl(bm.url) || undefined" target="_blank" rel="noreferrer"
                      :key="bm.id"
                      class="launcher-link"
                      :class="[
                        bm.pendingTargetFolder ? 'peek-moving-out' : bm.badge ? `peek-${bm.badge}` : '',
                        isBookmarkItemFocused(bm.id) ? 'peek-focus' : '',
                      ]"
                      :data-peek-bm-item="bm.id"
                      :title="bm.pendingTargetFolder ? `${bm.title} → 待移入「${bm.pendingTargetFolder}」\n${bm.url}` : `${bm.title}\n${bm.url}`"
                    >
                      <LauncherTileContent :link="bm">
                        <span v-if="pendingAnnotations.bookmarkLinks.get(bm.id)" class="peek-corner-badge moved">
                          {{ pendingAnnotations.bookmarkLinks.get(bm.id) }}
                        </span>
                        <span v-else-if="bm.pendingTargetFolder" class="peek-corner-badge moved">
                          → {{ bm.pendingTargetFolder }}
                        </span>
                        <span v-else-if="bm.badge" class="peek-corner-badge" :class="bm.badge">
                          {{ bm.badge === 'applied' ? '✓' : '移入' }}
                        </span>
                      </LauncherTileContent>
                    </a>
                  </div>

                  <p v-else class="mini-empty">
                    该书签栏板块下暂无目录或书签。
                  </p>

                  <!-- 书签 -> 目标书签文件夹 动态虚线流向层 -->
                  <svg v-if="connectorLines.length" class="org-flow-svg" aria-hidden="true">
                    <defs>
                      <marker id="org-bm-flow-arrow" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#0284c7" />
                      </marker>
                      <marker id="org-bm-flow-arrow-focus" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#0ea5e9" />
                      </marker>
                    </defs>
                    <g v-for="line in connectorLines" :key="line.id" :class="{ focused: line.focused }">
                      <path :d="line.path" class="org-flow-halo" />
                      <path
                        :d="line.path"
                        class="org-flow-path"
                        :marker-end="line.focused ? 'url(#org-bm-flow-arrow-focus)' : 'url(#org-bm-flow-arrow)'"
                      />
                      <circle :cx="line.sx" :cy="line.sy" r="2.8" class="org-flow-dot" />
                    </g>
                  </svg>
                </div>

                <!-- 底部展开书签文件夹白卡（不替换上方主网格） -->
                <section v-if="openedBookmarkFolder" class="org-folder-drawer" aria-label="书签文件夹展开预览">
                  <header class="org-folder-drawer-head">
                    <div class="org-folder-drawer-title">
                      <button
                        v-if="openedBookmarkFolder.parentId && openedBookmarkFolder.parentId !== currentBookmarkRoot.id && openedBookmarkFolder.parentId !== '0'"
                        type="button"
                        class="org-folder-icon-btn back"
                        title="返回上一级文件夹"
                        @click="goUpBookmarkFolder"
                      >
                        ‹
                      </button>
                      <h3>{{ openedBookmarkFolder.title }}</h3>
                      <span v-if="openedBookmarkFolder.badge === 'new'" class="drawer-state-pill new">+待建</span>
                      <span v-else-if="openedBookmarkFolder.badge === 'applied'" class="drawer-state-pill applied">✓已建</span>
                    </div>
                    <div class="org-folder-drawer-actions">
                      <span class="org-folder-icon-btn plus" aria-hidden="true">+</span>
                      <button
                        type="button"
                        class="org-folder-icon-btn close"
                        title="关闭文件夹"
                        aria-label="关闭文件夹"
                        @click="openedBookmarkFolderId = ''"
                      >
                        <AppIcon name="close" :size="13" />
                      </button>
                    </div>
                  </header>
                  <div class="org-folder-drawer-body">
                    <div
                      v-if="openedBookmarkChildFolders.length || openedBookmarkFolder.items.length"
                      class="launcher-items launcher-site-items org-preview-grid"
                    >
                      <div
                        v-for="child in openedBookmarkChildFolders"
                        :key="child.id"
                        class="launcher-folder size-small"
                        :class="[child.badge ? `peek-${child.badge}` : '', isBookmarkFolderFocused(child.id, child.title) ? 'peek-focus' : '']"
                        :data-peek-bm-folder="child.title"
                        :data-peek-bm-id="child.id"
                        role="button"
                        tabindex="0"
                        @click="openedBookmarkFolderId = child.id"
                        @keydown.enter.prevent="openedBookmarkFolderId = child.id"
                      >
                        <LauncherTileContent :folder="buildBookmarkFolderTileData(child)" size="small">
                          <span v-if="child.badge" class="peek-corner-badge" :class="child.badge">
                            {{ child.badge === 'applied' ? '✓已建' : '+待建' }}
                          </span>
                        </LauncherTileContent>
                      </div>

                      <a
                        v-for="item in openedBookmarkFolder.items"
                        :href="cleanHttpUrl(item.url) || undefined" target="_blank" rel="noreferrer"
                        :key="item.id"
                        class="launcher-link"
                        :class="[item.badge ? `peek-${item.badge}` : '', isBookmarkItemFocused(item.id) ? 'peek-focus' : '']"
                        :data-peek-bm-item="item.id"
                        :title="`${item.title}\n${item.url}`"
                      >
                        <LauncherTileContent :link="item">
                          <span v-if="pendingAnnotations.bookmarkLinks.get(item.id)" class="peek-corner-badge moved">
                            {{ pendingAnnotations.bookmarkLinks.get(item.id) }}
                          </span>
                          <span v-else-if="item.badge" class="peek-corner-badge" :class="item.badge">
                            {{ item.badge === 'applied' ? '✓' : '移入' }}
                          </span>
                        </LauncherTileContent>
                      </a>
                    </div>
                    <p v-else class="mini-empty">暂无书签，审批移入后将在此处显示</p>
                  </div>
                </section>
              </div>
            </div>
          </div>

          <!-- 仿真 AI 鼠标指针（随悬停步骤或实时扫描平滑移动） -->
          <div
            v-if="cursorPos.visible && cursorTooltip"
            class="peek-cursor"
            :style="{ transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)` }"
          >
            <span :key="pulseKey" class="peek-cursor-ripple"></span>
            <svg class="peek-cursor-arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4.5 3.5l14.5 7.2-6.2 1.8-3.1 5.9L4.5 3.5z" fill="var(--window-focus-color, #0ea5e9)" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
            </svg>
            <span class="peek-cursor-tag">{{ cursorTooltip }}</span>
          </div>
        </div>

        <OrganizerPeekChecklist
          v-model:hovered-step-id="hoveredStepId"
          v-model:batch-confirm="batchConfirm"
          v-model:edit-folder-name="editFolderName"
          :steps="steps"
          :preview-steps="previewSteps"
          :pending-count="pendingCount"
          :applied-count="appliedCount"
          :busy-step-id="busyStepId"
          :applying-all="applyingAll"
          :uncertain="uncertain"
          :is-live-generating="isLiveGenerating"
          :generation-error="generationError"
          :step-notice="stepNotice"
          :step-error="stepError"
          :live-timeline="liveTimeline"
          :editing-step-id="editingStepId"
          @focus-step="focusStepPreview"
          @apply-step="applyStep"
          @apply-all="applyAllRemaining"
          @undo-step="undoStep"
          @start-edit-step="startEditStep"
          @toggle-skip-step="toggleSkipStep"
        />
      </div>
    </section>
  </Teleport>
</template>

<style scoped src="./organizer-peek-modal.css"></style>
