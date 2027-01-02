<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { composerMenuPosition } from './composer-menu-position';
import AppIcon from "../components/AppIcon.vue";
import { getGlassSurfaceProps } from "../toolkit";
const toolsMenuGlass = getGlassSurfaceProps({ role: "menu", active: true, radius: 12 });
const props = defineProps<{ openUp?: boolean; busy: boolean; searching: boolean }>();
const emit = defineEmits<{ retrieve: []; materials: []; mount: [origin: HTMLButtonElement] }>();
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const above = ref(false);
const maxHeight = ref(300);
function position() {
  const el=trigger.value;
  if (!el) return;
  const layout=composerMenuPosition(el,props.openUp);
  above.value=layout.above;
  maxHeight.value=layout.maxHeight;
}
function toggle() {
  if (!open.value) position();
  open.value=!open.value;
}
function openMounts() {
  close();
  if (trigger.value) emit('mount',trigger.value);
}
defineExpose({focus:()=>trigger.value?.focus({preventScroll:true})});
function close(focus = false) { open.value = false; if (focus) void nextTick(() => trigger.value?.focus()); }
function onOutside(event: PointerEvent) { if (root.value && !root.value.contains(event.target as Node)) close(); }
function onFocusOut(event: FocusEvent) { if (root.value && !root.value.contains(event.relatedTarget as Node | null)) close(); }
function onTriggerKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  position();
  open.value = true;
  void nextTick(() => {
    const items = root.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
    if (items?.length) items[event.key === 'ArrowUp' ? items.length - 1 : 0]?.focus();
  });
}
function onMenuKey(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const options = Array.from(root.value?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') || []);
  if (!options.length) return;
  const current = options.indexOf(document.activeElement as HTMLButtonElement);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : event.key === 'ArrowDown' ? (current + 1) % options.length : (current <= 0 ? options.length - 1 : current - 1);
  options[next]?.focus();
}
onMounted(() => document.addEventListener('pointerdown', onOutside));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside));
</script>
<template>
  <div ref="root" class="tools" @focusout="onFocusOut" @keydown.esc.stop.prevent="close(true)">
    <button ref="trigger" type="button" class="tools-trigger" :class="{active:open}" aria-label="添加工具与资料" title="添加素材、检索资料或挂载 MCP" aria-haspopup="menu" :aria-expanded="open" @click="toggle" @keydown="onTriggerKey">{{ open ? '×' : '＋' }}</button>
    <Transition name="tools-pop"><div v-if="open" class="tools-menu" :class="[toolsMenuGlass.class, {above}]" :style="[toolsMenuGlass.style,{maxHeight:maxHeight+'px',backgroundColor:'var(--panel)'}]" role="menu" aria-label="添加工具" @keydown="onMenuKey">
      <button class="materials-item" type="button" role="menuitem" :disabled="busy" @click="close(true);emit('materials')">
          <span class="tool-icon"><AppIcon name="folder" :size="15" /></span><span>添加素材</span>
        </button>
        <button class="retrieve-item" type="button" role="menuitem" :disabled="busy || searching" title="检索已授权的跨模块资料，先预览再发送" @click="close(true);emit('retrieve')">
        <span class="tool-icon"><AppIcon name="search" :size="15" /></span><span>{{ searching ? '检索中…' : '检索资料' }}</span><small>@资料</small>
      </button>
      <button class="mount-item" type="button" role="menuitem" :disabled="busy" aria-haspopup="menu" @click="openMounts">
        <span class="tool-icon"><AppIcon name="wrench" :size="15" /></span><span>挂载 MCP</span><span class="arrow">›</span>
      </button>
    </div></Transition>
  </div>
</template>
<style scoped>
.tools { flex:none; position:relative; }.tools-trigger { width:26px; height:26px; display:grid; place-items:center; padding:0; border:0; border-radius:6px; background:transparent; color:var(--muted); font:inherit; font-size:16px; line-height:1; cursor:pointer; }.tools-trigger:hover,.tools-trigger.active { background:var(--surface); color:var(--text); }.tools-trigger:focus-visible,.tools-menu button:focus-visible { outline:2px solid var(--window-focus-color,#0ea5e9); outline-offset:2px; }.tools-menu small { margin-left:auto; color:var(--muted); }.tools-menu { overflow-y:auto; overscroll-behavior:contain; position:absolute; z-index:25; left:0; top:calc(100% + 12px); width:220px; padding:6px; }.tools-menu.above { top:auto; bottom:calc(100% + 12px); }.tools-menu button { width:100%; display:flex; align-items:center; gap:10px; padding:7px 10px; border:0; border-radius:8px; background:transparent; color:var(--text); font:inherit; font-size:13px; text-align:left; cursor:pointer; }.tools-menu button:hover { background:var(--surface-hover,color-mix(in srgb,var(--text) 6%,transparent)); }.tool-icon { width:26px; height:26px; display:grid; place-items:center; border-radius:8px; color:var(--brand-accent); background:color-mix(in srgb,var(--brand-accent) 12%,transparent); }.arrow { margin-left:auto; color:var(--muted); font-size:18px; }
.tools-trigger{transition:background-color .18s ease,color .18s ease,transform .18s ease}.tools-trigger:active{transform:scale(.91)}.tools-menu{transform-origin:top left}.tools-menu.above{transform-origin:bottom left}.tools-menu button{transition:background-color .16s ease,color .16s ease}.tools-menu button.chosen{background:color-mix(in srgb,var(--brand-accent) 11%,transparent);color:var(--brand-accent)}.tools-menu button.chosen .arrow{color:var(--brand-accent);font-size:13px}.tool-icon{transition:transform .18s ease}.tools-menu button:hover .tool-icon,.tools-menu button:focus-visible .tool-icon{transform:scale(1.08)}.tools-pop-enter-active{transition:opacity .16s ease,transform .2s cubic-bezier(.2,.8,.2,1)}.tools-pop-leave-active{transition:opacity .1s ease,transform .1s ease}.tools-pop-enter-from,.tools-pop-leave-to{opacity:0;transform:translateY(-4px) scale(.97)}.tools-menu.above.tools-pop-enter-from,.tools-menu.above.tools-pop-leave-to{transform:translateY(4px) scale(.97)}@media(prefers-reduced-motion:reduce){.tools-trigger,.tools-menu button,.tool-icon,.tools-pop-enter-active,.tools-pop-leave-active{transition:none!important}}
</style>
