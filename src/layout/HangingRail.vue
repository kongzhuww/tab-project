<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { watchLocalStorageKeys } from '../core/storage-repo';
import { TODOIST_TOKEN_KEY } from '../todoist/settings-keys';
import { clearRail, linkToTask, pinItem, railDrag, railItems, startRailDrag, type RailItem } from './hanging-rail';

const labels = { task: 'Todoist', bili: 'B 站', github: 'GitHub' };
const icons = { task: 'check', bili: 'play', github: 'github' } as const;
const folded = ref(false);
const hover = ref('');
const message = ref('');
let timer: ReturnType<typeof setTimeout>;
function feedback(text: string) {
  clearTimeout(timer);
  message.value = text;
  timer = setTimeout(() => { message.value = ''; }, 2200);
}
function finish() { railDrag.value = null; hover.value = ''; }
function reset() { finish(); clearRail(); folded.value = false; message.value = ''; clearTimeout(timer); }
function unpin(key: string) {
  railItems.value = railItems.value.filter(item => item.key !== key);
  if (!railItems.value.length) reset();
}
function taskAt(event: DragEvent) {
  const key = (event.target as Element)?.closest<HTMLElement>('[data-rail-key]')?.dataset.railKey;
  if (railDrag.value?.kind === 'task') return;
  return railItems.value.find(item => item.kind === 'task' && item.key === key);
}
function over(event: DragEvent) {
  if (!railDrag.value || !event.dataTransfer) return;
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = event.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
  hover.value = taskAt(event)?.key || 'rail';
}
function drop(event: DragEvent) {
  const source = railDrag.value;
  if (!source) return;
  event.preventDefault();
  event.stopPropagation();
  const task = taskAt(event);
  folded.value = false;
  try { feedback(task ? linkToTask(source, task) : pinItem(source)); }
  catch { feedback('关联失败，请检查本地存储后重试'); }
  finally { finish(); }
}
function leave(event: DragEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) hover.value = '';
}
function visibility() { if (document.hidden) finish(); }
function escape(event: KeyboardEvent) { if (event.key === 'Escape' && railDrag.value) finish(); }
let stopWatching = () => {};
onMounted(() => {
  window.addEventListener('dragend', finish, true);
  window.addEventListener('drop', finish);
  window.addEventListener('pagehide', reset);
  window.addEventListener('keydown', escape, true);
  document.addEventListener('visibilitychange', visibility);
  stopWatching = watchLocalStorageKeys([TODOIST_TOKEN_KEY], reset);
});
onUnmounted(() => {
  window.removeEventListener('dragend', finish, true);
  window.removeEventListener('drop', finish);
  window.removeEventListener('pagehide', reset);
  window.removeEventListener('keydown', escape, true);
  document.removeEventListener('visibilitychange', visibility);
  stopWatching(); reset();
});
</script>

<template>
  <Teleport to="body">
    <section v-if="railDrag || railItems.length || message" class="hanging-rail" aria-label="临时挂架"
      :class="{ 'is-over': hover === 'rail' }" @dragover="over" @dragleave="leave" @drop="drop" @pointerdown.stop @contextmenu.prevent.stop>
      <button v-if="folded && !railDrag" class="rail-toggle" type="button" title="展开挂架" @click="folded = false">
        <AppIcon name="pin" :size="14" /> 挂架 · {{ railItems.length }}
      </button>
      <template v-else>
        <header>
          <AppIcon name="pin" :size="14" /><strong>挂架</strong>
          <span role="status" :title="message">{{ message || (railDrag ? '松开挂上 · 视频或仓库拖到任务上即可关联' : '仅限当前页 · 拖到任务上关联') }}</span>
          <button v-if="railItems.length" type="button" aria-label="收起挂架" title="收起挂架" @click="folded = true"><AppIcon name="minus" :size="15" /></button>
        </header>
        <div class="rail-line">
          <article v-for="item in railItems" :key="item.key" :data-rail-key="item.key" :title="item.title" draggable="true"
            :class="{ target: item.kind === 'task' && railDrag && railDrag.kind !== 'task', active: hover === item.key }"
            @dragstart.stop="startRailDrag($event, item)">
            <small><AppIcon :name="icons[item.kind]" :size="13" />{{ labels[item.kind] }}</small>
            <button type="button" :aria-label="`取下${item.title}`" title="仅从挂架取下" @click.stop="unpin(item.key)"><AppIcon name="close" :size="12" /></button>
            <span>{{ hover === item.key ? '松开关联' : item.title }}</span>
          </article>
          <div v-if="railDrag && railItems.length < 8" class="rail-space">放在这里</div>
        </div>
      </template>
    </section>
  </Teleport>
</template>

<style scoped>
.hanging-rail { position:fixed; top:6px; left:50%; transform:translateX(-50%); z-index:2147483000; width:max-content; max-width:calc(100vw - 24px); box-sizing:border-box; color:var(--text); background:var(--panel); border:1px solid var(--border); border-radius:13px; box-shadow:var(--tp-surface-menu-shadow); font-size:12px; pointer-events:auto; }
.hanging-rail.is-over { border-color:var(--window-focus-color); }
header,.rail-toggle,small,button { display:flex; align-items:center; gap:5px; }
header { padding:5px 9px; min-width:min(320px, 80vw); }
header strong { flex:none; }
header span { flex:1; color:var(--muted); padding-inline:5px; font-size:11px; }
span { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
button { border:0; padding:4px; border-radius:6px; background:none; color:var(--muted); cursor:pointer; }
button:hover { background:var(--surface); color:var(--text); }
.rail-toggle { padding:6px 12px; }
.rail-line { display:flex; justify-content:center; gap:8px; margin:0 9px; border-top:2px solid var(--border); padding:9px 0; }
article,.rail-space { position:relative; flex:1; width:136px; min-width:0; box-sizing:border-box; background:var(--surface); padding:6px 9px; border:1px solid var(--border); border-radius:7px; }
article { cursor:grab; user-select:none; }
article::before { content:''; position:absolute; width:6px; height:13px; left:50%; top:-12px; border-radius:2px; background:var(--brand-accent); }
article button { position:absolute; top:2px; right:2px; }
article span { display:block; margin-top:3px; }
small { color:var(--muted); font-size:10px; }
.rail-space { display:grid; place-items:center; color:var(--muted); border-style:dashed; min-height:46px; }
.target { border-color:var(--window-focus-color); }
.active { background:color-mix(in srgb, var(--window-focus-color) 17%, var(--panel)); }
@media (max-width:760px) { .rail-line { flex-wrap:wrap; } article,.rail-space { flex:1 1 95px; } }
</style>
