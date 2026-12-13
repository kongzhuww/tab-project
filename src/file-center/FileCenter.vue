<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { AppButton, AppWindowFrame, AppIcon } from '../sdk/ui';
import { createModuleCapabilityBroker, createScopedModuleStorage } from '../sdk/modules';
import { getGlassSurfaceProps, attachNestedWheelScroll } from '../toolkit';
import { pluginMarketController as market } from '../modules/market-store';
import { readExtensionStorage, watchLocalStorageKeys } from '../core/storage-repo';
import { queryFileCatalog, type FileCatalogEntry } from '../services/file-catalog';
import { createFileReferenceRepository, FILE_REFERENCES_KEY, type FileReferenceEdge } from '../services/file-references';
import { UNIFIED_TRASH_KEY } from '../services/trash-and-history';
import { LIBRARY_CHANGE_KEY } from '../stickers/library-index';
import { fileCenterModule, fileCenterState as state } from './module';
import { collectFiles, identity, labels, neighbors, records, sources } from './catalog';
import { imageKeys, imageMetadata } from './images';
import FileTrash from './FileTrash.vue';
import Commands from './Commands.vue';

const enabled = () => market.isInstalled('file-center');
const active = computed(() => enabled() && state.visible);
const keys = [...Object.values(sources).map(s => s.key), ...imageKeys];
const broker = createModuleCapabilityBroker({ ...fileCenterModule, sharedReadKeys: keys }, { isEnabled: () => active.value });
const scoped = createScopedModuleStorage(broker, {
  read: list => readExtensionStorage(typeof list === 'string' ? list : [...list]),
  async write() { throw new Error('目录不能改写源文件'); }
});
const read = async (key: string) => (await scoped.read(key))[key];
const repo = createFileReferenceRepository();
const files = shallowRef<readonly FileCatalogEntry[]>([]), edges = shallowRef<readonly FileReferenceEdge[]>([]);
const error = ref(''), loading = ref(false), query = ref(''), filter = ref(''), chosen = ref(''), anchor = ref('');
const mode = ref<'files' | 'trash' | 'commands'>('files');
const search = ref<HTMLInputElement>(), nav = ref<HTMLElement>(), limit = ref(80), preview = ref('');
const byKey = computed(() => new Map(files.value.map(item => [identity(item), item])));
const current = computed(() => byKey.value.get(chosen.value));
const origin = computed(() => byKey.value.get(anchor.value));
const links = computed(() => current.value ? neighbors(current.value, edges.value) : []);
const results = computed(() => queryFileCatalog(files.value, { query: query.value, module: filter.value }));
const filters = computed(() => Object.entries(labels).filter(([id]) => id === 'book' || market.isInstalled(id === 'office' ? 'office' : 'backpack')));
const titleOf = (item: FileCatalogEntry) => item.title || '未命名';
let task: AbortController | undefined, timer: ReturnType<typeof setTimeout> | undefined;
function reset() {
  task?.abort(); clearTimeout(timer); files.value = []; edges.value = []; preview.value = '';
  chosen.value = anchor.value = query.value = filter.value = error.value = ''; loading.value = false;
}
async function refresh() {
  if (!active.value) return;
  task?.abort(); const request = task = new AbortController();
  loading.value = true; error.value = ''; preview.value = '';
  try {
    const data = await collectFiles(id => market.isInstalled(id), read, () => imageMetadata(read, request.signal), request.signal);
    const refs = await repo.load();
    if (!active.value || request.signal.aborted) return;
    files.value = data.entries; edges.value = refs;
    if (data.errors.length) error.value = `部分来源无法读取：${data.errors.join('、')}`;
    if (!current.value) chosen.value = '';
    if (!origin.value) anchor.value = '';
  } catch (e) { if (!request.signal.aborted) error.value = String(e); }
  finally { if (task === request) loading.value = false; }
}
function select(key: string) { chosen.value = key; preview.value = ''; }
async function inspect(item: FileCatalogEntry) {
  if (!active.value) return;
  if (item.module === 'office' && market.isInstalled('office')) {
    window.open(`office.html?document=${encodeURIComponent(item.id)}`, '_blank', 'noopener'); return;
  }
  const source = sources[item.module as keyof typeof sources];
  if (!source || (source.owner && !market.isInstalled(source.owner))) return;
  const request = task;
  try {
    const record = records(item.module, await read(source.key)).find(r => r.id === item.id);
    if (task !== request || !active.value || current.value !== item) return;
    if (!record) throw new Error('资料已变化，请刷新');
    preview.value = item.module === 'book'
      ? (record.items || []).map((i: { title?: string; url?: string }) => i.title || i.url).join('\n') || '空书籍'
      : item.module === 'article'
        ? [record.url ? `来源：${record.url}` : '', String(record.content || record.summary || '暂无正文')].filter(Boolean).join('\n\n')
        : [Array.isArray(record.tags) && record.tags.length ? `标签：${record.tags.join(', ')}` : '', String(record.content || '暂无内容')].filter(Boolean).join('\n\n');
  } catch (e) { error.value = String(e); }
}
async function change(edge?: FileReferenceEdge) {
  if (!active.value || state.writing || !current.value) return;
  state.writing = true;
  try {
    await broker.assertStorageWrite(FILE_REFERENCES_KEY);
    if (edge) await repo.unlink(edge.source, edge.target, edge.relation);
    else if (origin.value && chosen.value !== anchor.value) await repo.link(origin.value, current.value, 'links-to');
    anchor.value = ''; await refresh();
  } catch (e) { error.value = String(e); }
  finally { state.writing = false; }
}
function hide() { state.visible = false; }
watch([query, filter], () => { limit.value = 80; });
watch(nav, (el, _, cleanup) => { if (el) cleanup(attachNestedWheelScroll(el)); });
watch(() => state.commandRequest, req => { if (active.value && req > 0) mode.value = 'commands'; }, { immediate: true });
watch([active, () => market.isInstalled('office'), () => market.isInstalled('backpack')], ([visible], _, cleanup) => {
  reset();
  if (!visible) { mode.value = 'files'; state.commandRequest = 0; if (!enabled()) hide(); return; }
  void refresh(); void nextTick(() => search.value?.focus());
  cleanup(watchLocalStorageKeys([...keys, FILE_REFERENCES_KEY, LIBRARY_CHANGE_KEY, UNIFIED_TRASH_KEY], () => {
    clearTimeout(timer); timer = setTimeout(refresh, 180);
  }));
}, { immediate: true });
onBeforeUnmount(reset);
</script>
<template>
  <AppWindowFrame window-id="file-center" title="文件中心" icon="folder" :visible="active" :default-width="960" :default-height="630" :min-width="600" :min-height="380" :show-maximize="true" @close="hide" @minimize="hide">
    <section v-if="active" class="fc">
      <header><AppButton size="sm" :active="mode==='files'" @click="mode='files'">全部资料</AppButton>
        <AppButton size="sm" :active="mode==='trash'" @click="mode='trash'">回收站</AppButton>
        <AppButton size="sm" :active="mode==='commands'" @click="mode='commands'">命令 · Ctrl/⌘ K</AppButton>
        <span class="grow"/><AppButton size="sm" variant="ghost" :disabled="loading" @click="refresh">{{ loading ? '读取中…' : '刷新' }}</AppButton></header>
      <p v-if="error" role="alert">{{ error }}</p>
      <Commands v-if="mode==='commands'" @files="mode='files'; nextTick(() => search?.focus())" @trash="mode='trash'" @ran="mode='files'; hide()"/>
      <FileTrash v-else-if="mode==='trash'" @changed="refresh"/>
      <template v-else>
        <input ref="search" v-model="query" type="search" maxlength="120" placeholder="搜索文章、提示词、书籍、图片或表格标题" aria-label="按标题搜索" @keydown.enter="results[0] && select(identity(results[0]))" />
        <nav ref="nav"><AppButton size="xs" :active="!filter" @click="filter=''">全部 · {{ files.length }}</AppButton><AppButton v-for="[id,label] in filters" :key="id" size="xs" :active="filter===id" @click="filter=id">{{ label }}</AppButton></nav>
        <div v-if="origin" class="hint">正从「{{ origin.title }}」建立引用，请选择另一份资料。<AppButton size="xs" @click="anchor=''">取消</AppButton></div>
        <main><div class="list">
          <button v-for="item in results.slice(0,limit)" :key="identity(item)" class="row" :class="{selected:chosen===identity(item)}" @click="select(identity(item))">
            <small>{{ labels[item.module] }}</small><span>{{ titleOf(item) }}</span><small v-if="item.updatedAt">{{ new Date(item.updatedAt).toLocaleDateString() }}</small>
          </button>
          <AppButton v-if="results.length>limit" size="sm" @click="limit+=80">显示更多 · {{ results.length-limit }}</AppButton>
          <p v-if="!loading && !results.length">{{ query ? '没有匹配的标题' : '暂无可用资料，请检查来源组件是否开启。' }}</p>
        </div>
        <aside v-bind="getGlassSurfaceProps()">
          <template v-if="current"><small>{{ labels[current.module] }}</small><h3>{{ titleOf(current) }}</h3>
            <AppButton v-if="current.module!=='image'" size="xs" @click="inspect(current)">{{ current.module==='office' ? '打开表格' : '查看内容' }}</AppButton>
            <AppButton v-if="!origin" size="xs" @click="anchor=chosen">添加引用</AppButton>
            <AppButton v-else-if="anchor!==chosen" size="xs" :disabled="state.writing" @click="change()">确认引用此项</AppButton>
            <pre v-if="preview">{{ preview }}</pre>
            <h4>引用和反向引用 · {{ links.length }}</h4>
            <div v-for="link in links" :key="link.edge.id" class="link">
              <small>{{ link.outgoing ? '引用' : '被引用' }}</small>
              <button :disabled="!byKey.has(identity(link.other))" @click="select(identity(link.other))">{{ byKey.get(identity(link.other))?.title || '来源未启用或不可用' }}</button>
              <AppButton v-if="link.edge.relation==='links-to'" size="xs" variant="ghost" :disabled="state.writing" @click="change(link.edge)">解除</AppButton>
            </div><p v-if="!links.length">引用只关联资料，不复制文件，也不会自动删除原件。</p>
          </template>
          <template v-else><AppIcon name="folder" :size="26"/><h3>选择一份资料</h3><p>查看详情或跨模块建立引用。图片来自背包当前图库的已有索引，不扫描磁盘。</p></template>
        </aside></main>
      </template>
    </section>
  </AppWindowFrame>
</template>
<style scoped>
.fc{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0;height:100%;box-sizing:border-box;padding:16px;gap:12px;color:var(--text);font-size:13px;background:var(--panel)}
header,nav,.hint,.link,.row{display:flex;align-items:center;gap:8px}nav{overflow:auto;flex-shrink:0}.grow,.row span,.link button:first-of-type{flex:1;min-width:0}
input,.row,aside{border-radius:10px}input{padding:11px;border:1px solid var(--border);color:inherit;background:var(--surface)}main{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(210px,1fr);gap:14px;min-height:0;flex:1}.list,aside{overflow:auto;overscroll-behavior:contain}aside{padding:16px;border:1px solid var(--border);overflow-wrap:anywhere}button{font:inherit;color:inherit;border:none;background:transparent;cursor:pointer;text-align:left}.row{width:100%;padding:12px 9px}.row:hover,.selected{background:color-mix(in srgb,#0284c7 13%,var(--surface))}.row span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.row small:first-child{width:60px}small,p{color:var(--muted)}p{margin:4px 0;line-height:1.7}h3,h4{color:var(--heading);margin:12px 0}pre{white-space:pre-wrap;max-height:220px;overflow:auto;font:inherit;line-height:1.6}.link{margin:8px 0}.hint{overflow-wrap:anywhere}
</style>
