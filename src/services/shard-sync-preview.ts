import { canonicalJson, SYNC_ALL_FIELD_LABELS } from './sync-schema';
import { extractShardSettings, type SyncShardId } from './webdav-shards';

export interface SyncDiffStats {
  added: number;
  removed: number;
}

export interface SyncDiffLine {
  kind: 'context' | 'add' | 'remove' | 'omitted';
  text: string;
}

export interface ShardDiffRow {
  id: string;
  title: string;
  state: 'local-only' | 'remote-only' | 'different';
  local: string[];
  remote: string[];
  diffStats?: SyncDiffStats;
  diffLines?: SyncDiffLine[];
}

export interface ShardSyncPreview {
  rows: ShardDiffRow[];
  localOnly: number;
  remoteOnly: number;
  different: number;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v && typeof v === 'object' && !Array.isArray(v));
const arrayOf = <T = unknown>(v: unknown): T[] => (Array.isArray(v) ? v as T[] : []);
const text = (v: unknown, fallback = ''): string => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
const equal = (a: unknown, b: unknown): boolean =>
  a === b || (a !== undefined && b !== undefined && canonicalJson(a) === canonicalJson(b));
const formatTime = (ms: unknown): string => {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '未知';
  try {
    return new Date(ms).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return String(ms);
  }
};

function splitLines(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw) return [];
  return raw.replace(/\r\n?/g, '\n').split('\n');
}

export function computeLineDiff(
  localRaw: string,
  remoteRaw: string,
  contextLines = 2
): { stats: SyncDiffStats; lines: SyncDiffLine[] } {
  const a = splitLines(remoteRaw);
  const b = splitLines(localRaw);

  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);
  const ops: SyncDiffLine[] = [];

  for (let i = 0; i < prefix; i++) ops.push({ kind: 'context', text: a[i] });

  if (midA.length * midB.length <= 80_000) {
    const m = midA.length;
    const n = midB.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midA[i] === midB[j]) {
        ops.push({ kind: 'context', text: midA[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ kind: 'remove', text: midA[i++] });
      } else {
        ops.push({ kind: 'add', text: midB[j++] });
      }
    }
    while (i < m) ops.push({ kind: 'remove', text: midA[i++] });
    while (j < n) ops.push({ kind: 'add', text: midB[j++] });
  } else {
    for (const line of midA) ops.push({ kind: 'remove', text: line });
    for (const line of midB) ops.push({ kind: 'add', text: line });
  }

  for (let i = a.length - suffix; i < a.length; i++) ops.push({ kind: 'context', text: a[i] });

  let added = 0;
  let removed = 0;
  const keep = new Uint8Array(ops.length);
  for (let idx = 0; idx < ops.length; idx++) {
    if (ops[idx].kind === 'add' || ops[idx].kind === 'remove') {
      if (ops[idx].kind === 'add') added++;
      else removed++;
      const start = Math.max(0, idx - contextLines);
      const end = Math.min(ops.length - 1, idx + contextLines);
      for (let k = start; k <= end; k++) keep[k] = 1;
    }
  }

  if (added === 0 && removed === 0) {
    return { stats: { added: 0, removed: 0 }, lines: [] };
  }

  const lines: SyncDiffLine[] = [];
  let omittedCount = 0;
  for (let idx = 0; idx < ops.length; idx++) {
    if (keep[idx]) {
      if (omittedCount > 0) {
        lines.push({ kind: 'omitted', text: `… 省略 ${omittedCount} 行未变更内容 …` });
        omittedCount = 0;
      }
      lines.push(ops[idx]);
    } else {
      omittedCount++;
    }
  }
  if (omittedCount > 0) {
    lines.push({ kind: 'omitted', text: `… 省略 ${omittedCount} 行未变更内容 …` });
  }

  return { stats: { added, removed }, lines };
}

function buildSingleSideDiff(raw: unknown, side: 'local' | 'remote'): { stats?: SyncDiffStats; lines?: SyncDiffLine[] } {
  if (typeof raw !== 'string' || !raw) return {};
  const split = splitLines(raw);
  if (!split.length) return {};
  const kind = side === 'local' ? 'add' : 'remove';
  return {
    stats: side === 'local' ? { added: split.length, removed: 0 } : { added: 0, removed: split.length },
    lines: split.map((line) => ({ kind, text: line })),
  };
}

function itemKey(item: unknown, index: number, preferredKeys: readonly string[] = ['id', 'trashId', 'url']): string {
  if (isRecord(item)) {
    for (const k of preferredKeys) {
      const val = item[k];
      if (typeof val === 'string' && val.trim()) return val.trim();
    }
    if (isRecord(item.manifest) && typeof item.manifest.id === 'string' && item.manifest.id.trim()) {
      return item.manifest.id.trim();
    }
  }
  return `idx:${index}:${canonicalJson(item)}`;
}

function indexByKey(items: readonly unknown[], preferredKeys?: readonly string[]): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>();
  items.forEach((raw, idx) => {
    if (!isRecord(raw)) return;
    map.set(itemKey(raw, idx, preferredKeys), raw);
  });
  return map;
}

function buildCategoryNames(rawCategories: unknown): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of arrayOf(rawCategories)) {
    if (!isRecord(item)) continue;
    const id = text(item.id);
    const name = text(item.name);
    if (id && name) map.set(id, name);
  }
  return map;
}

function formatBackpackEntryMeta(
  item: Record<string, unknown> | undefined,
  categories: Map<string, string>,
  includeUrl = false
): string[] {
  if (!item) return [];
  const lines: string[] = [];
  const title = text(item.title, '未命名');
  lines.push(`标题：${title}`);
  const catId = text(item.category);
  if (catId) lines.push(`分类：${categories.get(catId) || catId}`);
  const tags = arrayOf<string>(item.tags).filter((t) => typeof t === 'string' && t.trim());
  if (tags.length) lines.push(`标签：${tags.join('、')}`);
  if (item.pinned) lines.push('已置顶');
  if (includeUrl && text(item.url)) lines.push(`来源：${text(item.url)}`);
  const desc = text(item.description);
  if (desc) lines.push(`描述：${desc}`);
  const contentLines = splitLines(item.content).length;
  lines.push(`正文：${contentLines} 行（${typeof item.content === 'string' ? item.content.length : 0} 字）`);
  return lines;
}

function diffTextCollection(
  rows: ShardDiffRow[],
  prefix: string,
  label: string,
  localItems: unknown,
  remoteItems: unknown,
  localCategories: Map<string, string>,
  remoteCategories: Map<string, string>,
  includeUrl = false
): boolean {
  const before = rows.length;
  const lMap = indexByKey(arrayOf(localItems), ['id']);
  const rMap = indexByKey(arrayOf(remoteItems), ['id']);
  for (const id of new Set([...lMap.keys(), ...rMap.keys()])) {
    const l = lMap.get(id);
    const r = rMap.get(id);
    if (equal(l, r)) continue;
    const titleText = text(l?.title) || text(r?.title) || id;
    if (!r && l) {
      const single = buildSingleSideDiff(l.content, 'local');
      rows.push({
        id: JSON.stringify([prefix, id]),
        title: `${label} · ${titleText}`,
        state: 'local-only',
        local: formatBackpackEntryMeta(l, localCategories, includeUrl),
        remote: [],
        diffStats: single.stats,
        diffLines: single.lines,
      });
    } else if (!l && r) {
      const single = buildSingleSideDiff(r.content, 'remote');
      rows.push({
        id: JSON.stringify([prefix, id]),
        title: `${label} · ${titleText}`,
        state: 'remote-only',
        local: [],
        remote: formatBackpackEntryMeta(r, remoteCategories, includeUrl),
        diffStats: single.stats,
        diffLines: single.lines,
      });
    } else if (l && r) {
      const contentDiff = computeLineDiff(
        typeof l.content === 'string' ? l.content : '',
        typeof r.content === 'string' ? r.content : ''
      );
      const localMeta = formatBackpackEntryMeta(l, localCategories, includeUrl);
      const remoteMeta = formatBackpackEntryMeta(r, remoteCategories, includeUrl);
      if (contentDiff.stats.added === 0 && contentDiff.stats.removed === 0 && equal(localMeta, remoteMeta)) {
        localMeta.push(`更新时间：${formatTime(l.updatedAt)}`);
        remoteMeta.push(`更新时间：${formatTime(r.updatedAt)}`);
      }
      rows.push({
        id: JSON.stringify([prefix, id]),
        title: `${label} · ${titleText}`,
        state: 'different',
        local: localMeta,
        remote: remoteMeta,
        diffStats: contentDiff.stats,
        diffLines: contentDiff.lines,
      });
    }
  }
  if (rows.length === before && !equal(localItems, remoteItems)) {
    const lTitles = arrayOf(localItems).map((item, idx) => `${idx + 1}. ${isRecord(item) ? text(item.title, itemKey(item, idx)) : String(item)}`);
    const rTitles = arrayOf(remoteItems).map((item, idx) => `${idx + 1}. ${isRecord(item) ? text(item.title, itemKey(item, idx)) : String(item)}`);
    const diff = localItems !== undefined && remoteItems !== undefined
      ? computeLineDiff(lTitles.join('\n'), rTitles.join('\n'), 1)
      : undefined;
    rows.push({
      id: JSON.stringify([`${prefix}-order`]),
      title: `${label} · ${localItems === undefined || remoteItems === undefined ? '列表状态' : '排列顺序'}`,
      state: remoteItems === undefined ? 'local-only' : localItems === undefined ? 'remote-only' : 'different',
      local: localItems === undefined ? [] : lTitles.length ? lTitles : ['空列表'],
      remote: remoteItems === undefined ? [] : rTitles.length ? rTitles : ['空列表'],
      ...(diff && (diff.stats.added || diff.stats.removed) ? { diffStats: diff.stats, diffLines: diff.lines } : {}),
    });
  }
  return rows.length > before;
}

function diffSimpleCategories(rows: ShardDiffRow[], prefix: string, label: string, localRaw: unknown, remoteRaw: unknown): boolean {
  const before = rows.length;
  const lMap = indexByKey(arrayOf(localRaw), ['id', 'name']);
  const rMap = indexByKey(arrayOf(remoteRaw), ['id', 'name']);
  const format = (cat: Record<string, unknown> | undefined) => {
    if (!cat) return [];
    const out = [text(cat.name, '未命名')];
    if (text(cat.parentId)) out.push(`上级：${text(cat.parentId)}`);
    return out;
  };
  for (const id of new Set([...lMap.keys(), ...rMap.keys()])) {
    const l = lMap.get(id);
    const r = rMap.get(id);
    if (equal(l, r)) continue;
    rows.push({
      id: JSON.stringify([prefix, id]),
      title: `${label} · ${text(l?.name) || text(r?.name) || id}`,
      state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
      local: format(l),
      remote: format(r),
    });
  }
  if (rows.length === before && !equal(localRaw, remoteRaw)) {
    const lNames = arrayOf(localRaw).map((c, idx) => `${idx + 1}. ${isRecord(c) ? text(c.name, '未命名') : String(c)}`);
    const rNames = arrayOf(remoteRaw).map((c, idx) => `${idx + 1}. ${isRecord(c) ? text(c.name, '未命名') : String(c)}`);
    rows.push({
      id: JSON.stringify([`${prefix}-order`]),
      title: `${label} · ${localRaw === undefined || remoteRaw === undefined ? '列表状态' : '排列顺序'}`,
      state: remoteRaw === undefined ? 'local-only' : localRaw === undefined ? 'remote-only' : 'different',
      local: localRaw === undefined ? [] : lNames.length ? lNames : ['空列表'],
      remote: remoteRaw === undefined ? [] : rNames.length ? rNames : ['空列表'],
    });
  }
  return rows.length > before;
}

function diffBookmarkBooks(rows: ShardDiffRow[], localRaw: unknown, remoteRaw: unknown): boolean {
  if (equal(localRaw, remoteRaw)) return false;
  const before = rows.length;
  const lData = isRecord(localRaw) ? localRaw : {};
  const rData = isRecord(remoteRaw) ? remoteRaw : {};
  const lBooks = isRecord(lData.books) ? lData.books : {};
  const rBooks = isRecord(rData.books) ? rData.books : {};

  const formatBook = (book: unknown) => {
    if (!isRecord(book)) return [];
    const items = arrayOf(book.items).filter(isRecord);
    const out = [
      `书名：${text(book.title, '未命名')}`,
      ...(text(book.path) ? [`目录：${text(book.path)}`] : []),
      `收录条目：${items.length} 条`,
    ];
    for (const item of items.slice(0, 12)) {
      out.push(`• ${text(item.title, text(item.url, '未命名'))}`);
    }
    if (items.length > 12) out.push(`… 其余 ${items.length - 12} 条`);
    return out;
  };

  for (const id of new Set([...Object.keys(lBooks), ...Object.keys(rBooks)])) {
    const l = lBooks[id];
    const r = rBooks[id];
    if (equal(l, r)) continue;
    const title = (isRecord(l) && text(l.title)) || (isRecord(r) && text(r.title)) || id;
    const lItems = isRecord(l) ? arrayOf(l.items).filter(isRecord).map((x) => text(x.title, text(x.url, ''))) : [];
    const rItems = isRecord(r) ? arrayOf(r.items).filter(isRecord).map((x) => text(x.title, text(x.url, ''))) : [];
    const diff = computeLineDiff(lItems.join('\n'), rItems.join('\n'), 1);
    rows.push({
      id: JSON.stringify(['book', id]),
      title: `书籍 · ${title}`,
      state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
      local: formatBook(l),
      remote: formatBook(r),
      ...(diff.stats.added || diff.stats.removed ? { diffStats: diff.stats, diffLines: diff.lines } : {}),
    });
  }

  const lNotes = isRecord(lData.notes) ? lData.notes : {};
  const rNotes = isRecord(rData.notes) ? rData.notes : {};
  for (const key of new Set([...Object.keys(lNotes), ...Object.keys(rNotes)])) {
    const lVal = lNotes[key];
    const rVal = rNotes[key];
    if (equal(lVal, rVal)) continue;
    const lStr = typeof lVal === 'string' ? lVal : '';
    const rStr = typeof rVal === 'string' ? rVal : '';
    // Skip per-item empty placeholder notes created for unannotated book links when missing on the other side.
    if (key.startsWith('id:') && ((lStr === '' && rVal === undefined) || (rStr === '' && lVal === undefined))) continue;
    const diff = lVal !== undefined && rVal !== undefined
      ? computeLineDiff(lStr, rStr)
      : buildSingleSideDiff(lVal !== undefined ? lStr : rStr, lVal !== undefined ? 'local' : 'remote');
    const noteLabel = key.replace(/^(?:site|legacy-site|unbound|id):/, '');
    rows.push({
      id: JSON.stringify(['book-note', key]),
      title: `网页/书籍备注 · ${noteLabel}`,
      state: rVal === undefined ? 'local-only' : lVal === undefined ? 'remote-only' : 'different',
      local: lVal !== undefined ? (lStr ? [`${splitLines(lStr).length} 行`] : ['（已清空）']) : [],
      remote: rVal !== undefined ? (rStr ? [`${splitLines(rStr).length} 行`] : ['（已清空）']) : [],
      diffStats: 'stats' in diff ? diff.stats : undefined,
      diffLines: 'lines' in diff ? diff.lines : undefined,
    });
  }

  const lImages = isRecord(lData.images) ? lData.images : {};
  const rImages = isRecord(rData.images) ? rData.images : {};
  for (const key of new Set([...Object.keys(lImages), ...Object.keys(rImages)])) {
    if (equal(lImages[key], rImages[key])) continue;
    const label = key.replace(/^(?:site|legacy-site|unbound|id):/, '');
    const fmt = (val: unknown) => (val === undefined ? [] : val ? ['已保存配图'] : ['（已清空）']);
    rows.push({
      id: JSON.stringify(['book-image', key]),
      title: `书籍/网站配图 · ${label}`,
      state: rImages[key] === undefined ? 'local-only' : lImages[key] === undefined ? 'remote-only' : 'different',
      local: fmt(lImages[key]),
      remote: fmt(rImages[key]),
    });
  }

  const lSlots = isRecord(lData.slots) ? lData.slots : {};
  const rSlots = isRecord(rData.slots) ? rData.slots : {};
  for (const key of new Set([...Object.keys(lSlots), ...Object.keys(rSlots)])) {
    if (equal(lSlots[key], rSlots[key])) continue;
    const label = key.replace(/^(?:site|legacy-site|unbound|id):/, '');
    const fmt = (val: unknown) => (val === undefined ? [] : [`格子 #${String(val)}`]);
    rows.push({
      id: JSON.stringify(['book-slot', key]),
      title: `书籍格子布局 · ${label}`,
      state: rSlots[key] === undefined ? 'local-only' : lSlots[key] === undefined ? 'remote-only' : 'different',
      local: fmt(lSlots[key]),
      remote: fmt(rSlots[key]),
    });
  }

  if (!equal(lData.bookPaths, rData.bookPaths)) {
    const lPaths = arrayOf<string>(lData.bookPaths).map((p, i) => `${i + 1}. ${p}`);
    const rPaths = arrayOf<string>(rData.bookPaths).map((p, i) => `${i + 1}. ${p}`);
    rows.push({
      id: JSON.stringify(['book-paths']),
      title: '书架关联目录',
      state: rData.bookPaths === undefined ? 'local-only' : lData.bookPaths === undefined ? 'remote-only' : 'different',
      local: lData.bookPaths === undefined ? [] : lPaths.length ? lPaths : ['空列表'],
      remote: rData.bookPaths === undefined ? [] : rPaths.length ? rPaths : ['空列表'],
    });
  } else if (rows.length === before) {
    const lIds = arrayOf<string>(lData.bookIds);
    const rIds = arrayOf<string>(rData.bookIds);
    rows.push({
      id: JSON.stringify(['book-order']),
      title: '书籍排列顺序与状态',
      state: remoteRaw === undefined ? 'local-only' : localRaw === undefined ? 'remote-only' : 'different',
      local: localRaw === undefined ? [] : lIds.length ? lIds.map((id, i) => `${i + 1}. ${isRecord(lBooks[id]) ? text(lBooks[id].title, id) : id}`) : ['空书架'],
      remote: remoteRaw === undefined ? [] : rIds.length ? rIds.map((id, i) => `${i + 1}. ${isRecord(rBooks[id]) ? text(rBooks[id].title, id) : id}`) : ['空书架'],
    });
  }

  return rows.length > before;
}

function summarizeWorkbook(doc: unknown): { sheetCount: number; nonEmptyCells: number; lines: string[]; textDump: string } {
  if (!isRecord(doc) || !isRecord(doc.data)) return { sheetCount: 0, nonEmptyCells: 0, lines: [], textDump: '' };
  const data = doc.data;
  const order = arrayOf<string>(data.sheetOrder);
  const sheets = isRecord(data.sheets) ? data.sheets : {};
  let totalCells = 0;
  const lines: string[] = [];
  const dumpLines: string[] = [];
  for (const sheetId of order) {
    const sheet = isRecord(sheets[sheetId]) ? sheets[sheetId] : null;
    if (!sheet) continue;
    const sheetName = text(sheet.name, sheetId);
    const cellData = isRecord(sheet.cellData) ? sheet.cellData : {};
    let sheetCells = 0;
    const rowKeys = Object.keys(cellData).sort((a, b) => Number(a) - Number(b));
    for (const rk of rowKeys) {
      const row = isRecord(cellData[rk]) ? cellData[rk] : {};
      const colKeys = Object.keys(row).sort((a, b) => Number(a) - Number(b));
      const rowParts: string[] = [];
      for (const ck of colKeys) {
        const cell = isRecord(row[ck]) ? row[ck] : null;
        if (!cell) continue;
        const val = cell.f ? `=${cell.f}` : cell.v !== undefined && cell.v !== null && cell.v !== '' ? String(cell.v) : '';
        if (val) {
          sheetCells++;
          rowParts.push(`C${Number(ck) + 1}:${val}`);
        }
      }
      if (rowParts.length) dumpLines.push(`[${sheetName}] R${Number(rk) + 1}: ${rowParts.join(' | ')}`);
    }
    totalCells += sheetCells;
    lines.push(`${sheetName}（${sheetCells} 个非空单元格）`);
  }
  return {
    sheetCount: order.length,
    nonEmptyCells: totalCells,
    lines: [`工作表：${order.length} 个`, ...lines],
    textDump: dumpLines.join('\n'),
  };
}

function diffOfficeShard(rows: ShardDiffRow[], a: Record<string, unknown>, b: Record<string, unknown>) {
  const lMap = indexByKey(arrayOf(a.officeDocumentsV1), ['id']);
  const rMap = indexByKey(arrayOf(b.officeDocumentsV1), ['id']);
  for (const id of new Set([...lMap.keys(), ...rMap.keys()])) {
    const l = lMap.get(id);
    const r = rMap.get(id);
    if (equal(l, r)) continue;
    const title = text(l?.name) || text(r?.name) || id;
    const lSum = summarizeWorkbook(l);
    const rSum = summarizeWorkbook(r);
    const diff = l && r
      ? computeLineDiff(lSum.textDump, rSum.textDump)
      : buildSingleSideDiff(l ? lSum.textDump : rSum.textDump, l ? 'local' : 'remote');
    rows.push({
      id: JSON.stringify(['office', id]),
      title: `表格 · ${title}`,
      state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
      local: l ? lSum.lines : [],
      remote: r ? rSum.lines : [],
      diffStats: 'stats' in diff ? diff.stats : undefined,
      diffLines: 'lines' in diff ? diff.lines : undefined,
    });
  }
}

function diffLibraryShard(rows: ShardDiffRow[], a: Record<string, unknown>, b: Record<string, unknown>) {
  const lSnap = isRecord(a.imageLibraryV1) ? a.imageLibraryV1 : {};
  const rSnap = isRecord(b.imageLibraryV1) ? b.imageLibraryV1 : {};
  const lGroups = new Set(arrayOf(lSnap.groups).filter(isRecord).map((g) => text(g.name)).filter(Boolean));
  const rGroups = new Set(arrayOf(rSnap.groups).filter(isRecord).map((g) => text(g.name)).filter(Boolean));
  for (const name of new Set([...lGroups, ...rGroups])) {
    const inL = lGroups.has(name);
    const inR = rGroups.has(name);
    if (inL && inR) continue;
    rows.push({
      id: JSON.stringify(['library-group', name]),
      title: `图库文件夹 · ${name}`,
      state: !inR ? 'local-only' : 'remote-only',
      local: inL ? [name] : [],
      remote: inR ? [name] : [],
    });
  }
  const lImgs = indexByKey(arrayOf(lSnap.images), ['id']);
  const rImgs = indexByKey(arrayOf(rSnap.images), ['id']);
  const fmtImg = (img: Record<string, unknown> | undefined) => {
    if (!img) return [];
    const size = typeof img.size === 'number' ? `${(img.size / 1024).toFixed(1)} KB` : '未知大小';
    return [`目录：${text(img.group, '根目录')}`, `大小：${size}`, `类型：${text(img.mimeType, 'image')}`];
  };
  for (const id of new Set([...lImgs.keys(), ...rImgs.keys()])) {
    const l = lImgs.get(id);
    const r = rImgs.get(id);
    if (equal(l, r)) continue;
    rows.push({
      id: JSON.stringify(['library-image', id]),
      title: `图片 · ${text(l?.name) || text(r?.name) || id}`,
      state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
      local: fmtImg(l),
      remote: fmtImg(r),
    });
  }
}

function diffGenericEntries(rows: ShardDiffRow[], a: Record<string, unknown>, b: Record<string, unknown>) {
  const formatValue = (key: string, value: unknown): string[] => {
    if (value === undefined) return [];
    if (typeof value === 'boolean') return [value ? '开启' : '关闭'];
    if (typeof value === 'string') return [value || '未设置'];
    if (typeof value === 'number') return [String(value)];
    if (Array.isArray(value)) {
      if (!value.length) return ['空列表'];
      return value.slice(0, 12).map((item, idx) => {
        if (typeof item === 'string') return `${idx + 1}. ${item}`;
        if (isRecord(item)) {
          const name = text(item.name) || text(item.title) || text(item.url) || text(item.id) || itemKey(item, idx);
          return `${idx + 1}. ${name}`;
        }
        return `${idx + 1}. ${String(item)}`;
      }).concat(value.length > 12 ? [`… 共 ${value.length} 项`] : []);
    }
    if (isRecord(value)) {
      if (key === 'byokProviderPrefsV1') {
        const safe: string[] = [];
        if (text(value.label)) safe.push(`名称：${text(value.label)}`);
        if (text(value.presetId)) safe.push(`预设：${text(value.presetId)}`);
        if (text(value.baseUrl)) safe.push(`接口：${text(value.baseUrl)}`);
        if (text(value.model)) safe.push(`默认模型：${text(value.model)}`);
        const models = arrayOf<string>(value.models).filter((m) => typeof m === 'string');
        if (models.length) safe.push(`可用模型：${models.length} 个`);
        return safe.length ? safe : ['已配置'];
      }
      const entries = Object.entries(value);
      if (!entries.length) return ['空配置'];
      return entries.slice(0, 12).map(([k, v]) => {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return `${k}：${String(v)}`;
        if (Array.isArray(v)) return `${k}：${v.length} 项`;
        return `${k}：已设置`;
      }).concat(entries.length > 12 ? [`… 共 ${entries.length} 项`] : []);
    }
    return ['已设置'];
  };

  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (equal(a[key], b[key])) continue;
    const label = SYNC_ALL_FIELD_LABELS[key] || key;
    if (key === 'digitalEmployeesV1' || key === 'unifiedTrashV1') {
      const lMap = indexByKey(arrayOf(a[key]), ['id', 'trashId']);
      const rMap = indexByKey(arrayOf(b[key]), ['id', 'trashId']);
      for (const id of new Set([...lMap.keys(), ...rMap.keys()])) {
        const l = lMap.get(id);
        const r = rMap.get(id);
        if (equal(l, r)) continue;
        const itemTitle = text(l?.name) || text(l?.title) || text(r?.name) || text(r?.title) || id;
        const lPrompt = isRecord(l) && typeof l.systemPrompt === 'string' ? l.systemPrompt : '';
        const rPrompt = isRecord(r) && typeof r.systemPrompt === 'string' ? r.systemPrompt : '';
        const diff = key === 'digitalEmployeesV1' && (lPrompt || rPrompt)
          ? (l && r ? computeLineDiff(lPrompt, rPrompt) : buildSingleSideDiff(l ? lPrompt : rPrompt, l ? 'local' : 'remote'))
          : undefined;
        rows.push({
          id: JSON.stringify([key, id]),
          title: `${label} · ${itemTitle}`,
          state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
          local: l ? formatValue(key, l) : [],
          remote: r ? formatValue(key, r) : [],
          ...(diff && 'stats' in diff && diff.stats ? { diffStats: diff.stats, diffLines: diff.lines } : {}),
        });
      }
      continue;
    }

    if (key === 'lw-rss-channels-v1' || key === 'tab_project_installed_web_plugins_v1') {
      const lMap = indexByKey(arrayOf(a[key]), ['url', 'id']);
      const rMap = indexByKey(arrayOf(b[key]), ['url', 'id']);
      for (const id of new Set([...lMap.keys(), ...rMap.keys()])) {
        const l = lMap.get(id);
        const r = rMap.get(id);
        if (equal(l, r)) continue;
        const itemName = text(l?.name) || text(l?.title) || (isRecord(l?.manifest) && text(l.manifest.name))
          || text(r?.name) || text(r?.title) || (isRecord(r?.manifest) && text(r.manifest.name)) || id;
        rows.push({
          id: JSON.stringify([key, id]),
          title: `${label} · ${itemName}`,
          state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
          local: l ? formatValue(key, isRecord(l.manifest) ? { name: l.manifest.name, enabled: l.enabled !== false } : l) : [],
          remote: r ? formatValue(key, isRecord(r.manifest) ? { name: r.manifest.name, enabled: r.enabled !== false } : r) : [],
        });
      }
      continue;
    }

    rows.push({
      id: JSON.stringify([key, null]),
      title: label,
      state: b[key] === undefined ? 'local-only' : a[key] === undefined ? 'remote-only' : 'different',
      local: formatValue(key, a[key]),
      remote: formatValue(key, b[key]),
    });
  }
}

export function buildShardSyncPreview(
  shardId: SyncShardId,
  local: Record<string, unknown> | null | undefined,
  remote: Record<string, unknown> | null | undefined
): ShardSyncPreview {
  const a = extractShardSettings(local || {}, shardId);
  const b = extractShardSettings(remote || {}, shardId);
  const rows: ShardDiffRow[] = [];
  const handled = new Set<string>();

  if (shardId === 'backpack') {
    const lPromptCats = buildCategoryNames(a.logicweaver_prompt_backpack_categories_v1);
    const rPromptCats = buildCategoryNames(b.logicweaver_prompt_backpack_categories_v1);
    const lArticleCats = buildCategoryNames(a.logicweaver_saved_article_categories_v1);
    const rArticleCats = buildCategoryNames(b.logicweaver_saved_article_categories_v1);
    if (diffTextCollection(rows, 'prompt', '提示词', a.logicweaver_prompt_backpack_v1, b.logicweaver_prompt_backpack_v1, lPromptCats, rPromptCats, false)) {
      handled.add('logicweaver_prompt_backpack_v1');
    }
    if (diffSimpleCategories(rows, 'prompt-cat', '提示词分类', a.logicweaver_prompt_backpack_categories_v1, b.logicweaver_prompt_backpack_categories_v1)) {
      handled.add('logicweaver_prompt_backpack_categories_v1');
    }
    if (diffTextCollection(rows, 'article', '文章', a.logicweaver_saved_articles_v1, b.logicweaver_saved_articles_v1, lArticleCats, rArticleCats, true)) {
      handled.add('logicweaver_saved_articles_v1');
    }
    if (diffSimpleCategories(rows, 'article-cat', '文章分类', a.logicweaver_saved_article_categories_v1, b.logicweaver_saved_article_categories_v1)) {
      handled.add('logicweaver_saved_article_categories_v1');
    }
    if (diffBookmarkBooks(rows, a.bookmarkBooksV1, b.bookmarkBooksV1)) {
      handled.add('bookmarkBooksV1');
    }
  } else if (shardId === 'office') {
    const before = rows.length;
    diffOfficeShard(rows, a, b);
    if (rows.length > before) handled.add('officeDocumentsV1');
  } else if (shardId === 'library') {
    const before = rows.length;
    diffLibraryShard(rows, a, b);
    if (rows.length > before) handled.add('imageLibraryV1');
  } else {
    const before = rows.length;
    diffGenericEntries(rows, a, b);
    if (rows.length > before) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (rows.some((r) => r.id.startsWith(JSON.stringify([k])) || r.id.includes(`"${k}"`))) handled.add(k);
      }
    }
  }

  // Guarantee that any remaining shard difference (such as reordering or empty-state mismatch) still produces a visible row.
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (equal(a[key], b[key]) || handled.has(key)) continue;
    const label = SYNC_ALL_FIELD_LABELS[key] || key;
    const lText = a[key] === undefined ? '' : JSON.stringify(a[key], null, 2);
    const rText = b[key] === undefined ? '' : JSON.stringify(b[key], null, 2);
    const safeDiff = key !== 'imageLibraryV1' && key !== 'bookmarkBooksV1' && key !== 'byokProviderPrefsV1'
      ? (a[key] !== undefined && b[key] !== undefined
          ? computeLineDiff(lText, rText, 1)
          : buildSingleSideDiff(a[key] !== undefined ? lText : rText, a[key] !== undefined ? 'local' : 'remote'))
      : {};
    rows.push({
      id: JSON.stringify(['fallback', key]),
      title: `${label}（顺序或状态差异）`,
      state: b[key] === undefined ? 'local-only' : a[key] === undefined ? 'remote-only' : 'different',
      local: a[key] === undefined ? [] : Array.isArray(a[key]) ? [`共 ${a[key].length} 项`] : ['已设置'],
      remote: b[key] === undefined ? [] : Array.isArray(b[key]) ? [`共 ${b[key].length} 项`] : ['已设置'],
      ...('stats' in safeDiff && safeDiff.stats ? { diffStats: safeDiff.stats, diffLines: safeDiff.lines } : {}),
    });
  }

  return {
    rows,
    localOnly: rows.filter((r) => r.state === 'local-only').length,
    remoteOnly: rows.filter((r) => r.state === 'remote-only').length,
    different: rows.filter((r) => r.state === 'different').length,
  };
}
