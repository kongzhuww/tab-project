import { computed, ref } from 'vue';
import { addEntry, entryKey, type ContextEntry } from './context-set';
import {
  changed, LOCAL_SETS, mergeEntries, portable, readBasket, readLibrary, SAVE_LIMIT, SESSION_SET,
  type Basket, type SavedSet,
} from './context-library';

const basket=ref(readBasket());
const files=ref<ContextEntry[]>([]);
const labels=new Map<string,string>();
export const savedSets=ref<SavedSet[]>([]);
export const basketIssue=ref('');
export const bookmarkRevocations=ref(0);
export const contextEntries=computed(()=>[
  ...basket.value.entries.map(item=>'id' in item ? {...item,title:labels.get(entryKey(item)) || ''} : item),
  ...files.value,
]);
let epoch=0;
export const collectionEpoch=()=>epoch;
const host=(globalThis as any).chrome;
const storage=host?.extension?.inIncognitoContext ? undefined : host?.storage;
const shared=!!storage?.session && !!storage?.local;
export const sessionShared=shared;

let hydrated=!shared;
function apply(next:Basket) {
  if (hydrated && basket.value.generation!==next.generation) epoch++;
  for (const key of labels.keys()) if (!next.entries.some(row=>entryKey(row)===key)) labels.delete(key);
  basket.value=next;
}

async function locked<T>(action:(current:Basket,library:SavedSet[])=>Promise<T>):Promise<T> {
  if (!shared) {
    if (host?.runtime?.id && !host.extension?.inIncognitoContext) throw Error('浏览器会话存储不可用。');
    return action(readBasket(basket.value),savedSets.value.slice());
  }
  return navigator.locks.request('tab-project:context-basket',async()=>{
    const [session,local]=await Promise.all([storage.session.get(SESSION_SET),storage.local.get(LOCAL_SETS)]);
    const current=readBasket(session[SESSION_SET]);
    const library=readLibrary(local[LOCAL_SETS]);
    if (current.revision!==basket.value.revision) apply(current);
    savedSets.value=library;
    basketIssue.value='';
    return action(current,library.slice());
  });
}

async function commit(current:Basket,entries:ContextEntry[],reset=false) {
  const revision=crypto.randomUUID();
  const next={revision,generation:reset ? revision : current.generation,entries:entries.map(item=>portable(item))};
  if (shared) await storage.session.set({[SESSION_SET]:next});
  apply(next);
}

async function access(rows:ContextEntry[]) {
  if (rows.some(row=>row.kind==='bookmarks' || row.kind==='rss' || row.kind==='articles' || row.kind==='notes')) {
    const {checkContextAccess}=await import('./context-sources');
    await checkContextAccess(rows);
  }
}

function report() { basketIssue.value='无法同步资料集，请刷新后重试。'; }
async function refresh() {
  try { await locked(async()=>{}); } catch { report(); }
}
const ready=shared ? refresh().then(()=>{ hydrated=true; }) : Promise.resolve();
if (shared) storage.onChanged.addListener((changes:Record<string,unknown>,area:string)=>{
  if ((area==='session' && changes[SESSION_SET]) || (area==='local' && changes[LOCAL_SETS])) void refresh();
});

export async function addContext(item:ContextEntry,started=epoch,available=()=>true) {
  await ready;
  const generation=basket.value.generation;
  return locked(async current=>{
    if (item.kind!=='file') await access([item]);
    if (started!==epoch || generation!==current.generation || !available()) throw Error('工作区或权限已变化，未加入资料集。');
    const error=addEntry([...current.entries,...files.value],item);
    if (error) throw Error(error);
    if (item.kind==='file') { files.value.push(item); return; }
    await commit(current,[...current.entries,item]);
    if ('id' in item) {
      labels.set(entryKey(item),item.title);
      basket.value={...basket.value};
    }
  });
}

export function dropFiles(cwd:string) {
  files.value=files.value.filter(row=>row.kind==='file' && row.cwd===cwd);
}

export async function removeContext(item?:ContextEntry) {
  const revision=basket.value.revision;
  await locked(async current=>{
    if (current.revision!==revision) throw Error(changed);
    if (item?.kind==='file') {
      files.value=files.value.filter(row=>entryKey(row)!==entryKey(item));
      return;
    }
    await commit(current,item ? current.entries.filter(row=>entryKey(row)!==entryKey(item)) : [],!item);
    if (!item) files.value=[];
  });
}

export async function purgeContext(test:(row:ContextEntry)=>boolean) {
  epoch++;
  try {
    await locked(async current=>{
      const remaining=current.entries.filter(row=>!test(row));
      if (remaining.length!==current.entries.length) await commit(current,remaining,true);
    });
  } catch { report(); }
}

let observing=false;
export function observeBookmarkPermission() {
  const removed=(globalThis as any).chrome?.permissions?.onRemoved;
  if (observing || !removed?.addListener) return;
  removed.addListener((event:{permissions?:string[]})=>{
    if (!event.permissions?.includes('bookmarks')) return;
    bookmarkRevocations.value++;
    void purgeContext(row=>row.kind==='bookmarks');
  });
  observing=true;
}
observeBookmarkPermission();

export async function manageSaved(operation:'save'|'merge'|'delete',value:string,active:()=>boolean) {
  if (!shared) throw Error('当前环境不支持本机保存。');
  const revision=basket.value.revision;
  await locked(async(current,library)=>{
    if (operation==='save') {
      const name=value.trim();
      if (!name || name.length>48 || !current.entries.length) throw Error('请输入名称并添加可保存的资料。');
      if (library.length>=SAVE_LIMIT) throw Error('已保存 20 组，请先删除一组。');
      if (library.some(row=>row.name.toLowerCase()===name.toLowerCase())) throw Error('名称已使用，请换一个名称。');
      await access(current.entries);
      library.unshift({id:crypto.randomUUID(),name,entries:current.entries.map(item=>portable(item,true))});
    } else {
      const index=library.findIndex(row=>row.id===value);
      if (index<0) throw Error(changed);
      if (operation==='merge') {
        const incoming=library[index].entries;
        await access([...current.entries,...incoming]);
        if (!active() || current.revision!==revision) throw Error(changed);
        return commit(current,mergeEntries(current.entries,incoming,files.value.length));
      }
      library.splice(index,1);
    }
    if (!active() || (operation==='save' && current.revision!==revision)) throw Error(changed);
    await storage.local.set({[LOCAL_SETS]:library});
    savedSets.value=library;
  });
}

export async function verifyBasket() {
  const revision=basket.value.revision;
  await locked(async current=>{
    if (current.revision!==revision) throw Error(changed);
    await access(current.entries);
  });
}
