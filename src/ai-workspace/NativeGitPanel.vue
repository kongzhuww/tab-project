<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { readGitDiff, readGitStatus, type GitSnapshot, type GitView } from '../services/native-bridge.service';

const props = defineProps<{ cwd: string; sending: boolean; supportsTracking: boolean; tracking: boolean }>();
const emit = defineEmits<{ toggleTracking: [] }>();
const panel = ref<HTMLElement>();
const snapshot = ref<GitSnapshot>();
const busy = ref(false);
const error = ref('');
const file = ref('');
const patch = ref('');
const limited = ref(false);
let revision = 0;
const groups = computed(() => {
  const files = snapshot.value?.files || [];
  return [
    { title: '未暂存', kind: 'working', rows: files.filter(f => f.code !== '??' && f.code[1] !== '.') },
    { title: '已暂存', kind: 'staged', rows: files.filter(f => !f.conflict && f.code !== '??' && f.code[0] !== '.') },
    { title: '未跟踪', kind: 'new', rows: files.filter(f => f.code === '??') },
  ] as const;
});
const lines = computed(() => patch.value.split('\n'));
function reset() {
  revision++;
  file.value = patch.value = error.value = '';
  limited.value = busy.value = false;
}
async function load(name = '', kind?: GitView) {
  reset();
  const id = revision;
  busy.value = true;
  file.value = name;
  try {
    if (kind) {
      const result = await readGitDiff(props.cwd, name, kind);
      if (id !== revision) return;
      patch.value = result.patch.split('\n', 2001).slice(0, 2000).join('\n');
      limited.value = result.limited || patch.value.length < result.patch.length;
    } else {
      snapshot.value = undefined;
      const result = await readGitStatus(props.cwd);
      if (id === revision) snapshot.value = result;
    }
  } catch (err) {
    if (id === revision) error.value = err instanceof Error ? err.message : 'Git 读取失败。';
  } finally { if (id === revision) busy.value = false; }
}
function toggle(event: MouseEvent) {
  const el = panel.value!;
  if (el.matches(':popover-open')) return el.hidePopover();
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const width = Math.min(innerWidth - 24, 720);
  el.style.width = `${width}px`;
  el.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - width - 12))}px`;
  const bottom = rect.top > 420 ? innerHeight - rect.top + 8 : 12;
  el.style.bottom = `${bottom}px`;
  el.style.maxHeight = `${Math.min(550, innerHeight - bottom - 12)}px`;
  el.showPopover();
  void load();
}
watch(() => props.sending, sending => {
  if (!sending && (snapshot.value || panel.value?.matches(':popover-open'))) void load();
});
</script>

<template>
  <button type="button" class="git-trigger" :title="`仅在可信项目中读取 Git 变更 · ${cwd}`" @click="toggle">
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="4" cy="3" r="2"/><circle cx="4" cy="13" r="2"/><circle cx="12" cy="4" r="2"/><path d="M4 5v6m8-5c0 4-8 2-8 5"/></svg>
    {{ tracking ? '● ' : '' }}{{ snapshot ? `${snapshot.branch} · ${snapshot.files.length}${snapshot.limited ? '+' : ''}` : 'Git 变更' }}
  </button>
  <section ref="panel" popover="auto" class="git-panel" aria-label="Git 变更" @beforetoggle="($event as ToggleEvent).newState === 'closed' && reset()">
    <header>
      <button v-if="file" type="button" @click="reset">‹ 列表</button>
      <strong :title="file || cwd">{{ file || snapshot?.branch || 'Git 变更' }}</strong>
      <button type="button" :disabled="busy" @click="load()">刷新</button>
      <button type="button" aria-label="关闭 Git 变更" @click="panel?.hidePopover()">关闭</button>
    </header>
    <label v-if="supportsTracking && !file && (snapshot || tracking)" class="tracking">
      <input type="checkbox" :checked="tracking" :disabled="sending" @change="emit('toggleTracking')" />
      追踪本目录的 Agent 轮次 · 仅内存保留最近 20 轮，不含直接命令
    </label>
    <p v-if="busy" role="status">正在读取本机 Git…</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <template v-else-if="file">
      <p v-if="limited">仅显示前 128 KiB 或 2,000 行。</p>
      <pre v-if="patch"><span v-for="(line, i) in lines" :key="i" :class="{ add: line.startsWith('+'), del: line.startsWith('-'), hunk: line.startsWith('@@') }">{{ line || ' ' }}</span></pre>
      <p v-else>没有可显示的文本差异，请刷新列表。</p>
    </template>
    <template v-else-if="snapshot">
      <p>当前目录全部变更，含原有修改 · 不含子模块 · 重命名分列为删除和新增</p>
      <p v-if="snapshot.limited">列表不完整，仅显示可读取的前 300 项以内。</p>
      <p v-else-if="!snapshot.files.length">工作区干净，暂无变更。</p>
      <div class="git-list">
        <template v-for="group in groups" :key="group.kind">
          <h4 v-if="group.rows.length">{{ group.title }} · {{ group.rows.length }}</h4>
          <button v-for="entry in group.rows" :key="entry.file" type="button" class="git-file" :title="entry.file" @click="load(entry.file, group.kind)">
            <b>{{ entry.conflict ? '冲突' : entry.code[group.kind === 'working' ? 1 : 0] }}</b>{{ entry.file }}
          </button>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped>
.git-trigger,.git-panel button { color:var(--brand-accent); background:transparent; border:0; font:inherit; padding:4px 7px; border-radius:6px; cursor:pointer; }
.git-trigger { max-width:32%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; vertical-align:middle; padding:0 6px 0 0; }
.git-trigger svg { vertical-align:middle; }
.tracking { display:flex; align-items:center; gap:6px; font-size:12px; margin-top:8px; cursor:pointer; }
.tracking input { accent-color:var(--brand-accent); }
.git-panel { position:fixed; inset:auto; margin:0; padding:12px; box-sizing:border-box; border-radius:12px; background:var(--panel); color:var(--text); border:1px solid var(--border); box-shadow:0 8px 32px color-mix(in srgb,var(--text) 14%,transparent); font-size:13px; }
.git-panel:popover-open { display:flex; flex-direction:column; }
header { display:flex; align-items:center; gap:6px; }
strong { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
h4,p { margin:8px 0; font-size:12px; color:var(--muted); }
.git-panel button:hover,.git-trigger:hover { background:var(--surface); }
.git-panel .git-file { display:block; width:100%; text-align:left; overflow:hidden; white-space:pre; text-overflow:ellipsis; color:var(--text); }
b { display:inline-block; width:36px; color:var(--brand-accent); }
pre,.git-list { overflow:auto; overscroll-behavior:contain; }
pre { margin:8px 0 0; font:12px/1.6 ui-monospace,monospace; tab-size:4; }
pre span { display:block; min-width:100%; width:max-content; }
.add { background:color-mix(in srgb,#22c55e 16%,transparent); }
.del { background:color-mix(in srgb,#ef4444 16%,transparent); }
.hunk { color:var(--brand-accent); }
</style>
