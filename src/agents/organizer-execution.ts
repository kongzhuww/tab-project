import type { ChromeBookmarkNode } from '../services/bookmarks.service';
import { folderDestination, isFolderEdit } from './organizer-folder-actions';
import type { OrganizerPlanStep, OrganizerUndoReceipt, OrganizerWorkspaceSnapshot } from './employee-contract';
import { cleanHttpUrl, cleanOrganizerName, resolveOrganizerParams } from './organizer-plan-helpers';

declare const chrome: any;
export function organizerBookmarks<T>(method: string, ...args: unknown[]): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof chrome === 'undefined' || typeof chrome.bookmarks?.[method] !== 'function') return reject(new Error('浏览器书签接口不可用，未继续操作。'));
    chrome.bookmarks[method](...args, (value: T) => {
      const err = chrome.runtime?.lastError;
      if (err) reject(new Error('书签操作失败。'));
      else resolve(value);
    });
  });
}
function flatten(nodes: ChromeBookmarkNode[]): ChromeBookmarkNode[] {
  return nodes.flatMap(n => [n, ...flatten(n.children || [])]);
}
function checkBookmark(node: ChromeBookmarkNode | undefined, expected: OrganizerPlanStep['expected']) {
  if (!node?.url || !expected || cleanHttpUrl(node.url) !== expected.url || String(node.title || cleanHttpUrl(node.url)).slice(0, 80) !== expected.title || node.parentId !== expected.parentId) throw new Error('书签在提案后已变化，请重新盘点，未提交修改。');
}
export interface OrganizerExecutionContext {
  steps?: readonly OrganizerPlanStep[];
  snapshot?: OrganizerWorkspaceSnapshot;
  /** Must durably journal the operation before issuing any business write. */
  beforeWrite?: (undo?: OrganizerUndoReceipt) => Promise<void>;
}

export async function applyOrganizerPlanStep(step: OrganizerPlanStep, context: OrganizerExecutionContext = {}): Promise<{ note: string; result?: OrganizerPlanStep['result']; undo?: OrganizerUndoReceipt }> {
  if (!['pending', 'error'].includes(step.status)) throw new Error('这一步暂不可执行。');
  const p = resolveOrganizerParams(step, context.steps || [step], true);
  const prepare = async (receipt: OrganizerUndoReceipt) => { await context.beforeWrite?.(receipt); return receipt; };
  const tree = flatten(await organizerBookmarks<ChromeBookmarkNode[]>('getTree'));
  const directory = (id: string | undefined) => {
    const n = tree.find(n => n.id === id && !n.url && n.id !== '0');
    if (!n) throw new Error('目标书签目录不存在，请先审批创建步骤。');
    const old = context.snapshot?.bookmarkFolders.find(f => f.id === id);
    if (old && (old.title !== n.title || old.parentId !== n.parentId)) throw new Error('目标书签目录在提案后已变化，请重新盘点。');
    return n;
  };
  if (isFolderEdit(step.type) || step.type === 'rename_link') {
    const node = tree.find(n => n.id === (step.type === 'rename_link' ? p.bookmarkId : p.sourceFolder));
    if (!node || (step.type === 'rename_link' ? !node.url : node.url || !node.parentId || node.parentId === '0')) throw new Error('找不到要整理的项目。');
    if (step.type === 'rename_folder' || step.type === 'rename_link') {
      const title = cleanOrganizerName(p.newName, 80);
      if (!title) throw new Error('名称不可用。');
      const undo = await prepare({ kind: 'bookmark-rename', bookmarkId: node.id, before: { title: node.title || '' }, after: { title } });
      await organizerBookmarks('update', node.id, { title });
      return { note: `已改名为「${title}」`, undo };
    }
    const target = folderDestination(node.id, step.type === 'merge_folders' ? p.targetFolder : node.parentId, id => tree.find(n => n.id === id && !n.url && n.id !== '0'));
    if (!target) throw new Error('找不到目标书签目录。');
    await context.beforeWrite?.();
    let index = step.type === 'remove_folder' ? tree.find(n => n.id === target.id)?.children?.findIndex(n => n.id === node.id) ?? -1 : -1;
    for (const child of node.children || []) await organizerBookmarks('move', child.id, { parentId: target.id, ...(index >= 0 ? { index: index++ } : {}) });
    await organizerBookmarks('remove', node.id);
    return { note: step.type === 'remove_folder' ? '已移除文件夹' : '已合并文件夹' };
  }
  if (step.type === 'create_bookmark_folder') {
    const title = cleanOrganizerName(p.folderName, 40);
    if (!title) throw new Error('书签目录名称无效。');
    const parent = directory(p.parentBookmarkId || '1');
    if (tree.some(n => n.parentId === parent.id && !n.url && n.title === title)) throw new Error('该位置已有同名书签目录。');
    const undo = await prepare({ kind: 'bookmark-folder', parentId: parent.id, title });
    const created = await organizerBookmarks<ChromeBookmarkNode>('create', { parentId: parent.id, title });
    if (!created?.id) throw new Error('创建书签目录失败。');
    undo.bookmarkId = created.id;
    return { note: `已创建书签目录「${title}」`, result: { bookmarkFolderId: created.id }, undo };
  }
  if (step.type === 'move_bookmark') {
    const node = tree.find(n => n.id === p.bookmarkId);
    checkBookmark(node, step.expected);
    const target = directory(p.targetFolder);
    const undo = await prepare({ kind: 'bookmark-move', bookmarkId: node!.id, parentId: node!.parentId, index: (node as any).index, before: { title: node!.title, url: node!.url }, after: { parentId: target.id } });
    const moved = await organizerBookmarks<ChromeBookmarkNode>('move', node!.id, { parentId: target.id });
    if (moved?.parentId !== target.id) throw new Error('移动书签失败。');
    return { note: `已将书签移入「${target.title}」`, undo };
  }
  throw new Error('不支持的整理动作。');
}

/** Conservative inverse: never overwrite intervening edits; undo creations only if still empty. */
export async function undoOrganizerPlanStep(step: OrganizerPlanStep, beforeWrite?: () => Promise<void>): Promise<void> {
  if (step.status !== 'applied' || !step.undo) throw new Error('该步骤没有可撤销的已确认写入。');
  const r = step.undo;
  const tree = flatten(await organizerBookmarks<ChromeBookmarkNode[]>('getTree'));
  const node = tree.find(n => n.id === r.bookmarkId);
  if (!node) throw new Error('原书签或目录已不存在。');
  if (r.kind === 'bookmark-rename') {
    if (node.title !== r.after?.title) throw new Error('名称已变更。');
    await beforeWrite?.();
    await organizerBookmarks('update', node.id, { title: r.before?.title });
  } else if (r.kind === 'bookmark-folder') {
    if (node.url || node.title !== r.title || node.parentId !== r.parentId || node.children?.length) throw new Error('新建目录已有内容或已变化，不能撤销。');
    await beforeWrite?.();
    await organizerBookmarks('remove', node.id); // Only this confirmed, empty, employee-created folder.
  } else {
    if (node.parentId !== r.after?.parentId || node.url !== r.before?.url || node.title !== r.before?.title || !tree.some(n => n.id === r.parentId && !n.url)) throw new Error('书签或原目录已变化，不能覆盖。');
    await beforeWrite?.();
    await organizerBookmarks('move', node.id, { parentId: r.parentId, ...(typeof r.index === 'number' ? { index: r.index } : {}) });
  }
}
