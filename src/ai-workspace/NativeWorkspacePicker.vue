<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { AppButton } from '../sdk/ui';
import { pathKey, useNativeWorkspaces, workspaceName } from './native-workspaces';

const props = defineProps<{ cwd: string; defaultCwd: string; picker: boolean; disabled: boolean; visible: boolean }>();
const emit = defineEmits<{ select: [cwd: string]; memory: [] }>();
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

// 目录面板跟随输入栏定位；只保留这一次展开的拖动偏移，不注册独立窗口。
const offset = ref({ x: 0, y: 0 });
let drag: { id: number; x: number; y: number } | undefined;
function startDrag(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX - offset.value.x, y: event.clientY - offset.value.y };
}
function moveDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return;
  position(event.clientX - drag.x, event.clientY - drag.y);
}
function endDrag(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = undefined;
}
function position(x: number, y: number) {
  const el = panel.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const area = el.closest('.workspace-main')?.getBoundingClientRect();
  const left = Math.max(0, area?.left ?? 0) + 8;
  const top = Math.max(0, area?.top ?? 0) + 8;
  const right = Math.min(innerWidth, area?.right ?? innerWidth) - rect.width - 8;
  const bottom = Math.min(innerHeight, area?.bottom ?? innerHeight) - rect.height - 8;
  const originX = rect.left - offset.value.x;
  const originY = rect.top - offset.value.y;
  offset.value = {
    x: Math.max(left, Math.min(right, originX + x)) - originX,
    y: Math.max(top, Math.min(bottom, originY + y)) - originY,
  };
}
watch(panel, (el, _, cleanup) => {
  if (!el) return;
  const observer = new ResizeObserver(() => position(offset.value.x, offset.value.y));
  observer.observe(el);
  const area = el.closest('.workspace-main');
  if (area) observer.observe(area);
  cleanup(() => observer.disconnect());
});

function close(focus = false) {
  drag = undefined;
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
  const area = trigger.value?.closest('.workspace-main')?.getBoundingClientRect();
  const below = Math.min(innerHeight, area?.bottom ?? innerHeight) - rect.bottom;
  const aboveSpace = rect.top - Math.max(0, area?.top ?? 0);
  above.value = below < 380 && aboveSpace > below;
  height.value = Math.max(120, Math.min(392, (above.value ? aboveSpace : below) - 28));
  offset.value = { x: 0, y: 0 };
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
    <AppIcon name="folder" :size="14" /><span>{{ cwd ? workspaceName(cwd) : '工作目录' }}</span><AppIcon name="chevron-down" :size="16" />
  </button>
  <section v-if="open" ref="panel" class="cwd-panel" :class="{ above }" :style="{ maxHeight: `min(${height}px, calc(100dvh - 16px))`, translate: `${offset.x}px ${offset.y}px` }" aria-label="本机工作区" @keydown.esc.stop.prevent="close(true)">
    <header @pointerdown="startDrag" @pointermove="moveDrag" @lostpointercapture="endDrag"
      @pointerup="endDrag" @pointercancel="endDrag">
      <strong>{{ cwd ? '当前工作目录' : '工作目录' }}</strong>
      <button v-if="picker" type="button" class="browse" :disabled="busy" @click="choose()">
        <AppIcon name="folder" :size="14" />选择文件夹
      </button>
    </header>
    <div v-if="cwd" class="path-row current">
      <span class="location">{{ cwd }}</span>
      <button type="button" class="pin memory-open" :disabled="busy" @click="close(true); emit('memory')">项目记忆</button>
      <button type="button" class="pin" :aria-pressed="isPinned(cwd)" :disabled="busy" @click="togglePin(cwd)">{{ isPinned(cwd) ? '取消固定' : '固定' }}</button>
    </div>
    <form @submit.prevent="choose(input)">
      <input v-model="input" aria-label="工作目录绝对路径" placeholder="输入或粘贴文件夹绝对路径" autocomplete="off" spellcheck="false" :disabled="busy" />
      <AppButton type="submit" size="xs" variant="primary" :disabled="busy || !input.trim()">切换</AppButton>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="busy" role="status">正在等待本机确认…</p>
    <p v-else>切换后会新开对话，原对话保留在侧栏。</p>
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
.cwd-trigger,.path,.pin,.browse { background:none; border:0; border-radius:6px; padding:5px 7px; color:var(--text); font:inherit; font-size:12px; text-align:left; cursor:pointer; }
.cwd-trigger { display:flex; align-items:center; gap:5px; max-width:155px; min-width:66px; color:var(--muted); }
.cwd-trigger span:first-of-type,.path,.path small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.cwd-trigger:hover,.cwd-trigger[aria-expanded=true],.path-row:not(.current):hover,.path:hover,.pin:hover,.browse:hover { background:var(--surface); }
.cwd-panel { position:absolute; z-index:5; left:8px; top:calc(100% + 6px); width:min(365px,calc(100% - 16px)); box-sizing:border-box; overflow:auto; overscroll-behavior:contain; padding:12px; border:1px solid var(--border); border-radius:12px; background:var(--panel); color:var(--text); box-shadow:0 8px 30px color-mix(in srgb,var(--text) 12%,transparent); font-size:13px; }
.cwd-panel.above { top:auto; bottom:calc(100% + 6px); }
header,form,.path-row { display:flex; align-items:center; gap:7px; justify-content:space-between; }
.path-row { border-radius:7px; }
header { min-height:24px; cursor:grab; touch-action:none; user-select:none; position:sticky; top:-12px; background:var(--panel); }
header:active { cursor:grabbing; }
.browse { display:inline-flex; align-items:center; gap:5px; margin-right:-5px; color:var(--text); }
.current { margin:4px 0 12px; }
.location { min-width:0; line-height:1.5; overflow-wrap:anywhere; user-select:text; }
form { padding-top:12px; border-top:1px solid var(--border); }
input { flex:1; min-width:0; box-sizing:border-box; height:32px; padding:0 10px; border:1px solid var(--border); border-radius:8px; font:inherit; font-size:12px; background:var(--surface); color:var(--text); }
input:focus { outline:2px solid color-mix(in srgb,var(--text) 12%,transparent); border-color:color-mix(in srgb,var(--text) 40%,var(--border)); }
input::placeholder { color:var(--muted); }
h4,p,.path small { color:var(--muted); font-size:11px; margin:6px 0; overflow-wrap:anywhere; }
h4 { margin-top:12px; }
.path { flex:1; min-width:0; max-width:100%; }
.path small { display:block; margin:2px 0 0; }
.pin { flex:none; font-size:12px; color:var(--muted); }
.pin:hover,.pin[aria-pressed=true],.chosen { color:var(--text); font-weight:600; }
p { margin:9px 0 0; line-height:1.5; }
button:disabled { cursor:default; opacity:.55; }
p[role=alert] { color:var(--tp-control-danger-fg); }
</style>
