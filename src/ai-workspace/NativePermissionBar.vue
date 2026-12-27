<script setup lang="ts">
import { AppButton } from '../sdk/ui';
import type { AgentPermission } from '../services/native-bridge.service';

defineProps<{ agent: string; request: AgentPermission }>();
defineEmits<{ decide: [ticket: string, allow: boolean] }>();
</script>

<template>
  <div class="mcp-approval-bar" role="region" aria-label="本机 Agent 权限确认">
    <div class="request" aria-live="polite">
      <strong>{{ agent }} 请求权限 · {{ request.kind || '工具调用' }}</strong>
      <code dir="auto">{{ request.title }}</code>
      <small>以上是 Agent 提供的描述。仅允许本次请求，60 秒未确认则拒绝。</small>
    </div>
    <div class="actions">
      <AppButton class="mcp-btn-deny" @click="$emit('decide', request.ticket, false)">拒绝</AppButton>
      <AppButton class="mcp-btn-allow" variant="primary" @click="$emit('decide', request.ticket, true)">允许本次</AppButton>
    </div>
  </div>
</template>

<style scoped>
.request { display: grid; flex: 1 1 230px; min-width: 0; gap: 4px; overflow-wrap: anywhere; }
.request strong { color: var(--heading); font-size: 13px; }
.request code { white-space: pre-wrap; overflow: auto; max-height: 8em; color: var(--text); font-size: 12px; }
.request small { color: var(--muted); }
.actions { display: flex; gap: 6px; }
</style>
