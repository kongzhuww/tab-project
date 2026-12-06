import type { OrganizerPlanStep } from './employee-contract';
import { resolveOrganizerParams } from './workspace-organizer';

export interface PreviewBookmarkItemLike {
  id: string;
  title: string;
  url: string;
  badge?: 'moved' | 'applied';
}

export interface PreviewBookmarkFolderLike {
  id: string;
  title: string;
  parentId?: string;
  items: PreviewBookmarkItemLike[];
}

export interface GridDisplayLink {
  id: string;
  title: string;
  url: string;
  badge?: 'moved' | 'applied';
  pendingTargetFolder?: string;
  pendingRootFolderId?: string;
  stepId?: string;
}

export interface FlowConnectorLine {
  id: string;
  path: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  focused: boolean;
}

export function linkBadgeText(badge?: 'moved' | 'promoted' | 'applied'): string {
  if (badge === 'applied') return '✓';
  if (badge === 'promoted') return '上屏';
  if (badge === 'moved') return '移入';
  return '';
}

export function actionTypeLabel(step: OrganizerPlanStep): string {
  switch (step.type) {
    case 'create_bookmark_folder':
      return '书签目录';
    case 'move_bookmark':
      return '书签归档';
    case 'rename_folder':
    case 'rename_link':
      return '改名';
    case 'remove_folder':
      return '移除文件夹';
    case 'merge_folders':
      return '合并文件夹';
  }
}

export function buildConnectorGeometry(
  id: string,
  fromEl: HTMLElement,
  toEl: HTMLElement,
  wrapRect: DOMRect,
  focused: boolean
): FlowConnectorLine | null {
  const fromRect = fromEl.getBoundingClientRect();
  const toRect = toEl.getBoundingClientRect();
  if (fromRect.width <= 0 || toRect.width <= 0) return null;
  const x1 = fromRect.left - wrapRect.left + fromRect.width * 0.5;
  const y1 = fromRect.top - wrapRect.top + Math.min(fromRect.height * 0.36, 30);
  const x2 = toRect.left - wrapRect.left + toRect.width * 0.5;
  const y2 =
    toRect.top -
    wrapRect.top +
    Math.min(toRect.height * 0.38, toEl.classList.contains('size-large') ? 68 : 30);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 10) return null;

  const mx = (x1 + x2) * 0.5;
  const arc = Math.max(18, Math.min(46, dist * 0.22));
  const cx = mx + (dy > 20 ? -12 : dy < -20 ? 12 : 0);
  const cy = Math.max(6, Math.min(y1, y2) - arc);

  const sdx = cx - x1;
  const sdy = cy - y1;
  const sLen = Math.hypot(sdx, sdy) || 1;
  const startPad = Math.min(18, dist * 0.22);
  const sx = x1 + (sdx / sLen) * startPad;
  const sy = y1 + (sdy / sLen) * startPad;

  const edx = x2 - cx;
  const edy = y2 - cy;
  const eLen = Math.hypot(edx, edy) || 1;
  const isLarge = toEl.classList.contains('size-large');
  const endPad = Math.min(isLarge ? 42 : 25, dist * 0.32);
  const ex = x2 - (edx / eLen) * endPad;
  const ey = y2 - (edy / eLen) * endPad;

  return {
    id,
    path: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    sx: Number(sx.toFixed(1)),
    sy: Number(sy.toFixed(1)),
    ex: Number(ex.toFixed(1)),
    ey: Number(ey.toFixed(1)),
    focused,
  };
}


export function findBookmarkRootChildId(
  all: readonly PreviewBookmarkFolderLike[],
  folderIdOrTitle: string,
  rootId: string
): string {
  let cur = all.find(f => f.id === folderIdOrTitle || f.title === folderIdOrTitle);
  const seen = new Set<string>();
  while (cur && cur.parentId && cur.parentId !== rootId && !seen.has(cur.id)) {
    seen.add(cur.id);
    const parent = all.find(f => f.id === cur!.parentId);
    if (!parent) break;
    cur = parent;
  }
  return cur && cur.parentId === rootId ? cur.id : '';
}

export function findOwningBookmarkRootId(
  all: readonly PreviewBookmarkFolderLike[],
  rootIds: ReadonlySet<string>,
  folderIdOrTitle: string
): string {
  let cur = all.find(f => f.id === folderIdOrTitle || f.title === folderIdOrTitle);
  const seen = new Set<string>();
  while (cur && !rootIds.has(cur.id) && cur.parentId && !seen.has(cur.id)) {
    seen.add(cur.id);
    cur = all.find(f => f.id === cur!.parentId);
  }
  return cur && rootIds.has(cur.id) ? cur.id : '';
}

export function buildBookmarkRootLinks(
  root: PreviewBookmarkFolderLike | undefined,
  actualRoot: PreviewBookmarkFolderLike | undefined,
  all: readonly PreviewBookmarkFolderLike[],
  previewSteps: readonly OrganizerPlanStep[],
  activePending: ReadonlySet<string>
): GridDisplayLink[] {
  if (!root) return [];
  const pendingByBmId = new Map<string, { targetFolderTitle: string; rootFolderId: string; stepId: string }>();

  for (const step of previewSteps) {
    if (step.type !== 'move_bookmark' || !activePending.has(step.id)) continue;
    let p = step.params;
    try { p = resolveOrganizerParams(step, [...previewSteps]); } catch { continue; }
    if (!p.bookmarkId || !p.targetFolder) continue;
    const targetFolder = all.find(f => f.id === p.targetFolder || f.title === p.targetFolder);
    if (!targetFolder) continue;
    const rootChildId = findBookmarkRootChildId(all, targetFolder.id, root.id);
    if (rootChildId) {
      pendingByBmId.set(p.bookmarkId, {
        targetFolderTitle: targetFolder.title,
        rootFolderId: rootChildId,
        stepId: step.id,
      });
    }
  }

  const out: GridDisplayLink[] = [];
  const seen = new Set<string>();

  for (const bm of actualRoot?.items || []) {
    const pending = pendingByBmId.get(bm.id);
    if (pending) {
      out.push({
        id: bm.id,
        title: bm.title,
        url: bm.url,
        badge: 'moved',
        pendingTargetFolder: pending.targetFolderTitle,
        pendingRootFolderId: pending.rootFolderId,
        stepId: pending.stepId,
      });
      seen.add(bm.id);
    } else {
      const inProposal = root.items.find(i => i.id === bm.id);
      if (inProposal) {
        out.push({ id: inProposal.id, title: inProposal.title, url: inProposal.url, badge: inProposal.badge });
        seen.add(bm.id);
      }
    }
  }

  for (const bm of root.items) {
    if (seen.has(bm.id)) continue;
    out.push({ id: bm.id, title: bm.title, url: bm.url, badge: bm.badge });
    seen.add(bm.id);
  }

  return out;
}

export function buildBookmarkFolderTileData(
  all: readonly PreviewBookmarkFolderLike[],
  folder: PreviewBookmarkFolderLike
) {
  const childFolders = all.filter(f => f.parentId === folder.id);
  const previewLinks = [...folder.items];
  for (const child of childFolders) {
    for (const item of child.items) {
      if (previewLinks.length >= 9) break;
      previewLinks.push(item);
    }
  }
  return {
    title: folder.title,
    preview: previewLinks.slice(0, 9),
    count: folder.items.length + childFolders.length,
  };
}

export function buildPendingAnnotations(
  all: readonly PreviewBookmarkFolderLike[],
  previewSteps: readonly OrganizerPlanStep[],
  activePending: ReadonlySet<string>
) {
  const bookmarkFolders = new Map<string, { text: string; kind: 'rename' | 'remove' | 'merge' }>();
  const bookmarkLinks = new Map<string, string>();

  for (const step of previewSteps) {
    if (!activePending.has(step.id)) continue;
    let p = step.params;
    try { p = resolveOrganizerParams(step, [...previewSteps]); } catch { continue; }
    if (step.type === 'rename_folder' && p.sourceFolder) {
      const targetName = p.newName || '';
      if (targetName) bookmarkFolders.set(p.sourceFolder, { text: `→ ${targetName}`, kind: 'rename' });
    } else if (step.type === 'remove_folder' && p.sourceFolder) {
      bookmarkFolders.set(p.sourceFolder, { text: '× 待移除', kind: 'remove' });
    } else if (step.type === 'merge_folders' && p.sourceFolder) {
      const target = all.find(f => f.id === p.targetFolder || f.title === p.targetFolder);
      bookmarkFolders.set(p.sourceFolder, { text: `→ 并入「${target?.title || p.targetBookmarkPath || ''}」`, kind: 'merge' });
    } else if (step.type === 'rename_link' && p.newName && p.bookmarkId) {
      bookmarkLinks.set(p.bookmarkId, `✎ ${p.newName}`);
    } else if (step.type === 'move_bookmark' && p.bookmarkId && p.targetFolder) {
      const tf = all.find(f => f.id === p.targetFolder || f.title === p.targetFolder);
      if (tf) bookmarkLinks.set(p.bookmarkId, `→ ${tf.title}`);
    }
  }
  return { bookmarkFolders, bookmarkLinks };
}

export function computeConnectorLines(params: {
  wrap: HTMLElement | null;
  bookmarkRootLinks: readonly GridDisplayLink[];
  rootId?: string;
  previewSteps: OrganizerPlanStep[];
  activePending: ReadonlySet<string>;
  activeFocusStepId?: string;
  hoveredBookmarkId?: string;
  allFolders: readonly PreviewBookmarkFolderLike[];
}): FlowConnectorLine[] {
  const { wrap, bookmarkRootLinks, rootId, previewSteps, activePending, activeFocusStepId, hoveredBookmarkId, allFolders } = params;
  if (!wrap) return [];
  const wrapRect = wrap.getBoundingClientRect();
  if (wrapRect.width <= 0 || wrapRect.height <= 0) return [];
  const lines: FlowConnectorLine[] = [];

  for (const bm of bookmarkRootLinks) {
    if (!bm.pendingRootFolderId) continue;
    const fromEl = Array.from(wrap.querySelectorAll<HTMLElement>('[data-peek-bm-item]'))
      .find(el => el.dataset.peekBmItem === bm.id);
    const toEl = Array.from(wrap.querySelectorAll<HTMLElement>('[data-peek-bm-id]'))
      .find(el => el.dataset.peekBmId === bm.pendingRootFolderId);
    if (!fromEl || !toEl) continue;
    const focused = Boolean(activeFocusStepId && activeFocusStepId === bm.stepId)
      || hoveredBookmarkId === bm.id;
    const line = buildConnectorGeometry(`bm:${bm.id}->${bm.pendingRootFolderId}`, fromEl, toEl, wrapRect, focused);
    if (line) lines.push(line);
  }

  for (const step of previewSteps) {
    if (step.type !== 'merge_folders' || !activePending.has(step.id) || !rootId) continue;
    let p = step.params;
    try { p = resolveOrganizerParams(step, previewSteps); } catch { continue; }
    if (!p.sourceFolder || !p.targetFolder) continue;
    const targetRootChild = findBookmarkRootChildId(allFolders, p.targetFolder, rootId) || p.targetFolder;
    const fromEl = Array.from(wrap.querySelectorAll<HTMLElement>('[data-peek-bm-id]'))
      .find(el => el.dataset.peekBmId === p.sourceFolder);
    const toEl = Array.from(wrap.querySelectorAll<HTMLElement>('[data-peek-bm-id]'))
      .find(el => el.dataset.peekBmId === targetRootChild);
    if (!fromEl || !toEl || fromEl === toEl) continue;
    const focused = activeFocusStepId === step.id;
    const line = buildConnectorGeometry(`bm-merge:${p.sourceFolder}->${p.targetFolder}`, fromEl, toEl, wrapRect, focused);
    if (line) lines.push(line);
  }
  return lines;
}

export function resolveStageTargetElementInDom(params: {
  stage: HTMLElement | null;
  isLiveGenerating: boolean;
  hoveredStep: OrganizerPlanStep | null;
  hoveredParams: Record<string, string> | null;
  liveTargetKey?: string;
}): HTMLElement | null {
  const { stage, isLiveGenerating, hoveredStep, hoveredParams, liveTargetKey } = params;
  if (!stage) return null;
  if (!isLiveGenerating && hoveredStep) {
    const p = hoveredParams || hoveredStep.params;
    if (hoveredStep.type === 'rename_link' && p.bookmarkId) {
      const bmItemMatch = Array.from(stage.querySelectorAll<HTMLElement>('[data-peek-bm-item]'))
        .find(el => el.dataset.peekBmItem === p.bookmarkId);
      if (bmItemMatch) return bmItemMatch;
    }
    if (hoveredStep.type === 'move_bookmark' && p.bookmarkId) {
      const bmItemMatch = Array.from(stage.querySelectorAll<HTMLElement>('[data-peek-bm-item]'))
        .find(el => el.dataset.peekBmItem === p.bookmarkId);
      if (bmItemMatch) return bmItemMatch;
    }
    const folderRef = hoveredStep.type === 'create_bookmark_folder'
      ? (`new:${hoveredStep.id}`)
      : (p.sourceFolder || p.targetFolder || p.folderName);
    if (folderRef) {
      const bmMatch = Array.from(stage.querySelectorAll<HTMLElement>('[data-peek-bm-id]'))
        .find(el => el.dataset.peekBmId === folderRef || el.dataset.peekBmFolder === folderRef);
      if (bmMatch) return bmMatch;
    }
    if (p.folderName) {
      const bmByTitle = Array.from(stage.querySelectorAll<HTMLElement>('[data-peek-bm-folder]'))
        .find(el => el.dataset.peekBmFolder === p.folderName);
      if (bmByTitle) return bmByTitle;
    }
    if (p.parentBookmarkId) {
      const parentMatch = Array.from(stage.querySelectorAll<HTMLElement>('[data-peek-bm-id]'))
        .find(el => el.dataset.peekBmId === p.parentBookmarkId);
      if (parentMatch) return parentMatch;
    }
    return stage.querySelector<HTMLElement>('[data-peek-target="org-bookmarks"]');
  }
  if (liveTargetKey && liveTargetKey !== 'org-approval') {
    return stage.querySelector<HTMLElement>(`[data-peek-target="${liveTargetKey}"]`);
  }
  return null;
}
