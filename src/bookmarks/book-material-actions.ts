import type { ChromeBookmarkNode as Node } from '../services/bookmarks.service';
import type { BoardLinkItem } from '../launcher/board-types';
import { apiCall } from './board-data';
import { identifyMaterials, MATERIAL_FOLDER, materialTitle, parseMaterial, type ChangeMaterial } from './book-materials';

declare const chrome: any;
const changed = () => new Error('书签或资料已变化，请刷新核对后再操作。');
const uncertain = () => new Error('资料保存结果未确认，请刷新核对，不要重复提交。');
const get = async (id: string) => (await apiCall<Node[]>(cb => chrome.bookmarks.get(id, cb)))[0];
const children = (id: string) => apiCall<Node[]>(cb => chrome.bookmarks.getChildren(id, cb));
const remove = (id: string) => apiCall<void>(cb => chrome.bookmarks.remove(id, cb));
async function create(data: Omit<Node, 'id'>) {
  const result = await apiCall<Node>(cb => chrome.bookmarks.create(data, cb));
  if (!result?.id || result.parentId !== data.parentId || result.url !== data.url || result.title !== data.title) throw uncertain();
  return result;
}
async function move(id: string, parentId: string, index: number) {
  const result = await apiCall<Node>(cb => chrome.bookmarks.move(id, { parentId, index }, cb));
  if (result?.id !== id || result.parentId !== parentId) throw uncertain();
}
async function readGroup(item: BoardLinkItem, folderId: string) {
  const folder = await get(folderId);
  if (!folder || folder.parentId !== item.parentId || folder.url || folder.index === undefined) throw changed();
  const group = identifyMaterials(folder, await children(folderId));
  if (!group || group.primary.id !== item.id || group.primary.url !== item.url) throw changed();
  return { ...group, index: folder.index };
}

// 只删除指定子书签和已空的容器，绝不递归删除。跨页写入锁内复核原生树。
export const changeBookMaterial: ChangeMaterial = async (item, kind, target) => {
  const parsed = target && parseMaterial(target.url);
  if (target && (target.kind !== kind || parsed?.kind !== kind || parsed.url !== target.url || parsed.name !== target.name)) throw changed();
  const api = chrome.bookmarks;
  if (!api || !navigator.locks) throw new Error('当前环境无法安全写入书签资料。');
  await navigator.locks.request(`tab-project:book-material:${item.id}`, async () => {
    const main = await get(item.id);
    const previous = item.materials;
    if (!main || main.parentId !== (previous?.folderId || item.parentId) || main.url !== item.url || main.index === undefined) throw changed();
    const primaryTarget = parseMaterial(item.url);
    if (primaryTarget && main.title === materialTitle(primaryTarget)) throw new Error('主书签名称与资料标记重复，请先重命名。');
    if (!previous) {
      if (!target) throw changed();
      const folder = await create({ parentId: item.parentId, index: main.index, title: item.title.slice(0, 80) + MATERIAL_FOLDER });
      try {
        const fresh = await get(item.id);
        if (fresh?.parentId !== item.parentId || fresh.url !== item.url || (await children(folder.id)).length) throw changed();
        await move(item.id, folder.id, 0);
        await create({ parentId: folder.id, title: materialTitle(target), url: target.url });
      } catch (error) {
        if (error instanceof Error && error.message.includes('未确认')) throw error;
        // 仅撤销本次创建且内容仍可确定的容器；外部新增的内容原样保留。
        try {
          const pending = await children(folder.id);
          if (pending.length === 1 && pending[0].id === item.id && pending[0].url === item.url) {
            const group = await readGroup(item, folder.id);
            await move(item.id, item.parentId, group.index);
          }
          if (!(await children(folder.id)).length) await remove(folder.id);
        } catch { throw uncertain(); }
        throw error;
      }
      return;
    }
    const { materials } = await readGroup(item, previous.folderId);
    const old = materials[kind];
    if (old?.id !== previous[kind]?.id || old?.url !== previous[kind]?.url) throw changed();
    if (target) {
      if (old?.url === target.url) return;
      const patch = { title: materialTitle(target), url: target.url };
      if (!old) await create({ parentId: materials.folderId, ...patch });
      else {
        const updated = await apiCall<Node>(cb => api.update(old.id, patch, cb));
        if (updated?.id !== old.id || updated.parentId !== materials.folderId || updated.url !== patch.url || updated.title !== patch.title) throw uncertain();
      }
      return;
    }
    if (!old) throw changed();
    await remove(old.id);
    const after = await readGroup(item, materials.folderId);
    if (after.materials.github || after.materials.bili) return;
    await move(item.id, item.parentId, after.index);
    if (!(await children(materials.folderId)).length) await remove(materials.folderId);
  });
};
