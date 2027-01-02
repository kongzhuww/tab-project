<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import AppIcon from '../components/AppIcon.vue';
import { readStorageWithFallback, watchLocalStorageKeys } from '../core/storage-repo';
import { TODOIST_TOKEN_KEY } from '../todoist/settings-keys';
import { toHttpsUrl } from '../core/url-utils';
import { getGlassSurfaceProps } from '../toolkit/glass-surface';
import { attachNestedWheelScroll } from '../toolkit/nested-wheel-scroll';
import {
  clearRail, playerRailTarget, linkToTask, pinItem, railDrag, railItems, startRailDrag, type RailItem,
  RAIL_KEY, RAIL_LIMIT, moveRailItem, restoreRail, saveRail
} from './hanging-rail';

const labels = { task: 'Todoist', bili: 'B 站', github: 'GitHub' };
const icons = { context: 'folder', task: 'check', bili: 'play', github: 'github' } as const;
const glass = getGlassSurfaceProps({ radius: 14 });
const root = ref<HTMLElement>();
const line = ref<HTMLElement>();
watch(line, (el, _, cleanup) => {
  if (el) cleanup(attachNestedWheelScroll(el, { priority: 'horizontal' }));
});
const folded = ref(false);
const autoFold = ref(false);
const idleDelay = 30_000;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
function pauseIdle() {
  clearTimeout(idleTimer);
  idleTimer = undefined;
}
function restartIdle() {
  pauseIdle();
  if (!autoFold.value || folded.value || railDrag.value || !railItems.value.length) return;
  idleTimer = setTimeout(() => {
    if (!root.value?.matches(':hover, :focus-within') && !railDrag.value) folded.value = true;
  }, idleDelay);
}
watch([autoFold, folded, railDrag, railItems], restartIdle);
async function openItem(item: RailItem) {
  try {
    if (item.kind === 'context') { feedback('拖到 AI 工作区输入框，加入上下文资料集'); return; }
    if (item.kind === 'bili') {
      const { biliMiniPlayerController } = await import('../bilibili/mini-player-store');
      const part = Number(new URL(item.video.url).searchParams.get('p'));
      await biliMiniPlayerController.openVideo({ ...item.video, restoreMeta: part > 1 ? { currentPageIndex: part - 1 } : undefined });
    } else if (item.kind === 'github') {
      const { githubRepoDetailController } = await import('../github/repo-detail-store');
      githubRepoDetailController.open(item.repo.fullName);
    } else {
      const { openTodoistTask } = await import('../todoist/task-navigation');
      openTodoistTask(item.id);
    }
    folded.value = true;
  } catch { feedback('打开失败，请重试'); }
}
// 只有从挂架自身起拖才排序；从列表再次拖入同一条目仍可刷新预览。
const sorting = computed(() => railDrag.value ? railItems.value.indexOf(railDrag.value) : -1);
const existing = computed(() => railItems.value.some(item => item.key === railDrag.value?.key));
const destination = ref(-1);
const hover = ref('');
const message = ref('');
let timer: ReturnType<typeof setTimeout>;
function feedback(text: string) {
  clearTimeout(timer);
  message.value = text;
  timer = setTimeout(() => { message.value = ''; }, 2200);
}
function clearTarget() { hover.value = ''; destination.value = -1; }
function finish() { railDrag.value = null; clearTarget(); }
function reset() { finish(); clearRail(); folded.value = false; message.value = ''; clearTimeout(timer); }
function persist() {
  try { saveRail(); }
  catch { feedback('挂架未能保存，刷新后更改可能丢失'); }
}
function reload() {
  const temporary = railItems.value.filter(item => item.kind === 'context');
  reset();
  try {
    restoreRail();
    if (temporary.length) railItems.value = [...railItems.value, ...temporary].slice(0, RAIL_LIMIT);
  }
  catch { feedback('无法读取本机挂架'); }
}
function storageChanged(event: StorageEvent) {
  if (event.key === null) reset();
  else if (event.key === RAIL_KEY) reload();
}
function unpin(key: string) {
  railItems.value = railItems.value.filter(item => item.key !== key);
  if (!railItems.value.length) reset();
  persist();
}
function taskAt(element: Element | null) {
  if (railDrag.value?.kind === 'task' || railDrag.value?.kind === 'context' || (sorting.value >= 0 && !element?.closest('.link-hint'))) return;
  const key = element?.closest<HTMLElement>('[data-rail-key]')?.dataset.railKey;
  return railItems.value.find(item => item.kind === 'task' && item.key === key);
}
// 拖动时只调整视觉顺序，保留原 DOM 和拖动源；松手后才写入真实顺序。
function previewIndex(index: number) {
  const from = sorting.value, to = destination.value;
  if (from < 0 || to < 0) return index;
  if (index === from) return to;
  if (from < index && index <= to) return index - 1;
  if (to <= index && index < from) return index + 1;
  return index;
}
function positionAt(event: DragEvent) {
  const row = line.value;
  const card = row?.querySelector('article');
  if (!row || !card) return -1;
  // 按静止槽位命中，不能用正在移动的卡片边界，否则鼠标不动时也会反复换位。
  const style = getComputedStyle(row);
  const gap = parseFloat(style.columnGap);
  const x = event.clientX - row.getBoundingClientRect().left + row.scrollLeft - parseFloat(style.paddingLeft);
  const index = Math.floor((x + gap / 2) / (card.offsetWidth + gap));
  return Math.max(0, Math.min(railItems.value.length - 1, index));
}
function over(event: DragEvent) {
  if (!railDrag.value || !event.dataTransfer) return;
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = sorting.value >= 0 || event.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
  const task = taskAt(event.target as Element);
  hover.value = task?.key || 'rail';
  if (!task && sorting.value >= 0) destination.value = positionAt(event);
}
function drop(event: DragEvent) {
  const source = railDrag.value;
  if (!source) return;
  event.preventDefault();
  event.stopPropagation();
  if (sorting.value >= 0 && !taskAt(event.target as Element)) {
    const to = positionAt(event);
    if (to >= 0 && to !== sorting.value) {
      moveRailItem(sorting.value, to);
      persist();
    }
    finish();
    return;
  }
  commit(source, event.target as Element);
}
function commit(source: RailItem, element: Element) {
  const task = taskAt(element);
  folded.value = false;
  try {
    const before = railItems.value;
    feedback(task ? linkToTask(source, task) : pinItem(source));
    if (railItems.value !== before) persist();
  }
  catch { feedback('关联失败，请检查本地存储后重试'); }
  finally { finish(); }
}
function hit(event: PointerEvent) {
  const el = document.elementFromPoint(event.clientX, event.clientY);
  return el && root.value?.contains(el) ? el : null;
}
function leave(event: DragEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) clearTarget();
}
function visibility() { if (document.hidden) finish(); }
function escape(event: KeyboardEvent) { if (event.key === 'Escape' && railDrag.value) finish(); }
let stopWatching = () => {};
onMounted(() => {
  playerRailTarget.value = {
    move(event) {
      const el = hit(event);
      hover.value = el ? taskAt(el)?.key || 'rail' : '';
    },
    release(event) {
      const el = hit(event);
      if (!el || !railDrag.value) { finish(); return false; }
      commit(railDrag.value, el);
      return true;
    },
    cancel: finish
  };
  window.addEventListener('dragend', finish, true);
  window.addEventListener('drop', finish);
  reload();
  window.addEventListener('storage', storageChanged);
  window.addEventListener('pagehide', finish);
  window.addEventListener('keydown', escape, true);
  document.addEventListener('visibilitychange', visibility);
  let preferenceChanged = false;
  stopWatching = watchLocalStorageKeys([TODOIST_TOKEN_KEY, 'railAutoFold'], changes => {
    if (changes[TODOIST_TOKEN_KEY]) { reset(); persist(); }
    if (changes.railAutoFold) {
      preferenceChanged = true;
      autoFold.value = changes.railAutoFold.newValue === true;
    }
  });
  void readStorageWithFallback('railAutoFold').then(settings => {
    if (!preferenceChanged) autoFold.value = settings.railAutoFold === true;
  }).catch(() => { /* 读取失败时默认保持展开 */ });
});
onUnmounted(() => {
  playerRailTarget.value = null;
  window.removeEventListener('dragend', finish, true);
  window.removeEventListener('drop', finish);
  window.removeEventListener('storage', storageChanged);
  window.removeEventListener('pagehide', finish);
  window.removeEventListener('keydown', escape, true);
  document.removeEventListener('visibilitychange', visibility);
  pauseIdle(); stopWatching(); reset();
});
</script>

<template>
  <Teleport to="body">
    <section v-if="railDrag || railItems.length || message" ref="root" class="hanging-rail" aria-label="挂架"
      @pointerenter="pauseIdle" @pointerleave="restartIdle" @focusin="pauseIdle" @focusout="restartIdle"
      :class="{ 'is-over': hover === 'rail' }" @dragenter="over" @dragover="over" @dragleave="leave" @drop="drop" @pointerdown.stop @contextmenu.prevent.stop>
      <button v-if="folded && !railDrag" class="rail-toggle" type="button" @click="folded = false">
        <AppIcon name="pin" :size="14" /> 展开挂架 · {{ railItems.length }}
      </button>
      <template v-else>
        <div ref="line" class="rail-line" :class="{ dragging: !!railDrag, reordering: destination >= 0 }">
          <TransitionGroup name="rail">
          <!-- 临时素材的内部键可能含工作目录，DOM 仅标记槽位。 -->
          <article v-for="(item, index) in railItems" :key="item.key"
            :data-rail-key="item.kind === 'context' ? 'context:' + index : item.key" draggable="true"
            :class="[glass.class, item.kind, { active: hover === item.key, sorting: sorting === index }]"
            :style="{ ...glass.style, order: sorting >= 0 ? previewIndex(index) : undefined }"
            @dragstart.stop="startRailDrag($event, item)">
            <button class="preview" type="button" :title="item.title" :aria-label="(item.kind === 'context' ? '拖入 AI 输入框：' : '打开') + item.title" @click="openItem(item)">
              <small>{{ previewIndex(index) + 1 }} <AppIcon :name="icons[item.kind]" :size="13" />{{ item.kind === 'context' ? item.label : labels[item.kind] }}</small>
              <div v-if="item.kind === 'bili'" class="cover">
                <AppIcon name="play" :size="22" />
                <img v-if="item.video.cover" :key="item.video.cover" :src="toHttpsUrl(item.video.cover)" alt=""
                  referrerpolicy="no-referrer" draggable="false" @error="($event.target as HTMLImageElement).hidden = true" />
                <i v-if="item.progress" :style="{ width: item.progress * 100 + '%' }"></i>
              </div>
              <strong>{{ item.title }}</strong>
              <template v-if="item.kind === 'github'">
                <span class="description">{{ item.repo.description }}</span>
                <span class="meta">{{ item.repo.language }} {{ item.repo.stars != null ? '★ ' + item.repo.stars : '' }}</span>
              </template>
              <span v-else-if="item.kind === 'task'" class="meta">
                {{ item.priority ? 'P' + (5 - item.priority) : '' }} {{ item.dueText }}
              </span>
              <span v-else-if="item.kind === 'context'" class="meta">仅本页 · 拖入 AI 输入框</span>
              <span v-if="item.kind === 'task' && (hover === item.key || (sorting >= 0 && (railDrag?.kind === 'github' || railDrag?.kind === 'bili')))"
                class="link-hint">{{ hover === item.key ? '松开关联' : '拖到这里关联' }}</span>
            </button>
            <button class="remove" type="button" :aria-label="'取下' + item.title" title="仅从挂架取下" @click.stop="unpin(item.key)">
              <AppIcon name="close" :size="13" />
            </button>
          </article>
          </TransitionGroup>
          <div v-if="railDrag && !existing && railItems.length < RAIL_LIMIT" class="rail-space">松开挂上</div>
        </div>
        <footer>
          <span v-if="sorting < 0 && (message || railDrag)" role="status">{{ railDrag
            ? (existing ? '松开更新卡片' : railItems.length >= RAIL_LIMIT ? '挂架已满' : railDrag.kind === 'context' ? '仅本页挂放 · 可拖入 AI 输入框' : railDrag.kind === 'task' ? '拖到横杆上挂起任务' : '拖到任务卡上可关联视频或仓库')
            : message }}</span>
          <button v-if="railItems.length" class="rail-toggle" type="button" aria-label="收起挂架" @click="folded = true">
            <AppIcon name="minus" :size="14" /> 收起挂架
          </button>
        </footer>
      </template>
    </section>
  </Teleport>
</template>

<style scoped>
.hanging-rail {
  position: fixed; top: 0; left: 50%; transform: translateX(-50%); z-index: 2147483000;
  width: max-content; max-width: calc(100vw - 20px); color: var(--text); font-size: 12px;
  pointer-events: none; padding-top: 6px;
}
button { color: inherit; font: inherit; cursor: pointer; border: none; background: none; }
.rail-line {
  display: flex; gap: 14px; padding: 20px 12px 12px; overflow-x: auto; scrollbar-width: thin;
  background: linear-gradient(var(--border), var(--border)) center 8px / 100% 2px no-repeat;
}
article, .rail-space {
  flex: 0 0 clamp(146px, 13vw, 186px); height: 158px; position: relative; box-sizing: border-box;
  border: 1px solid var(--border); border-radius: 14px; background: var(--panel);
  box-shadow: none; overflow: visible;
}
article::before, .rail-space::before {
  content: ''; position: absolute; left: calc(50% - 4px); top: -16px; width: 8px; height: 22px;
  background: var(--surface); border: 1px solid var(--border); border-radius: 3px; z-index: 1;
  pointer-events: none;
}
.rail-line:not(.dragging) article:is(:hover, :focus-within) {
  border-color: color-mix(in srgb, var(--brand-accent) 50%, var(--border));
}
.rail-line:not(.dragging) article:is(:hover, :focus-within)::before { background: var(--brand-accent); }
@media (prefers-reduced-motion: no-preference) {
  article { transition: translate var(--tp-transition-base), border-color var(--tp-transition-fast), opacity var(--tp-transition-fast); }
  article::before { transition: background-color var(--tp-transition-fast), translate var(--tp-transition-base); }
  .rail-line:not(.dragging) article:is(:hover, :focus-within) { translate: 0 -3px; }
  .rail-line:not(.dragging) article:is(:hover, :focus-within)::before { translate: 0 3px; }
  /* 抬起后保留底沿命中区域，避免悬停在边缘时来回抖动。 */
  .rail-line:not(.dragging) article:hover::after { content:''; position:absolute; inset:100% 0 -5px; }
  .rail-move { transition: transform var(--tp-duration-base) cubic-bezier(.2,.75,.25,1), opacity var(--tp-transition-fast); }
}
.preview {
  width: 100%; height: 100%; border-radius: inherit; display: flex; flex-direction: column;
  gap: 6px; padding: 10px; text-align: left; overflow: hidden; cursor: grab;
}
small, .rail-toggle, footer, .remove, .rail-space, .link-hint { display: flex; align-items: center; justify-content: center; gap: 5px; }
small { font-size: 11px; height: 16px; }
.cover { width: 100%; height: 78px; position: relative; display: grid; place-items: center; background: var(--surface); border-radius: 8px; overflow: hidden; }
.cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cover i { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--brand-accent); }
strong, .description { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 16px; overflow: hidden; overflow-wrap: anywhere; }
.context strong, .task strong { margin-top: 6px; -webkit-line-clamp: 4; font-size: 14px; line-height: 19px; }
.description { -webkit-line-clamp: 3; }
.meta { margin-top: auto; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.remove { position: absolute; top: 4px; right: 4px; width: 26px; height: 26px; border-radius: 50%; }
.remove:hover, .rail-toggle:hover { background: var(--surface); }
.rail-space { border-style: dashed; }
.is-over .rail-space, article.active { outline: 2px solid var(--window-focus-color); }
.preview > :not(.link-hint) { pointer-events: none; }
/* 换位时始终由横杆接收拖放，避免移动中的卡片在松手前抢走落点。 */
.reordering article { pointer-events: none; }
.reordering .link-hint { pointer-events: auto; }
.sorting { opacity: .48; border: 1px dashed var(--window-focus-color); }
.sorting::before { background: var(--window-focus-color); }
.link-hint { position: absolute; inset: auto 4px 4px; height: 32px; background: var(--panel); border: 1px dashed var(--border); border-radius: 10px; }
.active .link-hint { border-color: var(--window-focus-color); }
/* 不让底栏两侧的透明空白截获下方输入框的拖放。 */
.rail-line, .rail-toggle, footer span { pointer-events:auto; }
footer { flex-wrap: wrap; }
.rail-toggle, footer span { padding: 5px 10px; border-radius: 16px; background: var(--panel); border: 1px solid var(--border); }
</style>
