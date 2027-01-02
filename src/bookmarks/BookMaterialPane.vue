<script setup lang="ts">
import { dragVideo, dragRepository, railDrag, railItems } from '../layout/hanging-rail';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { createMotionController } from '../sdk/motion';
import { AppIcon } from '../sdk/ui';
import { notifications } from '../sdk/notifications';
import type { BoardLinkItem } from '../launcher/board-types';
import { parseMaterial, type ChangeMaterial, type MaterialKind } from './book-materials';

const props = defineProps<{
  item: BoardLinkItem;
  hasImage: boolean;
  imageSaving: boolean;
  busy: boolean;
  changeMaterial?: ChangeMaterial;
}>();
const emit = defineEmits<{ imagePaste: [event: ClipboardEvent] }>();
const pages = ['github', 'snapshot', 'bili'] as const;
type Page = typeof pages[number];
const labels = { github: 'GitHub 仓库', snapshot: '网页快照', bili: 'B 站视频' };
const page = ref<Page>('snapshot');
const pane = ref<HTMLElement>();
const content = ref<HTMLElement>();
const motion = createMotionController();
watch(page, (next, previous) => {
  if (!content.value) return;
  const offset = pages.indexOf(next) > pages.indexOf(previous) ? '22%' : '-22%';
  motion.play(content.value, [
    { translate: `0px ${offset}`, opacity: 0.4 },
    { translate: '0px 0px', opacity: 1 },
  ]);
}, { flush: 'post' });
onBeforeUnmount(() => motion.dispose());
const pending = ref(false);
const active = computed(() => page.value === 'snapshot' ? undefined : props.item.materials?.[page.value]);
const busy = computed(() => pending.value || props.imageSaving);
function filled(key: Page) { return key === 'snapshot' ? props.hasImage : !!props.item.materials?.[key]; }
function choose(key: Page) {
  if (busy.value) return;
  page.value = key;
  pane.value?.focus({ preventScroll: true });
}
function step(direction: number) {
  choose(pages[Math.max(0, Math.min(2, pages.indexOf(page.value) + direction))]);
}
let lastWheel = -Infinity, lastDirection = 0, delta = 0;
function wheel(event: WheelEvent) {
  if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  event.preventDefault();
  const direction = Math.sign(event.deltaY);
  const gap = event.timeStamp - lastWheel;
  lastWheel = event.timeStamp;
  if (direction !== lastDirection || gap > 150 || Math.abs(event.deltaY) >= 100) delta = 0;
  lastDirection = direction;
  if (delta === Infinity) return;
  delta += Math.abs(event.deltaY) * (event.deltaMode ? 24 : 1);
  if (delta >= 18) { delta = Infinity; step(direction); }
}
let touchY = 0;
function swipe(event: TouchEvent) {
  const dy = touchY - event.changedTouches[0].clientY;
  if (Math.abs(dy) > 30) { event.preventDefault(); step(Math.sign(dy)); }
}
function warn(message: string) { notifications.show({ appName: '书籍', title: '关联资料', message }); }
async function save(kind: MaterialKind, target: ReturnType<typeof parseMaterial>) {
  if (busy.value || !props.changeMaterial) return;
  if (props.busy) { warn('书签正在保存，请稍后重试。'); return; }
  pending.value = true;
  try { await props.changeMaterial(props.item, kind, target); }
  catch (error) { warn(error instanceof Error ? error.message : '未能保存资料，请刷新核对。'); }
  finally { pending.value = false; }
}
function addMaterial(target: NonNullable<ReturnType<typeof parseMaterial>>) {
  if (busy.value || props.busy) { warn('书签正在保存，请稍后重试。'); return; }
  choose(target.kind);
  if (props.item.materials?.[target.kind]?.url !== target.url) void save(target.kind, target);
}

// 只接收本页挂架上的卡片，不解析外部拖入的数据，也不改变挂架顺序。
const overRail = ref(false);
const railSource = computed(() => {
  const item = railDrag.value;
  if (!props.changeMaterial || !item || (item.kind !== 'github' && item.kind !== 'bili') || !railItems.value.includes(item)) return;
  return item;
});
watch(railSource, () => { overRail.value = false; });
function dragOver(event: DragEvent) {
  if (!railSource.value || !event.dataTransfer) return;
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = busy.value || props.busy ? 'none' : 'copy';
  overRail.value = !busy.value && !props.busy;
}
function dragLeave(event: DragEvent) {
  if (!pane.value?.contains(event.relatedTarget as Node | null)) overRail.value = false;
}
function dropMaterial(event: DragEvent) {
  const source = railSource.value;
  if (!source) return;
  event.preventDefault();
  event.stopPropagation();
  overRail.value = false;
  const target = parseMaterial(source.kind === 'github' ? `https://github.com/${source.repo.fullName}` : source.video.url);
  if (!target || target.kind !== source.kind) {
    warn(source.kind === 'bili' ? '这条视频缺少 BV 号，请粘贴完整的 BV 视频链接。' : '无法识别仓库地址。');
    return;
  }
  addMaterial(target);
}
function paste(event: ClipboardEvent) {
  const target = parseMaterial(event.clipboardData?.getData('text/plain') || '');
  if (target) {
    event.preventDefault();
    addMaterial(target);
  } else if (Array.from(event.clipboardData?.items || []).some(entry => entry.type.startsWith('image/'))) {
    event.preventDefault();
    if (busy.value) return;
    choose('snapshot');
    emit('imagePaste', event);
  } else warn('请粘贴 GitHub 仓库地址、B 站 BV 视频链接或快照图片。');
}

interface Preview { title: string; detail?: string; cover?: string; cid?: number }
const preview = ref<Preview>();
const loading = ref(false);
const cache = new Map<MaterialKind, { url: string; data: Preview }>();
// 不在开书时请求所有材料；只读取当前页，切走即取消，离线仍能使用原生链接。
watch(() => active.value?.url, async (url, _, cleanup) => {
  const link = active.value;
  preview.value = undefined;
  loading.value = false;
  if (!url || !link) return;
  const saved = cache.get(link.kind);
  if (saved?.url === url) { preview.value = saved.data; return; }
  const controller = new AbortController();
  const signal = controller.signal;
  let current = true;
  const timeout = setTimeout(() => controller.abort(), 12000);
  cleanup(() => { current = false; clearTimeout(timeout); controller.abort(); });
  loading.value = true;
  try {
    let data: Preview;
    if (link.kind === 'bili') {
      const { bilibiliService } = await import('../services/bilibili.service');
      const view = await bilibiliService.getVideoView(link.name, signal);
      const pic = new URL(view.pic, 'https://www.bilibili.com');
      const cover = /\.hdslb\.com$/i.test(pic.hostname) && ['https:', 'http:'].includes(pic.protocol) ? `https://${pic.hostname}${pic.pathname}` : '';
      data = { title: String(view.title || link.name), cover, cid: view.pages?.[(link.part || 1) - 1]?.cid };
    } else {
      const { readGitHubJson, createGitHubReadHeaders } = await import('../github/api-client');
      const { data: repo } = await readGitHubJson<{ description?: string; language?: string; stargazers_count?: number }>(`/repos/${link.name}`, {
        headers: createGitHubReadHeaders(), signal, timeoutMs: 10000, maxBytes: 512 * 1024,
      });
      data = { title: repo.description || '', detail: [repo.language, typeof repo.stargazers_count === 'number' ? `★ ${repo.stargazers_count.toLocaleString()}` : ''].filter(Boolean).join(' · ') };
    }
    if (!signal.aborted) { preview.value = data; cache.set(link.kind, { url, data }); }
  } catch { /* 服务不可用时保留名称、打开与移除操作。 */ }
  finally { clearTimeout(timeout); if (current) loading.value = false; }
});
function dragMaterial(event: DragEvent) {
  const link = active.value;
  if (!link || busy.value) { event.preventDefault(); return; }
  if (link.kind === 'github') dragRepository(event, { full_name: link.name, description: preview.value?.title });
  else dragVideo(event, { bvid: link.name, url: link.url, title: preview.value?.title, cover: preview.value?.cover });
}
async function open() {
  const link = active.value, data = preview.value;
  if (!link) return;
  try {
    if (link.kind === 'github') {
      const { githubRepoDetailController } = await import('../github/repo-detail-store');
      await githubRepoDetailController.open(link.name);
    } else {
      const { biliMiniPlayerController } = await import('../bilibili/mini-player-store');
      await biliMiniPlayerController.openVideo({ bvid: link.name, title: data?.title, cover: data?.cover, url: link.url, cid: data?.cid, restoreMeta: { currentPageIndex: (link.part || 1) - 1 } });
    }
  } catch { warn('暂时无法打开资料，请稍后重试。'); }
}
</script>

<template>
  <div ref="pane" class="bk-slot-note" :class="{ 'has-image': page === 'snapshot' && hasImage }"
    tabindex="0" role="group" :aria-label="`${item.title} · ${labels[page]}，滚轮或上下键切换，Ctrl+V 粘贴`"
    :aria-busy="busy || loading" :data-material-page="page"
    @dragover="dragOver" @dragleave="dragLeave" @drop="dropMaterial"
    @pointerdown.stop @paste.stop="paste" @wheel.stop="wheel"
    @touchstart.passive="touchY = $event.touches[0].clientY" @touchend="swipe"
    @keydown.up.prevent.stop="step(-1)" @keydown.down.prevent.stop="step(1)">
    <div ref="content" class="material-content">
    <slot v-if="page === 'snapshot'" />
    <template v-else>
      <button v-if="active" type="button" class="material-link" draggable="true" @dragstart.stop="dragMaterial" :class="page" :title="`${active.url} · Ctrl+V 替换`" @click.stop="open">
        <template v-if="page === 'bili'">
          <img draggable="false" v-if="preview?.cover" :src="preview.cover" referrerpolicy="no-referrer" decoding="async" alt="" @error="($event.target as HTMLImageElement).hidden = true" />
          <AppIcon name="play" :size="24" />
          <strong>{{ preview?.title || active.name }}</strong>
        </template>
        <template v-else>
          <AppIcon name="github" :size="21" />
          <strong>{{ active.name }}</strong>
          <span v-if="preview?.title">{{ preview.title }}</span>
          <small>{{ preview?.detail || 'GitHub' }}</small>
        </template>
      </button>
      <span v-else class="material-empty">{{ labels[page] }}<br />从挂架拖入或 Ctrl+V 粘贴</span>
      <button v-if="active" type="button" class="material-remove" :aria-label="`移除${labels[page]}`" :title="`移除${labels[page]}`" :disabled="busy || props.busy" @click.stop="save(active.kind, null)"><AppIcon name="close" :size="11" /></button>
    </template>
    </div>
    <div v-if="busy || loading" class="bk-image-progress" role="status" aria-live="polite">
      <AppIcon name="refresh" :size="18" spin />
      <span>{{ busy ? '处理中…' : '加载中…' }}</span>
    </div>
    <div v-if="overRail && railSource" class="material-drop">
      松开{{ filled(railSource.kind) ? '替换' : '添加' }}{{ labels[railSource.kind] }}
    </div>
    <nav class="material-dots" aria-label="切换资料">
      <button v-for="key in pages" :key="key" type="button" :class="{ filled: filled(key) }" :aria-current="page === key ? 'true' : undefined"
        :title="`${labels[key]} · ${filled(key) ? '已添加' : '未添加'}`" :aria-label="`${labels[key]}，${filled(key) ? '已添加' : '未添加'}`" @click.stop="choose(key)" />
    </nav>
  </div>
</template>

<style scoped>
.bk-slot-note { touch-action: pan-x; }
.material-content { position:relative; display:flex; justify-content:center; align-items:center; width:100%; height:100%; min-height:0; }
.material-dots { position:absolute; right:4px; top:50%; transform:translateY(-50%); display:grid; background:var(--panel); border-radius:12px; border:1px solid var(--border); z-index:3; }
.material-dots button { display:grid; place-items:center; width:17px; height:18px; border:0; padding:0; background:none; color:var(--muted); cursor:pointer; }
.material-dots button::before { content:''; width:6px; height:6px; border:1px solid currentColor; border-radius:50%; }
.material-dots .filled::before { background:currentColor; }
.material-dots [aria-current] { color:var(--brand-accent); }
.material-dots [aria-current]::before { outline:1px solid currentColor; outline-offset:2px; }
.material-empty { text-align:center; color:var(--muted); font-size:11px; line-height:1.7; padding-right:16px; }
.material-link { position:absolute; inset:0; width:100%; height:100%; display:flex; flex-direction:column; justify-content:center; gap:5px; align-items:flex-start; padding:8px 27px 8px 10px; color:var(--text); background:var(--surface); border:none; text-align:left; cursor:pointer; font-size:12px; overflow:hidden; }
.material-link strong, .material-link span { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; max-width:100%; }
.material-link span, .material-link small { font-size:11px; color:var(--muted); }
.bili { align-items:center; padding:0; }
.bili img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.bili strong, .bili :deep(.lw-app-icon), .material-remove { background:var(--panel); color:var(--text); border-radius:6px; padding:4px; }
.bili :deep(.lw-app-icon) { position:relative; border-radius:50%; }
.bili strong { position:absolute; bottom:4px; left:5px; right:24px; white-space:nowrap; display:block; text-overflow:ellipsis; font-size:11px; }
.material-remove { position:absolute; top:5px; left:5px; display:grid; border:1px solid var(--border); cursor:pointer; opacity:0; }
.bk-slot-note:hover .material-remove, .material-remove:focus-visible { opacity:1; }
.bk-image-progress {
  position: absolute;
  z-index: 2;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  white-space: nowrap;
  pointer-events: none;
}
.material-drop {
  position:absolute; inset:0; z-index:4; display:grid; place-items:center; pointer-events:none;
  background:var(--panel); color:var(--text); border:2px dashed var(--window-focus-color);
  border-radius:inherit; font-size:12px;
}
</style>
