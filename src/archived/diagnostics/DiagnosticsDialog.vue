<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { AppButton, AppIcon, AppWindowFrame } from '../../sdk/ui';
import { listDockModuleMetadata } from '../../sdk/modules';
import { pluginMarketController as market } from '../../modules/market-store';
import { pageLifecycle, type PageLifecycleSnapshot } from '../../core/page-lifecycle';
import { createModuleScope } from '../../core/resource-scope';
import { eventJournal } from '../../core/event-journal';
import { workspaceRuntime, type SyncStatusSummary, type WorkspaceRuntimeStats } from '../../core/workspace-runtime';
import {
  evictExpiredCacheEntries,
  inspectStorageFootprint,
  type StorageFootprintReport,
} from '../../core/storage-tiers';
import { storageCache } from '../../services/storage-cache.service';
import { resourceIndex, type ResourceIndexStats } from '../../services/resource-index';
import { diagnosticsState as state } from './module';

const enabled = () => market.isInstalled('diagnostics');
const active = computed(() => enabled() && state.visible);

const tab = ref<'runtime' | 'storage' | 'modules'>('runtime');
const loading = ref(false);
const notice = ref('');

const lifecycle = shallowRef<PageLifecycleSnapshot>(pageLifecycle.getSnapshot());
const runtimeStats = shallowRef<WorkspaceRuntimeStats>(workspaceRuntime.getStats());
const syncSummary = shallowRef<SyncStatusSummary | null>(null);
const cacheStats = shallowRef(storageCache.getStats());
const indexStats = shallowRef<ResourceIndexStats>(resourceIndex.getStats());
const storageReport = shallowRef<StorageFootprintReport | null>(null);
const modules = shallowRef(listDockModuleMetadata());
const journalEntries = shallowRef(eventJournal.list(20));
const leakCheckResult = ref<string>('');

let stopTimer: (() => void) | null = null;

function formatBytes(bytes: number | null | undefined): string {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

async function refresh(withStorage = false): Promise<void> {
  if (!active.value) return;
  lifecycle.value = pageLifecycle.getSnapshot();
  runtimeStats.value = workspaceRuntime.getStats();
  cacheStats.value = storageCache.getStats();
  indexStats.value = resourceIndex.getStats();
  modules.value = listDockModuleMetadata();
  journalEntries.value = eventJournal.list(20);
  syncSummary.value = await workspaceRuntime.getLastSyncSummary();
  if (withStorage || !storageReport.value) {
    loading.value = true;
    try {
      storageReport.value = await inspectStorageFootprint();
    } finally {
      loading.value = false;
    }
  }
}

async function handlePruneCache(): Promise<void> {
  loading.value = true;
  notice.value = '';
  try {
    const res = await evictExpiredCacheEntries();
    notice.value = `已清理 ${res.removedCount} 条过期缓存（约 ${formatBytes(res.freedBytes)}）`;
    await refresh(true);
  } finally {
    loading.value = false;
  }
}

async function handleRebuildIndex(): Promise<void> {
  loading.value = true;
  notice.value = '';
  try {
    const res = await resourceIndex.defaultCollect((owner) => market.isInstalled(owner), undefined, true);
    notice.value = `资料索引已重建，共 ${res.entries.length} 条记录（状态：${res.freshness}）`;
    await refresh(true);
  } finally {
    loading.value = false;
  }
}

async function handleClearIndex(): Promise<void> {
  loading.value = true;
  notice.value = '';
  try {
    await resourceIndex.clearIndex();
    notice.value = '资料索引缓存已清空（不会删除任何原始资料）。';
    await refresh(true);
  } finally {
    loading.value = false;
  }
}

function runScopeLeakCheck(): void {
  const beforeTimers = pageLifecycle.listTimers().length;
  const beforeScopes = pageLifecycle.getSnapshot().activeScopes.length;
  for (let i = 0; i < 50; i++) {
    const probe = createModuleScope(`diag-probe-${i}`);
    probe.interval('probe-tick', 60_000, () => {});
    probe.abortController();
    probe.addCleanup(() => {});
    probe.dispose();
  }
  const afterTimers = pageLifecycle.listTimers().length;
  const afterScopes = pageLifecycle.getSnapshot().activeScopes.length;
  leakCheckResult.value =
    afterTimers === beforeTimers && afterScopes === beforeScopes
      ? `50 次作用域创建/释放自检通过：定时器与作用域增量均为 0。`
      : `检测到资源残留：timers ${beforeTimers}→${afterTimers}，scopes ${beforeScopes}→${afterScopes}`;
}

function exportRedactedDiagnostics(): void {
  const snap = pageLifecycle.getSnapshot();
  const rt = workspaceRuntime.getStats();
  const idx = resourceIndex.getStats();
  const report = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    redacted: true,
    pageKind: snap.pageKind,
    bootDurationMs: snap.bootDurationMs,
    marks: snap.marks,
    bfcacheRestores: snap.bfcacheRestores,
    visibilityChanges: snap.visibilityChanges,
    longTaskCount: snap.longTasks.length,
    activeTimerCount: snap.activeTimers.length,
    activeMediaTrackCount: snap.activeMediaTracks.length,
    activeScopeCount: snap.activeScopes.length,
    moduleTimings: snap.moduleTimings.map((m) => ({
      moduleId: m.moduleId,
      durationMs: m.durationMs,
      ok: m.ok,
    })),
    runtime: {
      executedTasks: rt.executedTasks,
      deduplicatedTasks: rt.deduplicatedTasks,
      cancelledTasks: rt.cancelledTasks,
      avgWaitMs: rt.avgWaitMs,
      completionCacheSize: rt.completionCacheSize,
    },
    syncSummary: syncSummary.value
      ? { status: syncSummary.value.status, at: syncSummary.value.at, reason: syncSummary.value.reason || '' }
      : null,
    storageTiers: storageReport.value
      ? Object.fromEntries(
          Object.values(storageReport.value.tiers).map((t) => [t.tier, { keyCount: t.keyCount, bytes: t.bytes }])
        )
      : null,
    resourceIndex: {
      totalEntries: idx.totalEntries,
      byModule: idx.byModule,
      exactDuplicateGroupCount: idx.exactDuplicateGroupCount,
      suspectedDuplicateGroupCount: idx.suspectedDuplicateGroupCount,
      indexHits: idx.indexHits,
      indexRebuilds: idx.indexRebuilds,
    },
    enabledModuleIds: modules.value.filter((m) => market.isInstalled(m.id)).map((m) => m.id),
  };

  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `diagnostics-report-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notice.value = '已导出脱敏诊断报告 diagnostics-report.json（不含正文、账号或密钥）。';
}

function hide(): void {
  state.visible = false;
}

watch(
  active,
  (isActive) => {
    stopTimer?.();
    stopTimer = null;
    if (!isActive) return;
    void refresh(true);
    stopTimer = pageLifecycle.registerInterval(
      'diagnostics-poll',
      'diagnostics',
      1500,
      () => {
        void refresh(false);
      },
      { pauseWhenHidden: true }
    );
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  stopTimer?.();
  stopTimer = null;
});
</script>

<template>
  <AppWindowFrame
    window-id="diagnostics"
    title="开发者诊断中心"
    icon="bar-chart"
    :visible="active"
    :default-width="900"
    :default-height="630"
    :min-width="580"
    :min-height="400"
    :show-maximize="true"
    @close="hide"
    @minimize="hide"
  >
    <section v-if="active" class="diag-shell">
      <header class="diag-head">
        <div class="diag-tabs">
          <AppButton size="sm" :active="tab === 'runtime'" @click="tab = 'runtime'">运行与生命周期</AppButton>
          <AppButton size="sm" :active="tab === 'storage'" @click="tab = 'storage'">分层存储与索引</AppButton>
          <AppButton size="sm" :active="tab === 'modules'" @click="tab = 'modules'">模块权限边界</AppButton>
        </div>
        <span class="diag-badge">仅本机运行 · 无遥测</span>
        <AppButton size="sm" variant="ghost" @click="exportRedactedDiagnostics">导出脱敏报告</AppButton>
        <AppButton size="sm" variant="ghost" :disabled="loading" @click="refresh(true)">
          <AppIcon name="refresh" :size="14" />
          {{ loading ? '采样中…' : '刷新' }}
        </AppButton>
      </header>

      <p v-if="notice" class="diag-notice" role="status">{{ notice }}</p>

      <div v-if="tab === 'runtime'" class="diag-body">
        <div class="diag-actions">
          <AppButton size="sm" @click="runScopeLeakCheck">作用域泄漏自检 (50 次)</AppButton>
          <span v-if="leakCheckResult" class="diag-meta">{{ leakCheckResult }}</span>
        </div>

        <div class="diag-cards">
          <div class="diag-card">
            <small>页面启动耗时</small>
            <strong>{{ lifecycle.bootDurationMs !== null ? `${lifecycle.bootDurationMs} ms` : '记录中' }}</strong>
            <span>入口：{{ lifecycle.pageKind }} · BFCache 恢复 {{ lifecycle.bfcacheRestores }} 次</span>
          </div>
          <div class="diag-card">
            <small>主线程长任务 (&gt;50ms)</small>
            <strong>{{ lifecycle.longTasks.length }}</strong>
            <span>可见性切换：{{ lifecycle.visibilityChanges }} 次</span>
          </div>
          <div class="diag-card">
            <small>定时器 / 音轨 / 作用域</small>
            <strong>{{ lifecycle.activeTimers.length }} / {{ lifecycle.activeMediaTracks.length }} / {{ lifecycle.activeScopes.length }}</strong>
            <span>页面状态：{{ lifecycle.visible ? '前台活跃' : '后台休眠' }}</span>
          </div>
          <div class="diag-card">
            <small>协调去重 / 取消 / 平均等待</small>
            <strong>{{ runtimeStats.savedRequests }} / {{ runtimeStats.cancelledTasks }} / {{ runtimeStats.avgWaitMs }}ms</strong>
            <span>活跃 {{ runtimeStats.activeTasks }} · 等待 {{ runtimeStats.waitingTasks }}</span>
          </div>
        </div>

        <div class="diag-section">
          <h3>同步健康状态</h3>
          <p v-if="syncSummary" class="diag-meta">
            状态：<strong>{{ syncSummary.status }}</strong> ·
            时间：{{ new Date(syncSummary.at).toLocaleString() }}
            <template v-if="syncSummary.reason"> · 触发：{{ syncSummary.reason }}</template>
            <template v-if="syncSummary.message"> · {{ syncSummary.message }}</template>
          </p>
          <p v-else class="diag-meta">本会话暂无后台自动同步记录（此处不显示密钥或原始文档正文）。</p>
        </div>

        <div class="diag-section">
          <h3>模块加载耗时排行 ({{ lifecycle.moduleTimings.length }})</h3>
          <div v-if="lifecycle.moduleTimings.length" class="diag-table-wrap">
            <table class="diag-table">
              <thead>
                <tr><th>模块</th><th>耗时</th><th>状态</th></tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in [...lifecycle.moduleTimings].sort((a,b) => b.durationMs - a.durationMs).slice(0, 12)" :key="idx">
                  <td>{{ item.moduleId }}</td>
                  <td>{{ item.durationMs }} ms</td>
                  <td>{{ item.ok ? '成功' : '失败' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="diag-meta">本页尚未触发按需异步模块加载。</p>
        </div>

        <div class="diag-section">
          <h3>最近元数据变更日志 ({{ journalEntries.length }})</h3>
          <ul v-if="journalEntries.length" class="diag-list">
            <li v-for="ev in [...journalEntries].reverse().slice(0, 10)" :key="ev.sequence">
              #{{ ev.sequence }} [{{ ev.operation }}] {{ ev.module }}<template v-if="ev.revision"> (rev {{ ev.revision }})</template>
            </li>
          </ul>
          <p v-else class="diag-meta">暂无变更日志记录。</p>
        </div>
      </div>

      <div v-else-if="tab === 'storage'" class="diag-body">
        <div class="diag-actions">
          <AppButton size="sm" :disabled="loading" @click="handlePruneCache">清理过期缓存</AppButton>
          <AppButton size="sm" :disabled="loading" @click="handleRebuildIndex">重建资料索引</AppButton>
          <AppButton size="sm" variant="ghost" :disabled="loading" @click="handleClearIndex">清空资料索引</AppButton>
        </div>

        <div class="diag-cards">
          <div class="diag-card">
            <small>Chrome Storage 键 / 占用</small>
            <strong>{{ storageReport?.totalKeys ?? 0 }} 键</strong>
            <span>{{ formatBytes(storageReport?.backends.chromeStorageBytes) }} · localStorage {{ formatBytes(storageReport?.backends.localStorageBytes) }}</span>
          </div>
          <div class="diag-card">
            <small>浏览器总存储估算 (含 IDB/OPFS)</small>
            <strong>{{ formatBytes(storageReport?.estimatedUsageBytes) }}</strong>
            <span>上限：{{ storageReport?.estimatedQuotaBytes ? formatBytes(storageReport.estimatedQuotaBytes) : '未知' }}</span>
          </div>
          <div class="diag-card">
            <small>内存缓存命中率</small>
            <strong>{{ Math.round(cacheStats.hitRate * 100) }}%</strong>
            <span>命中 {{ cacheStats.hits }} / 未命中 {{ cacheStats.misses }} / 条目 {{ cacheStats.memoryEntries }}</span>
          </div>
          <div class="diag-card">
            <small>资料索引 &amp; 重复分级</small>
            <strong>{{ indexStats.totalEntries }} 条</strong>
            <span>内容重复 {{ indexStats.exactDuplicateGroupCount }} 组 · 疑似 {{ indexStats.suspectedDuplicateGroupCount }} 组</span>
          </div>
        </div>

        <p v-if="storageReport?.unknownKeys.length" class="diag-meta">
          提示：发现 {{ storageReport.unknownKeys.length }} 个未在 StorageRegistry 注册的存储键，已按安全策略保留而不自动同步或清理。
        </p>

        <div v-if="storageReport" class="diag-section">
          <h3>分层存储分布</h3>
          <table class="diag-table">
            <thead>
              <tr><th>存储层级</th><th>键数量</th><th>占用大小</th></tr>
            </thead>
            <tbody>
              <tr v-for="tier in Object.values(storageReport.tiers)" :key="tier.tier">
                <td>{{ tier.label }}</td>
                <td>{{ tier.keyCount }}</td>
                <td>{{ formatBytes(tier.bytes) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="diag-body">
        <table class="diag-table">
          <thead>
            <tr><th>模块 ID</th><th>名称</th><th>状态</th><th>权限能力</th><th>设置键</th></tr>
          </thead>
          <tbody>
            <tr v-for="mod in modules" :key="mod.id">
              <td><code>{{ mod.id }}</code></td>
              <td>{{ mod.title }}</td>
              <td>{{ market.isInstalled(mod.id) ? '已启用' : '未启用' }}</td>
              <td>{{ mod.capabilities.join(', ') }}</td>
              <td>{{ mod.settingsKeys.join(', ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </AppWindowFrame>
</template>

<style scoped>
.diag-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 14px 16px;
  gap: 12px;
  background: var(--panel);
  color: var(--text);
  font-size: 13px;
}
.diag-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.diag-tabs {
  display: flex;
  gap: 6px;
  flex: 1;
}
.diag-badge {
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--muted);
}
.diag-notice {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, #10b981 12%, var(--surface));
  color: var(--heading);
  font-size: 12px;
}
.diag-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.diag-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 10px;
}
.diag-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.diag-card small,
.diag-card span,
.diag-meta {
  color: var(--muted);
  font-size: 12px;
}
.diag-card strong {
  color: var(--heading);
  font-size: 18px;
}
.diag-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.diag-section h3 {
  margin: 0 0 8px 0;
  font-size: 13px;
  color: var(--heading);
}
.diag-table-wrap {
  overflow-x: auto;
}
.diag-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.diag-table th,
.diag-table td {
  text-align: left;
  padding: 7px 8px;
  border-bottom: 1px solid var(--border);
}
.diag-table th {
  color: var(--muted);
  font-weight: 600;
}
.diag-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}
</style>
