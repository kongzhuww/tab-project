<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { toHttpsUrl } from '../core/url-utils';
import { railDrag, type RailItem } from '../layout/hanging-rail';
import { sourceLabels, type ContextEntry } from './context-set';
import { appendMaterial, draftMaterial, verifyMaterials, type DraftMaterial } from './draft-material';

const props = defineProps<{
  active: boolean; target: string; cwd: string; disabled: boolean; items?: DraftMaterial[];
}>();
const emit = defineEmits<{ change: [items: DraftMaterial[]]; pending: [value: boolean] }>();
const hovering = ref(false);
const checking = ref(false);
const status = ref('');
const preview = ref<DraftMaterial>();
const panel = ref<HTMLElement>();
let version = 0;
let timer: ReturnType<typeof setTimeout>;
function feedback(message: string) {
  clearTimeout(timer);
  status.value = message;
  timer = setTimeout(() => { status.value = ''; }, 3500);
}
function reset() {
  version++;
  clearTimeout(timer);
  hovering.value = false;
  if (checking.value) emit('pending', false);
  checking.value = false;
  status.value = '';
  preview.value = undefined;
}
watch(() => [props.active, props.target, props.cwd, props.disabled], reset, { flush: 'sync' });
onBeforeUnmount(reset);
watch(railDrag, () => { hovering.value = false; });
async function show(item: DraftMaterial) {
  preview.value = item;
  await nextTick();
  panel.value?.showPopover();
}
function remove(key: string) {
  if (props.disabled || checking.value) return;
  if (preview.value?.key === key) preview.value = undefined;
  emit('change', (props.items || []).filter(item => item.key !== key));
}
function over(event: DragEvent) {
  if (!props.active || !railDrag.value || !event.dataTransfer) return;
  event.preventDefault();
  event.stopPropagation();
  hovering.value = true;
  event.dataTransfer.dropEffect = event.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
}
function leave(event: DragEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) hovering.value = false;
}
async function drop(event: DragEvent) {
  const source = railDrag.value;
  if (!props.active || !source) return;
  event.preventDefault();
  event.stopPropagation();
  hovering.value = false;
  await attach(source);
}
defineExpose({ reset, attach });

async function attach(source: RailItem | ContextEntry) {
  if (!props.active) return;
  if (props.disabled) return feedback('发送中或排队时不能添加素材。');
  if (checking.value) return;
  const start = version;
  const current = props.items;
  try {
    const item = draftMaterial(source, props.cwd);
    const next = appendMaterial(current, item);
    checking.value = true;
    emit('pending', true);
    await verifyMaterials([item], props.cwd);
    if (start !== version || !props.active || props.items !== current) return;
    status.value = '';
    emit('change', next);
    return true;
  } catch (error) {
    if (start === version) feedback(error instanceof Error ? error.message : '无法添加素材。');
  } finally {
    if (start === version && checking.value) { checking.value = false; emit('pending', false); }
  }
}
</script>

<template>
  <div class="context-drop" @dragover="over" @dragleave="leave" @drop="drop">
    <div v-if="items?.length" class="material-strip" aria-label="随本条消息发送的素材">
      <div v-for="item in items" :key="item.key" class="draft-material">
        <button type="button" class="material-open" :title="item.title" :aria-label="'预览 Markdown：' + item.title" @click="show(item)">
          <span class="thumb">
            <AppIcon :name="item.entry.kind === 'video' ? 'play' : item.entry.kind === 'github' ? 'github' : 'folder'" :size="18" />
            <img v-if="item.cover" :src="toHttpsUrl(item.cover)" alt="" referrerpolicy="no-referrer" draggable="false" @error="($event.target as HTMLImageElement).hidden = true" />
          </span>
          <span class="details"><strong>{{ item.title }}</strong><small>{{ sourceLabels[item.entry.kind] }}</small></span>
        </button>
        <button class="material-remove" type="button" :aria-label="'移除' + item.title" :disabled="disabled || checking" @click="remove(item.key)"><AppIcon name="close" :size="13" /></button>
      </div>
    </div>
    <div v-if="status || checking" class="result" role="status">{{ checking ? '正在检查素材…' : status }}</div>
    <slot />
    <div v-if="hovering" class="drop-hint">{{ disabled ? '暂时无法添加素材' : railDrag?.kind === 'task' ? '请拖入 Todoist 项目' : '松开附到这条消息' }}</div>
    <section v-if="preview" ref="panel" popover="auto" class="material-preview" aria-label="将发送的 Markdown"
      @toggle="($event.target as HTMLElement).matches(':popover-open') || (preview = undefined)">
      <header><strong>{{ preview.title }}</strong><button type="button" aria-label="关闭预览" @click="panel?.hidePopover()"><AppIcon name="close" :size="16" /></button></header>
      <small>将发送的 Markdown</small>
      <pre>{{ preview.markdown }}</pre>
    </section>
  </div>
</template>

<style scoped>
.context-drop { position:relative; min-width:0; }
.drop-hint { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; border:1px dashed var(--window-focus-color); border-radius:9px; background:var(--panel); color:var(--text); font-size:13px; }
.result, small { color:var(--muted); font-size:12px; }
.material-strip { display:flex; gap:8px; overflow-x:auto; padding:2px 2px 8px; scrollbar-width:thin; }
.draft-material { flex:0 0 min(218px, 95%); min-width:0; display:flex; align-items:center; background:var(--surface); border:1px solid var(--border); border-radius:12px; }
button { display:flex; align-items:center; justify-content:center; background:none; color:var(--text); border:0; cursor:pointer; font:inherit; padding:6px; border-radius:9px; }
button:hover { background:var(--panel); }
.material-open { flex:1; min-width:0; gap:8px; text-align:left; }
.material-remove { margin-right:4px; }
.thumb { position:relative; flex:none; width:54px; height:38px; display:grid; place-items:center; overflow:hidden; border-radius:7px; background:var(--panel); }
.thumb img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.details { flex:1; min-width:0; display:grid; gap:3px; }
strong { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:13px; }
.material-preview { width:min(520px,calc(100vw - 32px)); max-height:70dvh; box-sizing:border-box; padding:16px; color:var(--text); background:var(--panel); border:1px solid var(--border); border-radius:14px; box-shadow:var(--tp-surface-menu-shadow); }
.material-preview header { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.material-preview pre { margin:12px 0 0; padding:12px; white-space:pre-wrap; overflow-wrap:anywhere; font-size:13px; line-height:1.6; border-radius:9px; background:var(--surface); user-select:text; }
</style>
