<script setup lang="ts">
import type { OrganizerPlanStep } from './employee-contract';
import { actionTypeLabel } from './organizer-peek-helpers';

defineProps<{
  steps: OrganizerPlanStep[];
  previewSteps: OrganizerPlanStep[];
  pendingCount: number;
  appliedCount: number;
  hoveredStepId?: string;
  busyStepId: string;
  applyingAll: boolean;
  uncertain: boolean;
  isLiveGenerating: boolean;
  batchConfirm: boolean;
  generationError?: string;
  stepNotice: string;
  stepError: string;
  liveTimeline: string[];
  editingStepId: string;
  editFolderName: string;
}>();

const emit = defineEmits<{
  'update:hoveredStepId': [id: string | undefined];
  'update:batchConfirm': [val: boolean];
  'update:editFolderName': [val: string];
  'focus-step': [step: OrganizerPlanStep];
  'apply-step': [step: OrganizerPlanStep];
  'apply-all': [];
  'undo-step': [step: OrganizerPlanStep];
  'start-edit-step': [step: OrganizerPlanStep];
  'toggle-skip-step': [step: OrganizerPlanStep];
}>();
</script>

<template>
  <!-- 右侧：Todoist 式逐条待审批清单 -->
  <aside class="org-checklist" data-peek-target="org-approval">
    <div class="checklist-head">
      <div>
        <strong>整理待办清单</strong>
        <small>点击圆圈才生效 · 待批 {{ pendingCount }} · 已生效 {{ appliedCount }}</small>
      </div>
      <button
        v-if="pendingCount > 0 && !isLiveGenerating"
        type="button"
        class="apply-all-btn"
        :disabled="applyingAll || Boolean(busyStepId) || uncertain || Boolean(editingStepId)"
        @click="emit('apply-all')"
      >
        {{ applyingAll ? '执行中…' : `全部生效 (${pendingCount})` }}
      </button>
    </div>

    <div v-if="batchConfirm" class="step-toast confirm-box">
      <span>将按顺序执行剩余 {{ pendingCount }} 步（已跳过项不执行）。</span>
      <div class="confirm-btns">
        <button type="button" class="org-btn primary" @click="emit('apply-all')">确认全部生效</button>
        <button type="button" class="org-btn subtle" @click="emit('update:batchConfirm', false)">取消</button>
      </div>
    </div>
    <p v-if="generationError" class="step-toast err" role="alert">提案生成失败：{{ generationError }}</p>
    <p v-if="stepNotice" class="step-toast ok" role="status">{{ stepNotice }}</p>
    <p v-if="stepError" class="step-toast err" role="alert">{{ stepError }}</p>

    <div v-if="isLiveGenerating && liveTimeline.length" class="live-steps">
      <div v-for="(line, i) in liveTimeline" :key="i" class="live-step-row">
        <span class="live-dot" />
        <span>{{ line }}</span>
      </div>
    </div>

    <div v-if="steps.length" class="todo-list">
      <article
        v-for="step in previewSteps"
        :key="step.id"
        class="todo-item"
        :class="[step.status, { active: hoveredStepId === step.id }]"
        @mouseenter="emit('focus-step', step)"
        @mouseleave="emit('update:hoveredStepId', undefined)"
      >
        <button
          type="button"
          class="todo-check"
          :disabled="Boolean(busyStepId) || applyingAll || isLiveGenerating || !['pending', 'error'].includes(step.status)"
          :title="step.status === 'applied' ? '已写入生效' : '点击立即生效这一步'"
          @click="emit('apply-step', step)"
        >
          <span v-if="busyStepId === step.id">…</span>
          <span v-else-if="step.status === 'applied'">✓</span>
        </button>

        <div class="todo-main" @click="emit('focus-step', step)">
          <div class="todo-top">
            <span class="step-num">#{{ step.order }}</span>
            <span class="type-tag" :class="step.type">{{ actionTypeLabel(step) }}</span>
            <span v-if="step.status === 'applied'" class="status-tag applied">✓ 已生效</span>
            <span v-else-if="step.status === 'skipped'" class="status-tag skipped">已跳过</span>
            <span v-else-if="step.status === 'undone'" class="status-tag skipped">已撤销</span>
            <span v-else-if="step.status === 'applying' || step.status === 'undoing'" class="status-tag skipped">未完成</span>
          </div>
          <div class="todo-title">{{ step.title }}</div>
          <p v-if="step.dependsOn?.length" class="todo-dep">
            前置步骤：{{ step.dependsOn.map(id => `#${steps.find(s => s.id === id)?.order || '?'}`).join('、') }}
          </p>
          <p v-if="step.reason" class="todo-reason">{{ step.reason }}</p>
          <p v-if="step.errorMessage && !stepError.includes(step.errorMessage)" class="todo-err">{{ step.errorMessage }}</p>

          <div v-if="editingStepId === step.id" class="todo-edit-row">
            <input
              :value="editFolderName"
              type="text"
              maxlength="40"
              placeholder="修改名称"
              @input="emit('update:editFolderName', ($event.target as HTMLInputElement).value)"
            />
          </div>

          <div class="todo-ops">
            <button
              v-if="step.status === 'applied' && step.undo"
              type="button"
              class="op-btn subtle"
              :disabled="Boolean(busyStepId) || applyingAll || isLiveGenerating"
              @click="emit('undo-step', step)"
            >
              ↶ 撤销此步
            </button>
            <template v-else-if="['pending', 'error', 'skipped'].includes(step.status)">
              <button
                type="button"
                class="op-btn apply"
                :disabled="Boolean(busyStepId) || applyingAll || isLiveGenerating || step.status === 'skipped'"
                @click="emit('apply-step', step)"
              >
                {{ busyStepId === step.id ? '写入中…' : '点击生效' }}
              </button>
              <button
                v-if="step.status !== 'skipped' && step.type === 'create_bookmark_folder'"
                type="button"
                class="op-btn"
                :disabled="Boolean(busyStepId) || applyingAll || isLiveGenerating"
                @click="emit('start-edit-step', step)"
              >
                {{ editingStepId === step.id ? '完成编辑' : '改名' }}
              </button>
              <button
                type="button"
                class="op-btn subtle"
                :disabled="Boolean(busyStepId) || applyingAll || isLiveGenerating"
                @click="emit('toggle-skip-step', step)"
              >
                {{ step.status === 'skipped' ? '恢复' : '跳过' }}
              </button>
            </template>
          </div>
        </div>
      </article>
    </div>

    <div v-else-if="!isLiveGenerating" class="todo-empty">
      <p>暂无待审批建议</p>
      <small>点右上角「↻ 重新盘点提案」生成整理步骤，或调整专员提示词后重试。</small>
    </div>
  </aside>
</template>

<style scoped>
.org-btn {
  border: 1px solid var(--border, #cbd5e1);
  border-radius: 8px;
  padding: 6px 11px;
  font-size: 12px;
  background: var(--panel, #ffffff);
  color: inherit;
  cursor: pointer;
}
.org-btn.primary {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: #fff;
  font-weight: 600;
}
.org-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.org-checklist {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  padding: 14px;
  gap: 10px;
  background: var(--panel, #ffffff);
}
.checklist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.checklist-head strong {
  display: block;
  font-size: 13.5px;
}
.checklist-head small {
  display: block;
  font-size: 11px;
  color: var(--muted, #64748b);
}
.apply-all-btn {
  border: 0;
  border-radius: 8px;
  padding: 6px 11px;
  font-size: 11.5px;
  font-weight: 600;
  background: var(--brand-success);
  color: #fff;
  cursor: pointer;
}
.apply-all-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.step-toast {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 11.5px;
}
.step-toast.ok {
  background: rgba(16, 185, 129, 0.12);
  color: var(--tp-status-success-fg);
}
.step-toast.err {
  background: rgba(239, 68, 68, 0.12);
  color: var(--tp-control-danger-fg);
}
.step-toast.confirm-box {
  background: rgba(245, 158, 11, 0.12);
  color: #92400e;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.confirm-btns {
  display: flex;
  gap: 6px;
}
.live-steps {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--surface, #f8fafc);
  font-size: 11.5px;
}
.live-step-row {
  display: flex;
  align-items: center;
  gap: 7px;
}
.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #0ea5e9;
}
.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.todo-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 11px;
  border-radius: 11px;
  border: 1px solid var(--border, #e2e8f0);
  background: var(--surface, #f8fafc);
  transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.todo-item.active {
  border-color: #0ea5e9;
  box-shadow: 0 4px 12px rgba(14, 165, 233, 0.1);
}
.todo-item.applied {
  background: rgba(16, 185, 129, 0.06);
  border-color: rgba(16, 185, 129, 0.35);
}
.todo-item.skipped {
  opacity: 0.62;
}
.todo-check {
  width: 20px;
  height: 20px;
  flex: none;
  margin-top: 2px;
  border-radius: 50%;
  border: 2px solid var(--muted);
  background: var(--panel, #fff);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.todo-check:hover:not(:disabled) {
  border-color: var(--brand-success);
  background: rgba(16, 185, 129, 0.1);
}
.todo-item.applied .todo-check {
  background: var(--brand-success);
  border-color: var(--brand-success);
}
.todo-main {
  flex: 1;
  min-width: 0;
}
.todo-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}
.step-num {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--muted, #64748b);
}
.type-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(14, 165, 233, 0.13);
  color: var(--brand-accent-hover);
}
.status-tag {
  margin-left: auto;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 6px;
}
.status-tag.applied {
  background: rgba(16, 185, 129, 0.16);
  color: var(--tp-status-success-fg);
}
.status-tag.skipped {
  background: rgba(100, 116, 139, 0.14);
  color: var(--muted);
}
.todo-title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.todo-item.applied .todo-title {
  text-decoration: line-through;
  color: var(--muted, #64748b);
}
.todo-dep {
  margin: 3px 0 0;
  font-size: 10.5px;
  color: var(--tp-control-warning-fg);
}
.todo-reason {
  margin: 3px 0 0;
  font-size: 11px;
  color: var(--muted, #64748b);
  line-height: 1.45;
}
.todo-err {
  margin: 4px 0 0;
  font-size: 11px;
  color: var(--tp-control-danger-fg);
}
.todo-edit-row {
  display: flex;
  gap: 6px;
  margin-top: 6px;
}
.todo-edit-row input {
  flex: 1;
  min-width: 0;
  padding: 4px 7px;
  border-radius: 6px;
  border: 1px solid var(--border, #cbd5e1);
  font-size: 11.5px;
}
.todo-ops {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 7px;
  flex-wrap: wrap;
}
.op-btn {
  border: 1px solid var(--border, #cbd5e1);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  background: var(--panel, #fff);
  color: inherit;
  cursor: pointer;
}
.op-btn.apply {
  border-color: var(--brand-success);
  background: rgba(16, 185, 129, 0.12);
  color: var(--tp-status-success-fg);
  font-weight: 600;
}
.todo-empty {
  margin: auto;
  text-align: center;
  font-size: 12.5px;
  color: var(--muted, #64748b);
}
</style>
