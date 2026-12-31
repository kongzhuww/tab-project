<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { watchModuleRecovery, type RecoveryReason } from "../core/module-recovery";
import { t } from "../i18n";

const reason = ref<RecoveryReason>();
const labels = {
  updated: "recovery.updated",
  disconnected: "recovery.disconnected",
  "load-failed": "recovery.failed",
} as const;
let stop: (() => void) | undefined;
onMounted(() => { stop = watchModuleRecovery(value => { reason.value = value; }); });
onUnmounted(() => stop?.());
function reload() { window.location.reload(); }
</script>

<template>
  <!-- 随主入口静态加载，不依赖任何可能失效的弹窗切片。 -->
  <Teleport to="body">
    <aside v-if="reason" class="recovery-notice" role="status">
      <div><strong>{{ t(labels[reason]) }}</strong><p>{{ t('recovery.saveFirst') }}</p></div>
      <button type="button" @click="reload">{{ t('recovery.reload') }}</button>
      <button type="button" @click="reason = undefined">{{ t('recovery.later') }}</button>
    </aside>
  </Teleport>
</template>

<style scoped>
.recovery-notice {
  position: fixed;
  z-index: 2147483500;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  width: max-content;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;
  padding: 12px 16px;
  color: var(--text);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: var(--tp-surface-menu-shadow);
  font-size: 13px;
}
p { margin: 3px 0 0; color: var(--muted); }
button { padding: 6px 10px; cursor: pointer; color: var(--text); background: var(--surface); border: 1px solid var(--border); border-radius: 8px; }
button:first-of-type { color: var(--brand-accent); }
</style>
