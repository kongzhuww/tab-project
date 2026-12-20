<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { EmployeeRunRecord, GitHubOrganizerPlanStep } from './employee-contract';
import { callEmployeeBackend } from './employee-client';
import { computeGitHubOrganizerPreview } from './github-organizer';
import { onImeEnter } from '../core/ime-keyboard';
import { useWindowDraggable } from '../sdk/ui';
import { getGlassSurfaceProps } from '../toolkit';

declare const chrome: any;

const modalGlass = getGlassSurfaceProps({ role: 'modal', active: true, radius: 16 });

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

const { panelRef, headerRef, initialStyle, onHeaderPointerDown } = useWindowDraggable({
  windowId: 'github-organizer-approval',
  managed: false,
  defaultWidth: 1080,
  defaultHeight: 700,
  minWidth: 520,
  minHeight: 400,
});

const localRun = ref<EmployeeRunRecord | null>(null);
const activeRun = computed(() => (localRun.value?.id === props.latestRun?.id ? localRun.value : props.latestRun));

const previewMode = ref<'proposal' | 'actual'>('proposal');
const selectedFolder = ref<string>('__uncat__');
const busyStepId = ref('');
const applyingAll = ref(false);
const batchConfirm = ref(false);
const stepNotice = ref('');
const stepError = ref('');
const editingStepId = ref('');
const editFolderName = ref('');

watch(
  () => props.latestRun,
  (next, previous) => {
    if (next?.id !== previous?.id) {
      localRun.value = null;
      editingStepId.value = '';
      batchConfirm.value = false;
      stepNotice.value = '';
      stepError.value = '';
    } else if (next && (next.organizerRevision || 0) >= (localRun.value?.organizerRevision || 0)) {
      localRun.value = next;
    }
  }
);

const snapshot = computed(() => activeRun.value?.githubSnapshot || null);
const steps = computed<GitHubOrganizerPlanStep[]>(() => activeRun.value?.githubPlanSteps || []);

const preview = computed(() => {
  if (!snapshot.value) return null;
  return computeGitHubOrganizerPreview(snapshot.value, steps.value, previewMode.value);
});

watch(
  preview,
  val => {
    if (!val) return;
    if (selectedFolder.value !== '__uncat__' && !val.reposByFolder.has(selectedFolder.value)) {
      selectedFolder.value = val.folders[0]?.name || '__uncat__';
    }
  },
  { immediate: true }
);

const selectedRepos = computed(() => {
  if (!preview.value) return [];
  if (selectedFolder.value === '__uncat__') {
    return preview.value.uncategorizedRepos.map(r => ({ ...r, addedByPlan: false }));
  }
  return preview.value.reposByFolder.get(selectedFolder.value) || [];
});

const pendingSteps = computed(() => steps.value.filter(s => s.status === 'pending' || s.status === 'error'));
const appliedSteps = computed(() => steps.value.filter(s => s.status === 'applied'));
const skippedSteps = computed(() => steps.value.filter(s => s.status === 'skipped'));

function stepTypeBadge(type: GitHubOrganizerPlanStep['type']): string {
  if (type === 'create_folder') return '新建文件夹';
  if (type === 'assign_repo') return '归类仓库';
  if (type === 'move_repo') return '跨夹迁移';
  if (type === 'rename_folder') return '重命名';
  return '移除文件夹';
}

function canEditFolder(step: GitHubOrganizerPlanStep): boolean {
  return ['pending', 'error'].includes(step.status) && step.type !== 'remove_folder';
}

function startEditStep(step: GitHubOrganizerPlanStep) {
  editingStepId.value = step.id;
  editFolderName.value = step.type === 'create_folder'
    ? (step.params.folderName || '')
    : step.type === 'rename_folder'
      ? (step.params.newName || '')
      : (step.params.targetFolder || '');
}

function cancelEditStep() {
  editingStepId.value = '';
  editFolderName.value = '';
}

function focusFolderForStep(step: GitHubOrganizerPlanStep) {
  const target = step.params.folderName || step.params.newName || step.params.targetFolder || step.params.sourceFolder;
  if (target && preview.value?.reposByFolder.has(target)) {
    selectedFolder.value = target;
  }
}

async function applyStep(step: GitHubOrganizerPlanStep) {
  const run = activeRun.value;
  if (!run || busyStepId.value) return;
  busyStepId.value = step.id;
  stepError.value = '';
  stepNotice.value = '';
  const patch = editingStepId.value === step.id && editFolderName.value.trim()
    ? { folderName: editFolderName.value.trim() }
    : undefined;
  try {
    const res = await callEmployeeBackend<{ run: EmployeeRunRecord; note?: string }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'apply-plan-step',
      { runId: run.id, stepId: step.id, patch }
    );
    if (res?.run) localRun.value = res.run;
    stepNotice.value = res?.note || '步骤已生效。';
    editingStepId.value = '';
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '执行失败。';
    emit('updated');
  } finally {
    busyStepId.value = '';
  }
}

async function undoStep(step: GitHubOrganizerPlanStep) {
  const run = activeRun.value;
  if (!run || busyStepId.value) return;
  busyStepId.value = step.id;
  stepError.value = '';
  stepNotice.value = '';
  try {
    const res = await callEmployeeBackend<{ run: EmployeeRunRecord; note?: string }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'undo-plan-step',
      { runId: run.id, stepId: step.id }
    );
    if (res?.run) localRun.value = res.run;
    stepNotice.value = res?.note || '已撤销该步骤。';
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '撤销失败。';
    emit('updated');
  } finally {
    busyStepId.value = '';
  }
}

async function toggleSkipStep(step: GitHubOrganizerPlanStep) {
  const run = activeRun.value;
  if (!run || busyStepId.value) return;
  busyStepId.value = step.id;
  stepError.value = '';
  stepNotice.value = '';
  try {
    const res = await callEmployeeBackend<{ run: EmployeeRunRecord; note?: string }>(
      typeof chrome === 'undefined' ? null : chrome.runtime,
      'skip-plan-step',
      { runId: run.id, stepId: step.id }
    );
    if (res?.run) localRun.value = res.run;
    stepNotice.value = res?.note || '';
    emit('updated');
  } catch (err) {
    stepError.value = err instanceof Error ? err.message : '操作失败。';
  } finally {
    busyStepId.value = '';
  }
}

async function applyAllPending() {
  if (!batchConfirm.value) {
    batchConfirm.value = true;
    return;
  }
  const run = activeRun.value;
  if (!run || applyingAll.value) return;
  batchConfirm.value = false;
  applyingAll.value = true;
  stepError.value = '';
  let okCount = 0;
  try {
    for (const step of [...pendingSteps.value]) {
      const res = await callEmployeeBackend<{ run: EmployeeRunRecord }>(
        typeof chrome === 'undefined' ? null : chrome.runtime,
        'apply-plan-step',
        { runId: run.id, stepId: step.id }
      );
      if (res?.run) localRun.value = res.run;
      okCount++;
    }
    stepNotice.value = `已完成 ${okCount} 条分类步骤，GitHub Star 本地分组已更新。`;
    emit('updated');
  } catch (err) {
    stepError.value = `已生效 ${okCount} 条，后续中断：${err instanceof Error ? err.message : '执行失败'}`;
    emit('updated');
  } finally {
    applyingAll.value = false;
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close');
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <section
    ref="panelRef"
    class="gh-org-modal"
    :class="modalGlass.class"
    :style="[modalGlass.style, initialStyle]"
    role="dialog"
    aria-label="GitHub 仓库分类提案审批"
  >
    <header ref="headerRef" class="gh-org-head" @pointerdown="onHeaderPointerDown">
      <div class="gh-org-head-left">
        <span class="gh-org-dot" :class="{ live: running }"></span>
        <div>
          <strong>{{ employeeName }} · 分类提案审批</strong>
          <small v-if="snapshot">
            账号 {{ snapshot.owner }} · {{ snapshot.folders.length }} 个已有文件夹 · {{ snapshot.repos.length }} 个 Star 仓库（仅写本地分组，不改远端）
          </small>
          <small v-else>只读盘点本机 GitHub Star 缓存并生成逐条可撤销的分类建议</small>
        </div>
      </div>
      <div class="gh-org-head-actions" @pointerdown.stop>
        <button v-if="backendStale" type="button" class="gh-org-btn warn" @click="emit('reloadExtension')">重载扩展</button>
        <button
          type="button"
          class="gh-org-btn primary"
          :disabled="running || applyingAll"
          @click="emit('runNow', employeeId)"
        >
          {{ running ? '正在分析仓库…' : '重新生成提案' }}
        </button>
        <button type="button" class="gh-org-btn" aria-label="关闭" @click="emit('close')">关闭</button>
      </div>
    </header>

    <div v-if="generationError" class="gh-org-alert err">{{ generationError }}</div>
    <div v-else-if="stepError" class="gh-org-alert err">{{ stepError }}</div>
    <div v-else-if="stepNotice" class="gh-org-alert ok">{{ stepNotice }}</div>

    <div class="gh-org-body">
      <!-- 左侧：本地文件夹树与仓库预览 -->
      <div class="gh-org-stage">
        <div class="gh-org-stage-bar">
          <div class="gh-org-mode-tabs">
            <button type="button" :class="{ active: previewMode === 'proposal' }" @click="previewMode = 'proposal'">
              提案后预览
            </button>
            <button type="button" :class="{ active: previewMode === 'actual' }" @click="previewMode = 'actual'">
              当前真实状态
            </button>
          </div>
          <span v-if="preview" class="gh-org-stage-stat">
            未分组 {{ preview.uncategorizedCount }} · 文件夹 {{ preview.folders.length }}
          </span>
        </div>

        <div v-if="running && !preview" class="gh-org-empty">
          正在盘点本地 GitHub Star 仓库并请求大模型生成分类建议…
        </div>
        <div v-else-if="!preview" class="gh-org-empty">
          暂无分类提案，点击右上角「重新生成提案」开始盘点。
        </div>
        <div v-else class="gh-org-split">
          <aside class="gh-org-folder-list">
            <button
              type="button"
              class="gh-org-folder-item"
              :class="{ active: selectedFolder === '__uncat__' }"
              @click="selectedFolder = '__uncat__'"
            >
              <span class="gh-org-folder-name">未分组仓库</span>
              <span class="gh-org-folder-count">{{ preview.uncategorizedCount }}</span>
            </button>
            <button
              v-for="folder in preview.folders"
              :key="folder.name"
              type="button"
              class="gh-org-folder-item"
              :class="{ active: selectedFolder === folder.name }"
              @click="selectedFolder = folder.name"
            >
              <span class="gh-org-folder-name">
                <i class="gh-org-folder-svg" aria-hidden="true"></i>
                <span class="gh-org-folder-label">{{ folder.name }}</span>
                <em v-if="folder.isNew" class="gh-org-tag new">新</em>
                <em v-else-if="folder.isRenamed" class="gh-org-tag renamed">改</em>
              </span>
              <span class="gh-org-folder-count">{{ folder.count }}</span>
            </button>
          </aside>

          <div class="gh-org-repo-list">
            <div class="gh-org-repo-head">
              <strong>{{ selectedFolder === '__uncat__' ? '未分组仓库' : selectedFolder }}</strong>
              <span>{{ selectedRepos.length }} 个仓库</span>
            </div>
            <div v-if="!selectedRepos.length" class="gh-org-empty small">该文件夹下暂无仓库</div>
            <div v-else class="gh-org-repo-items">
              <div
                v-for="repo in selectedRepos"
                :key="repo.fullName"
                class="gh-org-repo-row"
                :class="{ planned: repo.addedByPlan }"
              >
                <div class="gh-org-repo-title">
                  <strong>{{ repo.fullName }}</strong>
                  <span v-if="repo.addedByPlan" class="gh-org-tag new">提案归入</span>
                  <span v-if="repo.language" class="gh-org-lang">{{ repo.language }}</span>
                </div>
                <p v-if="repo.description" class="gh-org-repo-desc">{{ repo.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：逐条审批清单 -->
      <aside class="gh-org-checklist">
        <div class="gh-org-summary">
          <strong>提案概览</strong>
          <p>{{ activeRun?.planSummary || '点击「重新生成提案」后将在此列出逐条待审批步骤。' }}</p>
          <div class="gh-org-counts">
            <span class="pill pending">待批 {{ pendingSteps.length }}</span>
            <span class="pill applied">已生效 {{ appliedSteps.length }}</span>
            <span class="pill skipped">已跳过 {{ skippedSteps.length }}</span>
          </div>
        </div>

        <div class="gh-org-steps">
          <div v-if="!steps.length" class="gh-org-empty small">暂无待审批步骤</div>
          <article
            v-for="step in steps"
            :key="step.id"
            class="gh-org-step"
            :class="`is-${step.status}`"
            @mouseenter="focusFolderForStep(step)"
          >
            <div class="gh-org-step-top">
              <span class="gh-org-step-num">#{{ step.order }}</span>
              <span class="gh-org-step-type" :class="`type-${step.type}`">{{ stepTypeBadge(step.type) }}</span>
              <span class="gh-org-step-status">{{
                step.status === 'applied' ? '已生效'
                : step.status === 'skipped' ? '已跳过'
                : step.status === 'undone' ? '已撤销'
                : step.status === 'error' ? '失败'
                : '待审批'
              }}</span>
            </div>

            <div class="gh-org-step-title">{{ step.title }}</div>
            <p v-if="step.reason" class="gh-org-step-reason">{{ step.reason }}</p>
            <p v-if="step.params.repoDescription" class="gh-org-step-desc">{{ step.params.repoDescription }}</p>
            <p v-if="step.errorMessage" class="gh-org-step-err">{{ step.errorMessage }}</p>

            <div v-if="editingStepId === step.id" class="gh-org-edit-row">
              <input
                v-model="editFolderName"
                type="text"
                maxlength="100"
                placeholder="输入目标文件夹名（支持 父级/子级）"
                @keydown="onImeEnter($event, () => applyStep(step))"
                @keydown.esc.stop="cancelEditStep"
              />
              <button type="button" class="gh-org-mini primary" :disabled="Boolean(busyStepId)" @click="applyStep(step)">保存并生效</button>
              <button type="button" class="gh-org-mini" @click="cancelEditStep">取消</button>
            </div>

            <div v-else class="gh-org-step-actions">
              <template v-if="step.status === 'pending' || step.status === 'error'">
                <button
                  type="button"
                  class="gh-org-mini primary"
                  :disabled="Boolean(busyStepId) || applyingAll"
                  @click="applyStep(step)"
                >
                  {{ busyStepId === step.id ? '执行中…' : '确认生效' }}
                </button>
                <button
                  v-if="canEditFolder(step)"
                  type="button"
                  class="gh-org-mini"
                  :disabled="Boolean(busyStepId) || applyingAll"
                  @click="startEditStep(step)"
                >
                  改目标夹
                </button>
                <button
                  type="button"
                  class="gh-org-mini"
                  :disabled="Boolean(busyStepId) || applyingAll"
                  @click="toggleSkipStep(step)"
                >
                  跳过
                </button>
              </template>
              <template v-else-if="step.status === 'applied'">
                <button
                  type="button"
                  class="gh-org-mini"
                  :disabled="Boolean(busyStepId) || applyingAll"
                  @click="undoStep(step)"
                >
                  {{ busyStepId === step.id ? '撤销中…' : '撤销' }}
                </button>
              </template>
              <template v-else-if="step.status === 'skipped'">
                <button
                  type="button"
                  class="gh-org-mini"
                  :disabled="Boolean(busyStepId) || applyingAll"
                  @click="toggleSkipStep(step)"
                >
                  恢复待批
                </button>
              </template>
            </div>
          </article>
        </div>

        <footer v-if="pendingSteps.length" class="gh-org-checklist-foot">
          <button
            type="button"
            class="gh-org-btn"
            :class="batchConfirm ? 'emerald' : 'primary'"
            :disabled="applyingAll || Boolean(busyStepId)"
            @click="applyAllPending"
          >
            {{
              applyingAll
                ? '正在批量生效…'
                : batchConfirm
                  ? `再次点击确认执行全部 ${pendingSteps.length} 步`
                  : `一键生效全部待批（${pendingSteps.length} 步）`
            }}
          </button>
          <button v-if="batchConfirm" type="button" class="gh-org-btn" @click="batchConfirm = false">取消</button>
        </footer>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.gh-org-modal {
  position: fixed;
  z-index: 2150;
  max-width: calc(100vw - 24px);
  max-height: calc(100dvh - 40px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: var(--text, var(--text));
  background: var(--panel, var(--panel));
}
.gh-org-head {
  touch-action: none;
  cursor: move;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
}
.gh-org-head-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.gh-org-head-left strong { display: block; font-size: 13.5px; font-weight: 650; color: var(--heading, var(--heading)); }
.gh-org-head-left small { display: block; font-size: 11.5px; color: var(--muted, var(--muted)); }
.gh-org-dot { width: 9px; height: 9px; border-radius: 50%; background: #0ea5e9; flex: none; }
.gh-org-dot.live { background: var(--brand-success); box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.2); }
.gh-org-head-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.gh-org-btn {
  border: 1px solid var(--border, var(--border-strong));
  border-radius: 8px;
  padding: 6px 12px;
  font: inherit;
  font-size: 12px;
  font-weight: 550;
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  cursor: pointer;
}
.gh-org-btn.primary {
  background: linear-gradient(135deg, #0ea5e9, var(--brand-accent));
  border-color: var(--brand-accent);
  color: #ffffff;
  font-weight: 600;
}
.gh-org-btn.emerald {
  background: linear-gradient(135deg, var(--brand-success), #059669);
  border-color: var(--tp-status-success-fg);
  color: #ffffff;
  font-weight: 600;
}
.gh-org-btn.warn { background: #fef3c7; border-color: var(--tp-status-warning); color: #92400e; }
.gh-org-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.gh-org-alert { padding: 8px 16px; font-size: 12px; border-bottom: 1px solid var(--border, var(--border)); }
.gh-org-alert.err { background: rgba(239, 68, 68, 0.08); color: var(--tp-control-danger-fg); }
.gh-org-alert.ok { background: rgba(16, 185, 129, 0.1); color: var(--tp-status-success-fg); }
.gh-org-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(350px, 1fr);
}
.gh-org-stage {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
}
.gh-org-stage-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--border, #e6ecf3);
}
.gh-org-mode-tabs {
  display: inline-flex;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  background: var(--surface, var(--surface));
}
.gh-org-mode-tabs button {
  border: 0;
  border-radius: 7px;
  padding: 4px 10px;
  font: inherit;
  font-size: 11.5px;
  background: transparent;
  color: var(--muted, var(--muted));
  cursor: pointer;
}
.gh-org-mode-tabs button.active {
  background: var(--panel, var(--panel));
  color: var(--brand-accent);
  font-weight: 650;
  box-shadow: 0 1px 3px rgba(2, 132, 199, 0.12);
}
.gh-org-stage-stat { font-size: 11.5px; color: var(--muted, var(--muted)); font-variant-numeric: tabular-nums; }
.gh-org-split {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
}
.gh-org-folder-list {
  overflow-y: auto;
  padding: 8px;
  border-right: 1px solid var(--border, #eef2f6);
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.gh-org-folder-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 7px 9px;
  background: transparent;
  color: var(--text, var(--text));
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.gh-org-folder-item:hover { background: rgba(14, 165, 233, 0.06); }
.gh-org-folder-item.active {
  background: rgba(14, 165, 233, 0.11);
  border-color: rgba(2, 132, 199, 0.25);
  color: var(--brand-accent);
  font-weight: 650;
}
.gh-org-folder-name { display: inline-flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
.gh-org-folder-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gh-org-folder-svg {
  width: 15px;
  height: 15px;
  flex: none;
  background: no-repeat center / contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23f59e0b' d='M3 6.5A2.5 2.5 0 0 1 5.5 4h4.17a2 2 0 0 1 1.42.59l1.32 1.32c.38.38.89.59 1.42.59H18.5A2.5 2.5 0 0 1 21 9v8.5A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-11Z'/%3E%3Cpath fill='%23fbbf24' d='M3 9.5A1.5 1.5 0 0 1 4.5 8h15A1.5 1.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-8Z'/%3E%3C/svg%3E");
}
.gh-org-folder-count { font-size: 11px; color: var(--muted, var(--dim)); font-variant-numeric: tabular-nums; }
.gh-org-tag {
  font-style: normal;
  font-size: 10px;
  font-weight: 650;
  padding: 1px 5px;
  border-radius: 999px;
  flex: none;
}
.gh-org-tag.new { background: rgba(16, 185, 129, 0.14); color: var(--tp-status-success-fg); }
.gh-org-tag.renamed { background: rgba(245, 158, 11, 0.14); color: var(--tp-status-warning-fg); }
.gh-org-repo-list { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.gh-org-repo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border, #eef2f6);
  font-size: 12px;
}
.gh-org-repo-head span { color: var(--muted, var(--muted)); }
.gh-org-repo-items { flex: 1; overflow-y: auto; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
.gh-org-repo-row {
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--border, #e5e8ef);
  background: var(--panel, var(--panel));
}
.gh-org-repo-row.planned {
  border-color: rgba(16, 185, 129, 0.35);
  background: rgba(16, 185, 129, 0.05);
}
.gh-org-repo-title { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; }
.gh-org-repo-title strong { color: var(--heading, var(--heading)); word-break: break-all; }
.gh-org-lang { font-size: 10.5px; color: var(--muted, var(--muted)); margin-left: auto; }
.gh-org-repo-desc { margin: 4px 0 0; font-size: 11.5px; color: var(--muted, var(--muted)); line-height: 1.4; }
.gh-org-checklist {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--surface, var(--surface));
}
.gh-org-summary {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
}
.gh-org-summary strong { font-size: 12.5px; color: var(--heading, var(--heading)); }
.gh-org-summary p { margin: 4px 0 8px; font-size: 12px; line-height: 1.5; color: var(--muted, #52627a); }
.gh-org-counts { display: flex; gap: 6px; flex-wrap: wrap; }
.gh-org-counts .pill { padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }
.gh-org-counts .pill.pending { background: rgba(14, 165, 233, 0.12); color: var(--brand-accent); }
.gh-org-counts .pill.applied { background: rgba(16, 185, 129, 0.12); color: var(--tp-status-success-fg); }
.gh-org-counts .pill.skipped { background: var(--surface, var(--surface-hover)); color: var(--muted, var(--muted)); }
.gh-org-steps {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.gh-org-step {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.gh-org-step.is-applied { border-color: rgba(16, 185, 129, 0.35); background: rgba(16, 185, 129, 0.04); }
.gh-org-step.is-skipped, .gh-org-step.is-undone { opacity: 0.65; }
.gh-org-step.is-error { border-color: rgba(239, 68, 68, 0.35); }
.gh-org-step-top { display: flex; align-items: center; gap: 6px; font-size: 11px; }
.gh-org-step-num { font-weight: 700; color: var(--muted, var(--muted)); }
.gh-org-step-type { padding: 1px 6px; border-radius: 5px; font-weight: 600; background: rgba(14, 165, 233, 0.1); color: var(--brand-accent); }
.gh-org-step-type.type-create_folder { background: rgba(16, 185, 129, 0.12); color: var(--tp-status-success-fg); }
.gh-org-step-type.type-remove_folder { background: rgba(239, 68, 68, 0.1); color: var(--tp-surface-danger); }
.gh-org-step-status { margin-left: auto; color: var(--muted, var(--muted)); }
.gh-org-step-title { font-size: 12.5px; font-weight: 600; color: var(--heading, var(--heading)); word-break: break-word; }
.gh-org-step-reason { margin: 0; font-size: 11.5px; color: var(--muted, var(--muted)); line-height: 1.4; }
.gh-org-step-desc { margin: 0; font-size: 11px; color: var(--muted, var(--dim)); }
.gh-org-step-err { margin: 0; font-size: 11px; color: var(--tp-control-danger-fg); }
.gh-org-step-actions { display: flex; align-items: center; gap: 6px; margin-top: 3px; }
.gh-org-edit-row { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
.gh-org-edit-row input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--border, var(--border-strong));
  border-radius: 7px;
  padding: 5px 8px;
  font: inherit;
  font-size: 11.5px;
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
}
.gh-org-edit-row input:focus {
  outline: none;
  border-color: var(--window-focus-color, #0ea5e9);
}
.gh-org-mini {
  border: 1px solid var(--border, var(--border-strong));
  border-radius: 7px;
  padding: 4px 9px;
  font: inherit;
  font-size: 11px;
  font-weight: 550;
  background: var(--panel, var(--panel));
  color: var(--text, var(--text));
  cursor: pointer;
}
.gh-org-mini.primary {
  border-color: var(--brand-accent);
  background: var(--brand-accent);
  color: #ffffff;
}
.gh-org-mini.primary:hover:not(:disabled) { background: var(--brand-accent-hover); }
.gh-org-mini:disabled { opacity: 0.5; cursor: not-allowed; }
.gh-org-checklist-foot {
  padding: 10px 12px;
  border-top: 1px solid var(--border, var(--border));
  background: var(--panel, var(--panel));
  display: flex;
  align-items: center;
  gap: 8px;
}
.gh-org-checklist-foot .gh-org-btn { flex: 1; }
.gh-org-empty { padding: 36px 20px; text-align: center; font-size: 12.5px; color: var(--muted, var(--muted)); }
.gh-org-empty.small { padding: 20px 12px; font-size: 12px; }
</style>
