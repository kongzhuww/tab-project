<script setup lang="ts">
import type { AiSchedule } from './schedule-contract';
import type { getGlassSurfaceProps } from '../toolkit';
import { splitJobHeadline } from './ai-schedule-helpers';
import MessageMarkdown from './MessageMarkdown.vue';

type GlassProps = ReturnType<typeof getGlassSurfaceProps>;

defineProps<{
  readingJob: AiSchedule | null;
  copyOk: boolean;
  drawerGlass: GlassProps;
  guideModalGlass: GlassProps;
  runGuide: {
    open: boolean;
    title: string;
    desc: string;
    reason: 'auto-unconfigured' | 'missing-api' | 'missing-native';
    job: AiSchedule | null;
  };
  agentText: (job: AiSchedule) => string;
}>();

const emit = defineEmits<{
  'close-report': [];
  'copy-report': [content?: string];
  'close-guide': [];
  'continue-fallback': [];
  'open-settings': [tab: 'deepseek' | 'native'];
}>();
</script>

<template>
  <!-- 报告浮层阅读抽屉 -->
  <aside
    v-if="readingJob"
    class="auto-report-drawer"
    :class="drawerGlass.class"
    :style="drawerGlass.style"
    aria-label="自动化执行报告"
  >
    <header class="auto-report-head">
      <div>
        <strong>{{ splitJobHeadline(readingJob.prompt).head }}</strong>
        <small>{{ agentText(readingJob) }} · {{ readingJob.lastResult || '最新生成报告' }}</small>
      </div>
      <div class="auto-head-actions">
        <button type="button" class="pill-btn subtle" @click="emit('copy-report', readingJob.lastReportContent)">
          {{ copyOk ? '✓ 已复制' : '复制全文' }}
        </button>
        <button type="button" class="pill-btn subtle" @click="emit('close-report')">关闭</button>
      </div>
    </header>
    <div class="auto-report-body">
      <MessageMarkdown :content="readingJob.lastReportContent || ''" />
    </div>
  </aside>

  <!-- 试跑前就绪检查引导弹窗 -->
  <div
    v-if="runGuide.open"
    class="guide-overlay"
    @click.self="emit('close-guide')"
    @keydown.esc.stop="emit('close-guide')"
  >
    <section
      class="guide-dialog"
      :class="guideModalGlass.class"
      :style="guideModalGlass.style"
      role="dialog"
      aria-modal="true"
      :aria-label="runGuide.title"
    >
      <header class="guide-head">
        <h3>{{ runGuide.title }}</h3>
        <button type="button" class="pill-btn subtle" aria-label="关闭引导" @click="emit('close-guide')">✕</button>
      </header>
      <p class="guide-desc">{{ runGuide.desc }}</p>
      <div class="guide-actions">
        <button
          v-if="runGuide.job?.kind === 'github-trending'"
          type="button"
          class="pill-btn primary"
          @click="emit('continue-fallback')"
        >
          {{ runGuide.reason === 'auto-unconfigured' ? '直接抓取并生成基础简报（立即体验）' : '改用智能自动并生成基础简报' }}
        </button>
        <button
          type="button"
          class="pill-btn"
          :class="{ primary: runGuide.job?.kind !== 'github-trending' }"
          @click="emit('open-settings', 'deepseek')"
        >
          配置模型 Key / 本机 Ollama（推荐 · 30 秒可用）
        </button>
        <button
          type="button"
          class="pill-btn subtle"
          @click="emit('open-settings', 'native')"
        >
          配置本机终端引擎（开发者）
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.auto-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  border-radius: 999px;
  padding: 6px 14px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  background: color-mix(in srgb, var(--text, #1e293b) 8%, transparent);
  color: var(--text, #334155);
  transition: background 0.14s ease, opacity 0.14s ease;
}
.pill-btn.subtle {
  background: color-mix(in srgb, var(--text, #1e293b) 6%, transparent);
  color: var(--text, #334155);
}
.pill-btn.subtle:hover:not(:disabled) {
  background: color-mix(in srgb, var(--text, #1e293b) 10%, transparent);
}
.pill-btn.primary {
  background: var(--window-focus-color, #0ea5e9);
  color: #ffffff;
}
.pill-btn.primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 88%, #000000);
}
.pill-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.auto-report-drawer {
  position: fixed;
  top: 24px;
  right: 24px;
  bottom: 24px;
  width: min(680px, calc(100vw - 48px));
  z-index: 80;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.auto-report-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border, #e5e8ef);
  background: color-mix(in srgb, var(--window-focus-color, #0ea5e9) 5%, var(--panel, #ffffff));
}
.auto-report-head strong {
  display: block;
  font-size: 14px;
  color: var(--heading, #0f172a);
}
.auto-report-head small {
  font-size: 11.5px;
  color: var(--muted, #64748b);
}
.auto-report-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 22px;
}
.guide-overlay {
  position: fixed;
  inset: 0;
  z-index: 2200;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(4px);
}
.guide-dialog {
  width: min(460px, 100%);
  padding: 20px 22px;
  color: var(--text, #1f2937);
}
.guide-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.guide-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  color: var(--heading, #0f172a);
}
.guide-desc {
  margin: 10px 0 16px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--muted, #475569);
}
.guide-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.guide-actions .pill-btn {
  width: 100%;
  justify-content: center;
  padding: 9px 14px;
}
</style>
