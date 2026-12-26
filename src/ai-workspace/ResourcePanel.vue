<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { AppIcon, EmptyState, PaginationBar, SearchInput, WindowControls } from '../sdk/ui';
import { useRepositorySnapshot } from '../github/useRepositorySnapshot';
import { loadStarRepositorySnapshot } from '../github/repository-picker';
import { toHttpsUrl } from '../core/url-utils';
import type { BiliFolderData, BiliVideoData } from '../services/bilibili.service';
import type { ResourceAttachment } from './resource-content';
const props = defineProps<{ kind:'bilibili'|'github'; selectedResources:ResourceAttachment[]; disabled?:boolean }>();
const emit = defineEmits<{ close:[]; select:[resource:ResourceAttachment]; dragStart:[resource:ResourceAttachment]; dragEnd:[] }>();
const ready=ref(false),loading=ref(false),error=ref(''),warning=ref('');
const selectedId=ref(''),folders=ref<BiliFolderData[]>([]),videos=ref<BiliVideoData[]>([]),total=ref(0),page=ref(1),hasMore=ref(false),query=ref('');
const pageSize=18;
const totalPages=computed(()=>Math.max(1,page.value+(hasMore.value?1:0),Math.ceil(total.value/pageSize)));
let generation=0,alive=true;
const stars = props.kind === 'github' ? useRepositorySnapshot(
  loadStarRepositorySnapshot,
  () => {
    query.value = '';
    selectedId.value = 'star-all';
    void stars?.refresh();
  }
) : null;
const starData = computed(() => stars?.data.value);
const starsLoading = computed(() => stars?.loading.value ?? false);
const starsError = computed(() => stars?.error.value);
function folderKey(folder:BiliFolderData){return folder.isSeason?`season:${folder.id}`:String(folder.id||folder.fid);}
const options = computed(() => props.kind === 'bilibili'
  ? folders.value.map(folder => ({
      id: folderKey(folder), label: folder.title, count: folder.media_count,
      group: folder.isOther ? '其他收藏' : folder.isCollected ? '收藏的合集 / 收藏夹' : '我创建的收藏夹'
    }))
  : [
      { id: 'star-all', label: '全部 Star 收藏', count: starData.value?.repos.length ?? 0, group: 'Star 收藏' },
      ...(starData.value?.lists ?? []).map(list => ({ id: 'star-group:' + list.name, label: list.name, group: 'Star 收藏' }))
    ]);
const groups=computed(()=>[...new Set(options.value.map(item=>item.group||''))]);
const selected=computed(()=>options.value.find(item=>item.id===selectedId.value));
const displayedRepos = computed(() => {
  const data = starData.value;
  if (!data) return [];
  const q = query.value.trim().toLowerCase();
  const group = selectedId.value.slice('star-group:'.length);
  return data.repos.filter(repo =>
    (selectedId.value === 'star-all' || repo.groups.includes(group)) &&
    (!q || repo.fullName.toLowerCase().includes(q) || repo.description.toLowerCase().includes(q))
  );
});
const displayedVideos=computed(()=>{const q=query.value.trim().toLowerCase();return q?videos.value.filter(video=>video.title.toLowerCase().includes(q)):videos.value;});
function isSelected(kind:ResourceAttachment['kind'],id:string){return props.selectedResources.some(item=>item.kind===kind&&item.id.toLowerCase()===id.toLowerCase());}
function videoResource(video:BiliVideoData):ResourceAttachment|null{if(!/^BV[0-9A-Za-z]{10}$/.test(video.bvid||''))return null;return {kind:'bilibili',id:video.bvid,title:video.title,url:`https://www.bilibili.com/video/${video.bvid}`,author:video.upper?.name,duration:video.duration};}
function repoResource(repo:{fullName:string;description:string|null;language:string|null;visibility:'public'|'private'|'unknown'}):ResourceAttachment|null{if(!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(repo.fullName))return null;return {kind:'github',id:repo.fullName,title:repo.fullName,url:`https://github.com/${repo.fullName}`,description:repo.description||'',language:repo.language,visibility:repo.visibility};}
function select(resource:ResourceAttachment|null){if(resource&&!props.disabled)emit('select',resource);}
function drag(event:DragEvent,resource:ResourceAttachment|null){if(!resource||props.disabled){event.preventDefault();return;}event.dataTransfer?.setData('application/x-tab-project-resource','resource');if(event.dataTransfer)event.dataTransfer.effectAllowed='copy';emit('dragStart',resource);}
function duration(seconds:number){if(!Number.isFinite(seconds)||seconds<=0)return '';const n=Math.floor(seconds);return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;}
function count(value?:number){if(!Number.isFinite(value))return '播放量未知';return Number(value)>=10000?`${(Number(value)/10000).toFixed(1)}万`:String(value);}
function updatedDate(value:string){return /^\d{4}-\d{2}-\d{2}/.test(value||'')?value.slice(0,10):'';}
async function loadFolder(id:string,nextPage=1){
 const seq=++generation;selectedId.value=id;if(nextPage===1){videos.value=[];total.value=0;page.value=1;hasMore.value=false;}loading.value=true;error.value='';
 try{const {bilibiliService}=await import('../services/bilibili.service');const data=await bilibiliService.getFolderVideos(id,nextPage,pageSize);if(alive&&seq===generation){videos.value=data.medias.slice(0,pageSize);total.value=data.total;hasMore.value=data.hasMore;page.value=nextPage;}}
 catch(e){if(alive&&seq===generation)error.value=e instanceof Error?e.message:'视频读取失败';}
 finally{if(alive&&seq===generation)loading.value=false;}
}
async function loadFolders(){
 const seq=++generation;loading.value=true;error.value='';warning.value='';videos.value=[];folders.value=[];selectedId.value='';
 try{const {bilibiliService}=await import('../services/bilibili.service');const user=await bilibiliService.getUserNav();if(!alive||seq!==generation)return;if(!user.isLogin||!user.mid)throw new Error('未登录 B 站，请先在 B 站插件中登录。');
 const collectAll=async()=>{const first=await bilibiliService.getCollectedFolders(1,50,user.mid);const list=[...first.list];let partial=false;const maxPages=Math.min(20,Math.ceil(Math.max(0,Number(first.count)||0)/50));if(maxPages>1 && list.length<first.count){const pageNums:number[]=[];for(let pn=2;pn<=maxPages;pn++)pageNums.push(pn);const results:Array<any[]|null>=new Array(pageNums.length).fill(null);let cursor=0;const workerCount=Math.min(4,pageNums.length);await Promise.all(Array.from({length:workerCount},async()=>{while(cursor<pageNums.length){const idx=cursor++;if(!alive||seq!==generation){partial=true;return;}try{const next=await bilibiliService.getCollectedFolders(pageNums[idx],50,user.mid);if(!next.list.length){partial=true;return;}results[idx]=next.list;}catch{partial=true;return;}}}));for(const items of results){if(items)list.push(...items);else partial=true;}}return {list,partial:partial||list.length<first.count};};
 const [created,collected]=await Promise.allSettled([bilibiliService.getCreatedFolders(user.mid),collectAll()]);if(!alive||seq!==generation)return;if(created.status==='rejected'&&collected.status==='rejected')throw new Error('收藏夹读取失败，请检查网络后重试。');if(created.status==='rejected'||collected.status==='rejected'||(collected.status==='fulfilled'&&collected.value.partial))warning.value='部分收藏夹读取失败或数量超过上限，可刷新重试。';folders.value=[...(created.status==='fulfilled'?created.value:[]),...(collected.status==='fulfilled'?collected.value.list:[]),...bilibiliService.getOtherFolders()];const first=folders.value.find(folder=>!folder.isOther)||folders.value[0];if(first){await loadFolder(folderKey(first));return;}}
 catch(e){if(alive&&seq===generation)error.value=e instanceof Error?e.message:'收藏夹读取失败';}finally{if(alive&&seq===generation)loading.value=false;}
}
function selectBoard(id: string) {
  query.value = '';
  if (props.kind === 'bilibili') void loadFolder(id);
  else selectedId.value = id;
}
onMounted(() => {
  ready.value = true;
  if (stars) {
    selectedId.value = 'star-all';
    void stars.refresh();
  } else void loadFolders();
});
onBeforeUnmount(() => { alive = false; generation++; emit('dragEnd'); });
</script>
<template>
  <section class="resource-browser" :aria-label="kind==='bilibili'?'B站收藏夹':'GitHub 仓库'">
    <header class="browser-header"><div><strong>{{ kind==='bilibili'?'B 站收藏夹':'GitHub Star 收藏' }}</strong><small>点击添加或拖到上方输入框 · 不会自动发送</small></div><div class="browser-header-actions"><button type="button" :disabled="loading||starsLoading" @click="kind==='bilibili'?loadFolders():stars?.refresh()"><AppIcon name="refresh" :size="12" :spin="loading||starsLoading" /><span>刷新</span></button><WindowControls :show-minimize="false" size="sm" close-label="关闭资源浏览" @close="emit('close')" /></div></header>
    <div class="browser-layout"><nav class="browser-folders" aria-label="资源分组"><div v-for="group in groups" :key="group" class="folder-group"><small>{{ group }}</small><button v-for="option in options.filter(item=>item.group===group)" :key="option.id" type="button" :class="{selected:selectedId===option.id}" @click="selectBoard(option.id)"><span class="folder-label">{{ kind==='bilibili'?'▰':'▸' }} &nbsp;{{ option.label }}</span><span v-if="'count' in option && option.count!=null" class="folder-count">{{ option.count }}</span></button></div><p v-if="!options.length && !loading" class="hint">暂无可用分组</p></nav>
      <div class="browser-content" :aria-busy="loading || starsLoading" :data-read-state="stars?.phase.value"><div class="browser-toolbar"><strong>{{ selected?.label||'选择分组' }}</strong><div class="browser-search-wrap"><SearchInput v-model="query" size="xs" :placeholder="kind==='bilibili'?'搜索当前页视频':'搜索仓库'" aria-label="筛选已加载资源" /></div></div>
        <EmptyState v-if="!ready || (loading && !videos.length) || stars?.phase.value === 'loading'" compact variant="loading" description="正在读取…" />
        <EmptyState v-if="error" compact variant="error" :description="error" action-label="重试" @action="loadFolders" />
        <p v-if="warning" class="hint">{{ warning }}</p>
        <EmptyState v-if="starsError && !starData" compact variant="error" :description="starsError" action-label="重试" @action="stars?.refresh()" />
        <p v-else-if="starsError" class="hint" role="alert">{{ starsError }} 当前显示已有收藏。</p>
        <p v-if="starData?.warning" class="hint">{{ starData.warning }}</p>
        <template v-if="ready && kind==='bilibili'"><EmptyState v-if="!loading&&!error&&!displayedVideos.length" compact icon="📺" :description="query?'当前页没有匹配视频。':'该收藏夹暂无视频。'" /><div class="video-grid"><article v-for="video in displayedVideos" :key="`${video.bvid}-${video.id}`" class="video-card" :draggable="!disabled && Boolean(videoResource(video))" @dragstart="drag($event,videoResource(video))" @dragend="emit('dragEnd')"><button type="button" class="cover" :disabled="disabled || !videoResource(video)" :aria-label="`${isSelected('bilibili',video.bvid)?'移除':'添加'} ${video.title}`" :aria-pressed="isSelected('bilibili',video.bvid)" @click="select(videoResource(video))"><img v-if="video.cover" :src="toHttpsUrl(video.cover)" alt="" loading="lazy" referrerpolicy="no-referrer" /><span v-else class="cover-placeholder">▶</span><span class="cover-action" :class="{ selected:isSelected('bilibili',video.bvid) }">{{ isSelected('bilibili',video.bvid)?'✓ 已添加':'＋ 添加' }}</span><span v-if="duration(video.duration)" class="duration">{{ duration(video.duration) }}</span></button><strong>{{ video.title }}</strong><small>{{ video.upper?.name||'UP 主未知' }} · ▶ {{ count(video.cnt_info?.play) }}</small></article></div><div v-if="page>1 || hasMore" class="resource-pager"><PaginationBar compact :current-page="page" :total-pages="totalPages" :has-next="hasMore" :loading="loading" :summary-text="`${page} / ${totalPages}`" @page="(p) => loadFolder(selectedId, p)" /></div></template>
        <template v-else-if="ready && kind==='github'"><EmptyState v-if="starData && !starsLoading && !starsError&&!displayedRepos.length" compact icon="📦" :description="starData.repos.length ? '该分组暂无匹配仓库。' : '暂无 Star 收藏。'" /><div class="repo-grid"><button v-for="repo in displayedRepos" :key="repo.id" type="button" class="repo-card" :class="{ 'is-selected':isSelected('github',repo.fullName) }" :disabled="disabled || !repoResource(repo)" :aria-pressed="isSelected('github',repo.fullName)" :aria-label="`${isSelected('github',repo.fullName)?'移除':'添加'} ${repo.fullName}`" :draggable="!disabled && Boolean(repoResource(repo))" @click="select(repoResource(repo))" @dragstart="drag($event,repoResource(repo))" @dragend="emit('dragEnd')"><div class="repo-title"><img v-if="repo.avatar" class="repo-avatar" :src="repo.avatar" alt="" loading="lazy" referrerpolicy="no-referrer" /><span v-else class="repo-avatar repo-avatar-fallback">{{ repo.fullName.charAt(0).toUpperCase() }}</span><strong><span>{{ repo.fullName.split('/')[0] }}/</span>{{ repo.fullName.split('/').slice(1).join('/') }}</strong><span class="repo-add">{{ isSelected('github',repo.fullName)?'✓':'＋' }}</span></div><div class="repo-badges"><span v-for="group in repo.groups.slice(0,2)" :key="group" class="repo-group">▣ {{ group }}</span><span v-if="!repo.groups.length" class="repo-visibility">Star</span><span v-if="repo.groups.length>2" class="repo-visibility">+{{ repo.groups.length-2 }}</span></div><p>{{ repo.description||'暂无描述' }}</p><div class="repo-meta"><span>★ {{ repo.stargazersCount }}</span><span v-if="repo.language">{{ repo.language }}</span><span v-if="updatedDate(repo.updatedAt)">更新 {{ updatedDate(repo.updatedAt) }}</span></div></button></div></template>
      </div>
    </div><footer>添加后仅放入草稿；视频字幕或仓库 README 需手动读取并确认附带。</footer>
  </section>
</template>
<style scoped>
.resource-browser{flex:1;min-height:260px;display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--border);border-radius:12px;background:var(--panel);color:var(--text)}.browser-header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--border)}.browser-header-actions{display:flex;align-items:center;gap:6px}.browser-header strong,.browser-header small{display:block}.browser-header strong{font-size:13px}.browser-header small{margin-top:3px;color:var(--muted);font-size:10px}.browser-header button,.load-more button{display:inline-flex;align-items:center;gap:4px;margin-left:5px;border:1px solid var(--border);border-radius:7px;padding:5px 9px;background:var(--surface);color:var(--text);cursor:pointer;font:inherit;font-size:11px}.browser-layout{display:grid;grid-template-columns:190px minmax(0,1fr);flex:1;min-height:0}.browser-folders{overflow:auto;padding:12px 8px;border-right:1px solid var(--border)}.folder-group{margin-bottom:16px}.folder-group>small{display:block;padding:4px 8px;color:var(--muted);font-size:10px}.folder-group button{display:flex;align-items:center;justify-content:space-between;gap:5px;width:100%;padding:9px 8px;border:0;border-radius:7px;background:transparent;color:var(--text);text-align:left;cursor:pointer;font:inherit;font-size:11px}.folder-group button:hover{background:var(--surface)}.folder-group button.selected{background:rgba(0,174,236,.13);color:#0089bf}.folder-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.folder-count{color:var(--muted);font-size:10px}.browser-content{min-width:0;overflow:auto;padding:14px}.browser-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}.browser-toolbar strong{font-size:12px}.browser-search-wrap{width:min(220px,50%)}.video-grid,.repo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,165px),1fr));gap:12px}.video-card,.repo-card{min-width:0;cursor:grab}.video-card strong{display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;margin-top:7px;font-size:11px;line-height:1.45}.video-card small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:5px;color:var(--muted);font-size:10px}.cover{position:relative;aspect-ratio:16/10;overflow:hidden;border-radius:7px;background:var(--surface)}.cover img{width:100%;height:100%;object-fit:cover}.cover-placeholder{position:absolute;inset:0;display:grid;place-items:center;color:#d994b4}.duration{position:absolute;bottom:5px;right:5px;padding:2px 4px;border-radius:3px;background:#000a;color:#fff;font-size:10px}.video-card button,.repo-card button{margin-top:7px;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--text);padding:5px 8px;font:inherit;font-size:10px;cursor:pointer}.repo-card{display:flex;flex-direction:column;min-height:155px;padding:12px;border:1px solid var(--border);border-radius:9px;background:var(--surface)}.repo-title{display:flex;justify-content:space-between;gap:5px}.repo-title strong{min-width:0;overflow-wrap:anywhere;font-size:11px}.repo-title small{flex:none;color:var(--muted);font-size:9px}.repo-card p{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;color:var(--muted);font-size:10px;line-height:1.5}.repo-meta{margin-top:auto;color:var(--muted);font-size:10px}.repo-card button{align-self:flex-start}.hint,.error{color:var(--muted);font-size:11px;line-height:1.5}.error{color:var(--tp-control-warning-fg)}.error button{border:0;background:none;color:var(--brand-accent);cursor:pointer}.load-more{text-align:center;margin:14px}footer{padding:8px 14px;border-top:1px solid var(--border);color:var(--muted);font-size:10px}@media(max-width:760px){.browser-layout{grid-template-columns:130px minmax(0,1fr)}.browser-header small{display:none}}
.video-card .cover{display:block;width:100%;margin:0;padding:0;border:0;border-radius:7px;cursor:pointer}.video-card .cover:focus-visible{outline:2px solid var(--window-focus-color,#0ea5e9);outline-offset:2px}.video-card .cover:disabled{cursor:not-allowed;opacity:.7}.cover-action{position:absolute;top:6px;right:6px;padding:3px 7px;border-radius:6px;background:#15233ddd;color:#fff;font-size:10px;opacity:0;transition:opacity .15s}.cover:hover .cover-action,.cover:focus-visible .cover-action,.cover-action.selected{opacity:1}.cover-action.selected{background:#16835a}.resource-pager{display:flex;align-items:center;justify-content:center;gap:12px;margin:18px 0 4px;color:var(--muted);font-size:11px}.resource-pager button{border:1px solid var(--border);border-radius:7px;padding:6px 10px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer}.resource-pager button:disabled{opacity:.45;cursor:not-allowed}
.repo-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:16px}.repo-grid .repo-card{width:100%;min-height:145px;padding:14px;display:flex;flex-direction:column;align-items:stretch;text-align:left;font:inherit;color:var(--text);border:1px solid var(--border);border-radius:13px;background:var(--panel);box-shadow:0 3px 12px #1f29370a;cursor:pointer;transition:border-color .15s,box-shadow .15s,transform .15s}.repo-grid .repo-card:hover{border-color:#e9c873;box-shadow:0 5px 16px #1f293714;transform:translateY(-1px)}.repo-grid .repo-card:focus-visible{outline:2px solid var(--window-focus-color,#0ea5e9);outline-offset:2px}.repo-grid .repo-card:disabled{opacity:.6;cursor:not-allowed;transform:none}.repo-grid .repo-card.is-selected{border-color:#69bfa5;background:rgba(31,166,125,.035)}.repo-title{align-items:center;gap:8px}.repo-avatar{width:22px;height:22px;flex:none;border-radius:50%;object-fit:cover}.repo-avatar-fallback{display:grid;place-items:center;background:#e8efff;color:#5670b2;font-size:10px;font-weight:700}.repo-title strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.repo-title strong span{font-weight:400;color:var(--muted)}.repo-add{flex:none;color:var(--muted);font-size:16px;line-height:1}.is-selected .repo-add{color:#18966c}.repo-badges{display:flex;gap:5px;align-items:center;min-height:21px;margin-top:10px;overflow:hidden}.repo-group,.repo-visibility{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:5px;padding:3px 6px;font-size:10px}.repo-group{border:1px solid #a7dfd1;background:#e6f7f1;color:#168d6c}.repo-visibility{background:var(--surface);color:var(--muted)}.repo-card p{margin:9px 0;min-height:16px;-webkit-line-clamp:2;font-size:11px;line-height:1.5}.repo-meta{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:auto;padding-top:9px;border-top:1px solid var(--border);font-size:10px}
</style>
