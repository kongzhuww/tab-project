<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { AppButton } from '../sdk/ui';
import { pathKey, useNativeWorkspaces, workspaceName } from './native-workspaces';

const props = defineProps<{ cwd: string; defaultCwd: string; picker: boolean; disabled: boolean; visible: boolean }>();
const emit = defineEmits<{ select: [cwd: string] }>();
const { pinned, recent, busy, error, load, togglePin, isPinned, select, cancel } = useNativeWorkspaces();
const open = ref(false);
const trigger = ref<HTMLButtonElement>();
const panel = ref<HTMLElement>();
const input = ref('');
const above = ref(false);
const height = ref(350);
const sections = computed(() => [
  { title: '固定目录', paths: pinned.value },
  { title: '最近使用', paths: recent.value },
]);

function close(focus = false) {
  cancel();
  open.value = false;
  document.removeEventListener('pointerdown', outside, true);
  if (focus) trigger.value?.focus();
}
function outside(event: PointerEvent) {
  const target = event.target as Node;
  if (!panel.value?.contains(target) && !trigger.value?.contains(target)) close();
}
async function toggle() {
  if (open.value) return close();
  const rect = trigger.value?.getBoundingClientRect();
  if (!rect) return;
  const below = window.innerHeight - rect.bottom;
  above.value = below < 380 && rect.top > below;
  height.value = Math.max(120, Math.min(392, (above.value ? rect.top : below) - 28));
  input.value = '';
  open.value = true;
  document.addEventListener('pointerdown', outside, true);
  await nextTick();
  panel.value?.querySelector('input')?.focus();
  await load();
}
async function choose(path?: string) {
  if (props.disabled || !open.value) return;
  const cwd = await select(path);
  if (!cwd || props.disabled || !open.value) return;
  close(true);
  emit('select', cwd);
}
watch(() => [props.visible, props.disabled, props.cwd], () => { if (open.value) close(); });
onBeforeUnmount(() => close());
</script>

<template>
  <button ref="trigger" type="button" class="cwd-trigger" :title="cwd || '选择工作目录'" aria-label="选择工作目录" :aria-expanded="open" :disabled="disabled" @click="toggle" @keydown.esc.stop="close(true)">
    <AppIcon name="folder" :size="14" /><span>{{ cwd ? workspaceName(cwd) : '工作目录' }}</span><span aria-hidden="true">⌄</span>
  </button>
  <section v-if="open" ref="panel" class="cwd-panel" :class="{ above }" :style="{ maxHeight: `${height}px` }" aria-label="本机工作区" @keydown.esc.stop.prevent="close(true)">
    <header><strong>工作目录</strong><AppButton v-if="picker" size="xs" :disabled="busy" @click="choose()">选择文件夹…</AppButton></header>
    <div v-if="cwd" class="path-row current">
      <span>{{ cwd }}</span>
      <button type="button" class="pin" :aria-pressed="isPinned(cwd)" :disabled="busy" @click="togglePin(cwd)">{{ isPinned(cwd) ? '取消固定' : '固定' }}</button>
    </div>
    <form @submit.prevent="choose(input)">
      <input v-model="input" aria-label="工作目录绝对路径" placeholder="粘贴绝对路径" autocomplete="off" spellcheck="false" :disabled="busy" />
      <AppButton type="submit" size="xs" variant="primary" :disabled="busy || !input.trim()">切换</AppButton>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="busy" role="status">正在等待本机确认…</p>
    <p v-else>切换目录会新开对话，原会话保留在侧栏。</p>
    <button v-if="defaultCwd && pathKey(defaultCwd) !== pathKey(cwd)" class="path" type="button" :disabled="busy" :title="defaultCwd" @click="choose(defaultCwd)">返回默认目录 · {{ workspaceName(defaultCwd) }}</button>
    <template v-for="section in sections" :key="section.title">
      <h4 v-if="section.paths.length">{{ section.title }}</h4>
      <div v-for="path in section.paths" :key="path" class="path-row">
        <button type="button" class="path" :class="{ chosen: pathKey(path) === pathKey(cwd) }" :title="path" :disabled="busy" @click="choose(path)">
          <strong>{{ workspaceName(path) }}</strong><small>{{ path }}</small>
        </button>
        <button type="button" class="pin" :aria-pressed="isPinned(path)" :disabled="busy" @click="togglePin(path)">{{ isPinned(path) ? '取消固定' : '固定' }}</button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.cwd-trigger,.path,.pin { background:none; border:0; border-radius:6px; padding:5px 7px; color:var(--text); font:inherit; font-size:12px; text-align:left; cursor:pointer; }
.cwd-trigger { display:flex; align-items:center; gap:5px; max-width:155px; min-width:66px; color:var(--muted); }
.cwd-trigger span:first-of-type,.path,.path small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cwd-trigger:hover,.cwd-trigger[aria-expanded=true],.path-row:hover,.path:hover,.pin:hover { background:var(--surface); }
.cwd-panel { position:absolute; z-index:5; left:8px; top:calc(100% + 6px); width:min(365px,calc(100% - 16px)); box-sizing:border-box; overflow:auto; overscroll-behavior:contain; padding:12px; border:1px solid var(--border); border-radius:12px; background:var(--panel); color:var(--text); box-shadow:0 8px 30px color-mix(in srgb,var(--text) 12%,transparent); font-size:13px; }
.cwd-panel.above { top:auto; bottom:calc(100% + 6px); }
header,form,.path-row { display:flex; align-items:center; gap:7px; justify-content:space-between; }
.path-row { border-radius:7px; }
.current { margin:6px 0; font:12px/1.5 ui-monospace,monospace; overflow-wrap:anywhere; }
input { flex:1; min-width:0; border:1px solid var(--border); padding:7px; border-radius:7px; background:var(--panel); color:var(--text); }
h4,p,.path small { color:var(--muted); font-size:11px; margin:6px 0; overflow-wrap:anywhere; }
h4 { margin-top:12px; }
.path { flex:1; min-width:0; max-width:100%; }
.path small { display:block; margin:2px 0 0; }
.pin,.chosen { color:var(--brand-accent); }
.pin { flex:none; font-size:11px; }
p[role=alert] { color:var(--tp-control-danger-fg); }
</style>
