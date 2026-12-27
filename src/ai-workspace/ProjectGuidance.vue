<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AppButton } from '../sdk/ui';
import { inspectProjectGuidance, type ProjectGuidance } from '../services/native-bridge.service';

const props = defineProps<{ cwd: string; agent: string; supported: boolean; connected: boolean }>();
const snapshot = ref<ProjectGuidance>();
const busy = ref(false);
const error = ref('');
const filter = ref('');
let revision = 0;
watch(() => [props.cwd, props.agent, props.supported, props.connected], () => {
  revision++;
  snapshot.value = undefined;
  busy.value = false;
  error.value = filter.value = '';
}, { flush: 'sync' });

async function inspect() {
  if (busy.value || !props.supported || !props.connected) return;
  const id = ++revision;
  busy.value = true;
  error.value = '';
  try {
    const result = await inspectProjectGuidance(props.cwd);
    if (id === revision) snapshot.value = result;
  } catch (err) {
    if (id !== revision) return;
    snapshot.value = undefined;
    error.value = err instanceof Error ? err.message : '无法检查项目目录。';
  } finally { if (id === revision) busy.value = false; }
}
const entries = computed(() => {
  if (!snapshot.value) return [];
  const counts = new Map<string, number>();
  for (const { name } of snapshot.value.skills) counts.set(name, (counts.get(name) || 0) + 1);
  const rows = [
    ...snapshot.value.rules.map(row => ({ ...row, label: '规则' })),
    ...snapshot.value.skills.map(row => ({ ...row, label: (counts.get(row.name) || 0) > 1 ? '同名 Skill' : 'Skill' })),
  ];
  const term = filter.value.trim().toLowerCase();
  return rows.filter(row => row.file.toLowerCase().includes(term));
});
function size(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KiB`;
}
</script>

<template>
  <section class="guidance" aria-label="项目规则与 Skills">
    <header>
      <strong>项目规则与 Skills</strong>
      <AppButton v-if="supported" size="xs" :disabled="!connected || busy" @click="inspect">{{ busy ? '检查中…' : snapshot ? '重新检查' : '检查当前目录' }}</AppButton>
    </header>
    <p v-if="!connected">请先连接本机 Host。</p>
    <p v-else-if="!supported">此功能需要支持项目规则检查的本机 Host。</p>
    <template v-else>
      <p v-if="error" role="alert">{{ error }}</p>
      <template v-if="snapshot">
        <p class="found" role="status">已发现 {{ snapshot.rules.length }} 个规则文件、{{ snapshot.skills.length }} 个 Skill 入口</p>
        <p>{{ agent }} 加载状态未知：当前连接未提供加载清单。目录同名不代表覆盖顺序。</p>
        <p v-if="snapshot.limited || snapshot.skipped">结果可能不完整。{{ snapshot.limited ? '已达到检查上限。' : '' }}{{ snapshot.skipped ? `跳过 ${snapshot.skipped} 个链接或不可访问项。` : '' }}</p>
        <input v-if="snapshot.rules.length + snapshot.skills.length > 6 || filter" v-model="filter" type="search" placeholder="筛选相对路径" aria-label="筛选项目规则与 Skills" />
        <p v-if="!entries.length && filter">没有匹配的路径。</p>
        <div v-for="entry in entries" :key="entry.file" class="entry">
          <span>{{ entry.label }}</span><code dir="ltr">{{ entry.file }}</code><span>{{ size(entry.bytes) }}</span>
        </div>
      </template>
      <p>仅查当前目录约定路径的文件名和大小，不读正文、不注入对话。</p>
      <details>
        <summary>检查范围</summary>
        <p>根目录 AGENTS.md、AGENTS.override.md、CLAUDE.md、CLAUDE.local.md、GEMINI.md；.pi 的 SYSTEM.md 和 APPEND_SYSTEM.md；.claude/CLAUDE.md、.github/copilot-instructions.md；.claude/rules、.cursor/rules 和 .github/instructions 下的直接规则文件。</p>
        <p>检查根目录及 .agents、.pi、.claude、.gemini、.opencode、.github、.codex 下的 skills/*/SKILL.md。按目录名识别，不查父级和全局目录，不跟随链接。</p>
      </details>
    </template>
  </section>
</template>

<style scoped>
.guidance { border-top:1px solid var(--border); padding-top:8px; margin-top:12px; }
header { display:flex; align-items:center; gap:8px; justify-content:space-between; }
p,summary,.entry { font-size:11px; color:var(--muted); margin:5px 0; }
summary { cursor:pointer; }
.found { color:var(--brand-accent); font-weight:600; }
.entry { display:grid; grid-template-columns:56px minmax(0,1fr) auto; align-items:baseline; gap:5px; padding:3px 0; }
code { color:var(--text); overflow-wrap:anywhere; white-space:pre-wrap; }
input { width:100%; background:var(--panel); border:1px solid var(--border); border-radius:6px; padding:6px; color:var(--text); font:inherit; }
</style>
