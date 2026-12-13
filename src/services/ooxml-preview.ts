import { Inflate } from 'fflate';
import { SaxesParser } from 'saxes';

export interface PreviewHyperlink {
  readonly text: string;
  readonly href: string;
}

export type DocxBlock =
  | { readonly type: 'heading'; readonly level: number; readonly text: string; readonly links?: readonly PreviewHyperlink[] }
  | { readonly type: 'paragraph'; readonly text: string; readonly links?: readonly PreviewHyperlink[] }
  | { readonly type: 'list-item'; readonly text: string; readonly links?: readonly PreviewHyperlink[] }
  | { readonly type: 'table'; readonly rows: readonly (readonly string[])[] };

export interface PptxSlidePreview {
  readonly index: number;
  readonly title: string;
  readonly blocks: readonly string[];
  readonly tables: readonly (readonly (readonly string[])[])[];
  readonly notes: string;
}

export type DocumentPreviewModel =
  | {
      readonly kind: 'docx';
      readonly title: string;
      readonly blocks: readonly DocxBlock[];
      readonly warnings: readonly string[];
      readonly truncated: boolean;
      readonly stats: { readonly blocks: number; readonly chars: number };
    }
  | {
      readonly kind: 'pptx';
      readonly title: string;
      readonly slides: readonly PptxSlidePreview[];
      readonly warnings: readonly string[];
      readonly truncated: boolean;
      readonly stats: { readonly slides: number; readonly chars: number };
    };

export const MAX_DOC_PACKAGE_BYTES = 12 * 1024 * 1024;
const MAX_DOC_EXPANDED_BYTES = 32 * 1024 * 1024;
const MAX_DOC_ZIP_ENTRIES = 1024;
const MAX_XML_NODES = 800000;
const MAX_PREVIEW_CHARS = 500000;
const MAX_DOCX_BLOCKS = 4000;
const MAX_PPTX_SLIDES = 120;

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});

function failArchive(reason = '文档压缩包损坏、加密、含宏或超出安全限制'): never {
  throw new Error(`OOXML：${reason}`);
}

function openOoxmlArchive(bytes: Uint8Array) {
  if (bytes.length > MAX_DOC_PACKAGE_BYTES || bytes.length < 22) failArchive();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const u16 = (i: number) => view.getUint16(i, true);
  const u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0 || end + 22 + u16(end + 20) !== bytes.length || u32(end + 4) !== 0) failArchive();
  const count = u16(end + 10);
  let pos = u32(end + 16), total = 0;
  if (!count || count > MAX_DOC_ZIP_ENTRIES || count !== u16(end + 8) || pos + u32(end + 12) !== end) failArchive();
  const directory = pos;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parts = new Map<string, Uint8Array>();

  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50) failArchive();
    const method = u16(pos + 10), length = u32(pos + 20), size = u32(pos + 24), local = u32(pos + 42);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + u16(pos + 28)));
    if (
      !name || /(?:^|\/)\.\.?\/|[\\:\0]|^\/|vbaProject|macrosheets/i.test(name) || parts.has(name) ||
      (total += size) > MAX_DOC_EXPANDED_BYTES || (method !== 0 && method !== 8) || (u16(pos + 8) & 1) ||
      local + 30 > directory || u32(local) !== 0x04034b50 || u16(local + 8) !== method || u16(local + 6) !== u16(pos + 8)
    ) failArchive();
    const start = local + 30 + u16(local + 26) + u16(local + 28);
    if (start + length > directory || decoder.decode(bytes.subarray(local + 30, local + 30 + u16(local + 26))) !== name) failArchive();
    const out = new Uint8Array(size);
    let offset = 0, crc = -1;
    function append(chunk: Uint8Array) {
      if (offset + chunk.length > size) failArchive();
      out.set(chunk, offset);
      offset += chunk.length;
      for (const value of chunk) crc = (crc >>> 8) ^ crcTable[(crc ^ value) & 255];
    }
    if (!method) append(bytes.subarray(start, start + length));
    else {
      const stream = new Inflate(append);
      for (let j = 0; j < length; j += 4096) stream.push(bytes.subarray(start + j, start + Math.min(j + 4096, length)), j + 4096 >= length);
    }
    if (offset !== size || (~crc >>> 0) !== u32(pos + 16)) failArchive();
    parts.set(name, out);
    pos += 46 + u16(pos + 28) + u16(pos + 30) + u16(pos + 32);
  }
  if (pos !== end) failArchive();
  return {
    list: () => [...parts.keys()],
    readText(name: string, optional = false): string {
      const data = parts.get(name);
      if (!data && !optional) failArchive(`缺少部件 ${name}`);
      return data ? decoder.decode(data) : '';
    }
  };
}

function parseXml(xml: string, root: string, open: (key: string, attrs: Record<string, string>) => void, close?: (key: string, text: string) => void) {
  const parser = new SaxesParser();
  const stack: string[] = [];
  let text = '', nodes = 0;
  parser.on('doctype', () => failArchive('不允许 DTD'));
  parser.on('opentag', tag => {
    const key = tag.name.split(':').pop()!;
    if ((!stack.length && key !== root) || stack.length > 64 || ++nodes > MAX_XML_NODES) failArchive('XML 结构无效或超过限制');
    stack.push(key);
    text = '';
    open(key, tag.attributes);
  });
  const capture = (value: string) => { text += value; };
  parser.on('text', capture);
  parser.on('cdata', capture);
  parser.on('closetag', () => { close?.(stack.pop()!, text); text = ''; });
  parser.write(xml).close();
}

function safeExternalHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {}
  return null;
}

function normalizeTargetPath(baseDir: string, target: string): string {
  const clean = target.replace(/^\/+/, '');
  const parts = (target.startsWith('/') ? clean : `${baseDir}${clean}`).split('/');
  const resolved: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (!resolved.length) failArchive('关系路径越界');
      resolved.pop();
    } else resolved.push(part);
  }
  return resolved.join('/');
}

/** Pure Worker-safe read-only DOCX preview extractor; never executes HTML, scripts, or macros. */
export function parseDocxPreview(bytes: Uint8Array, title = '未命名文档'): DocumentPreviewModel {
  const archive = openOoxmlArchive(bytes);
  const warnings: string[] = [];
  if (/macroEnabled|vbaProject/i.test(archive.readText('[Content_Types].xml'))) failArchive('不支持含宏文档');
  if (archive.list().some(name => /(?:embeddings|activeX)/i.test(name))) {
    warnings.push('已忽略嵌入对象或 ActiveX 部件，仅提取可读文本结构');
  }

  const hyperlinkById = new Map<string, string>();
  const relXml = archive.readText('word/_rels/document.xml.rels', true);
  if (relXml) {
    parseXml(relXml, 'Relationships', (key, a) => {
      if (key !== 'Relationship') return;
      if (a.Type?.endsWith('/hyperlink') && a.TargetMode === 'External' && a.Id) {
        const safe = safeExternalHttpUrl(a.Target);
        if (safe) hyperlinkById.set(a.Id, safe);
        else warnings.push('已过滤非 HTTP/HTTPS 外部超链接');
      }
    });
  }

  const blocks: DocxBlock[] = [];
  let chars = 0, truncated = false;
  let tableRows: string[][] | null = null, currentRow: string[] | null = null, currentCell: string[] | null = null;
  let inParagraph = false, pText = '', headingLevel = 0, isListItem = false;
  let linkId: string | null = null, linkText = '';
  let pLinks: PreviewHyperlink[] = [];

  const appendText = (chunk: string) => {
    if (chars + chunk.length > MAX_PREVIEW_CHARS) {
      truncated = true;
      return;
    }
    chars += chunk.length;
    pText += chunk;
    if (linkId) linkText += chunk;
  };

  parseXml(archive.readText('word/document.xml'), 'document', (tag, a) => {
    if (truncated) return;
    if (tag === 'tbl' && !tableRows) { tableRows = []; return; }
    if (tag === 'tr' && tableRows && !currentRow) { currentRow = []; return; }
    if (tag === 'tc' && currentRow && !currentCell) { currentCell = []; return; }
    if (tag === 'p' && !inParagraph) {
      inParagraph = true; pText = ''; headingLevel = 0; isListItem = false; pLinks = [];
      return;
    }
    if (!inParagraph) return;
    if (tag === 'pStyle') {
      const m = /^(?:Heading|标题\s*)([1-6])$/i.exec(a['w:val'] || a.val || '');
      if (m) headingLevel = Number(m[1]);
    } else if (tag === 'numPr') {
      isListItem = true;
    } else if (tag === 'hyperlink') {
      const id = a['r:id'] || a.id;
      if (id && hyperlinkById.has(id)) { linkId = id; linkText = ''; }
    } else if (tag === 'br') {
      appendText('\n');
    } else if (tag === 'tab') {
      appendText('\t');
    }
  }, (tag, text) => {
    if (tag === 't' && inParagraph && text) appendText(text);
    if (tag === 'hyperlink' && linkId) {
      const href = hyperlinkById.get(linkId);
      if (href && linkText.trim()) pLinks.push({ text: linkText.trim(), href });
      linkId = null; linkText = '';
    }
    if (tag === 'p' && inParagraph) {
      inParagraph = false;
      const clean = pText.trim();
      if (currentCell) {
        if (clean) currentCell.push(clean);
      } else if (clean) {
        if (blocks.length >= MAX_DOCX_BLOCKS) { truncated = true; return; }
        const links = pLinks.length ? pLinks : undefined;
        if (headingLevel > 0) blocks.push({ type: 'heading', level: headingLevel, text: clean, ...(links ? { links } : {}) });
        else if (isListItem) blocks.push({ type: 'list-item', text: clean, ...(links ? { links } : {}) });
        else blocks.push({ type: 'paragraph', text: clean, ...(links ? { links } : {}) });
      }
      return;
    }
    if (tag === 'tc' && currentRow && currentCell) {
      currentRow.push(currentCell.join('\n'));
      currentCell = null;
    } else if (tag === 'tr' && tableRows && currentRow) {
      tableRows.push(currentRow);
      currentRow = null;
    } else if (tag === 'tbl' && tableRows) {
      if (blocks.length < MAX_DOCX_BLOCKS && tableRows.length) blocks.push({ type: 'table', rows: tableRows });
      else if (blocks.length >= MAX_DOCX_BLOCKS) truncated = true;
      tableRows = null;
    }
  });

  return { kind: 'docx', title, blocks, warnings, truncated, stats: { blocks: blocks.length, chars } };
}

/** Pure Worker-safe read-only PPTX preview extractor following presentation slide order. */
export function parsePptxPreview(bytes: Uint8Array, title = '未命名演示文稿'): DocumentPreviewModel {
  const archive = openOoxmlArchive(bytes);
  const warnings: string[] = [];
  if (/macroEnabled|vbaProject/i.test(archive.readText('[Content_Types].xml'))) failArchive('不支持含宏演示文稿');
  if (archive.list().some(name => /(?:embeddings|activeX)/i.test(name))) {
    warnings.push('已忽略嵌入对象或 ActiveX 部件，仅提取幻灯片文本与备注');
  }

  const slideTargetById = new Map<string, string>();
  parseXml(archive.readText('ppt/_rels/presentation.xml.rels'), 'Relationships', (key, a) => {
    if (key !== 'Relationship' || !a.Type?.endsWith('/slide') || !a.Id || !a.Target || a.TargetMode === 'External') return;
    const path = normalizeTargetPath('ppt/', a.Target);
    if (!/^ppt\/slides\/[^/]+\.xml$/.test(path) || slideTargetById.has(a.Id)) failArchive('幻灯片关系无效');
    slideTargetById.set(a.Id, path);
  });

  const slidePaths: string[] = [];
  let truncated = false;
  parseXml(archive.readText('ppt/presentation.xml'), 'presentation', (key, a) => {
    if (key !== 'sldId') return;
    const rid = a['r:id'];
    const path = rid ? slideTargetById.get(rid) : undefined;
    if (!path) failArchive('幻灯片索引缺失目标部件');
    if (slidePaths.length >= MAX_PPTX_SLIDES) { truncated = true; return; }
    slidePaths.push(path);
  });

  const slides: PptxSlidePreview[] = [];
  let chars = 0;

  slidePaths.forEach((slidePath, idx) => {
    if (chars >= MAX_PREVIEW_CHARS) { truncated = true; return; }
    const blocks: string[] = [];
    const tables: string[][][] = [];
    let slideTitle = '';
    let isTitleShape = false, inParagraph = false, pText = '';
    let tableRows: string[][] | null = null, currentRow: string[] | null = null, currentCell: string[] | null = null;

    parseXml(archive.readText(slidePath), 'sld', (tag, a) => {
      if (tag === 'ph' && (a.type === 'title' || a.type === 'ctrTitle')) isTitleShape = true;
      if (tag === 'tbl' && !tableRows) { tableRows = []; return; }
      if (tag === 'tr' && tableRows && !currentRow) { currentRow = []; return; }
      if (tag === 'tc' && currentRow && !currentCell) { currentCell = []; return; }
      if (tag === 'p' && !inParagraph) { inParagraph = true; pText = ''; }
      if (tag === 'br' && inParagraph) pText += '\n';
    }, (tag, text) => {
      if (tag === 't' && inParagraph && text) pText += text;
      if (tag === 'p' && inParagraph) {
        inParagraph = false;
        const clean = pText.trim();
        if (clean) {
          const remaining = MAX_PREVIEW_CHARS - chars;
          const slice = clean.length > remaining ? (truncated = true, clean.slice(0, Math.max(0, remaining))) : clean;
          chars += slice.length;
          if (currentCell) currentCell.push(slice);
          else if (isTitleShape && !slideTitle) slideTitle = slice;
          else if (slice) blocks.push(slice);
        }
        return;
      }
      if (tag === 'sp') isTitleShape = false;
      if (tag === 'tc' && currentRow && currentCell) { currentRow.push(currentCell.join('\n')); currentCell = null; }
      else if (tag === 'tr' && tableRows && currentRow) { tableRows.push(currentRow); currentRow = null; }
      else if (tag === 'tbl' && tableRows) { if (tableRows.length) tables.push(tableRows); tableRows = null; }
    });

    let notes = '';
    const slideFile = slidePath.split('/').pop()!;
    const slideRelXml = archive.readText(`ppt/slides/_rels/${slideFile}.rels`, true);
    let notesPath = '';
    if (slideRelXml) {
      parseXml(slideRelXml, 'Relationships', (key, a) => {
        if (key === 'Relationship' && a.Type?.endsWith('/notesSlide') && a.Target && a.TargetMode !== 'External') {
          const candidate = normalizeTargetPath('ppt/slides/', a.Target);
          if (/^ppt\/notesSlides\/[^/]+\.xml$/.test(candidate)) notesPath = candidate;
        }
      });
    }
    if (notesPath && chars < MAX_PREVIEW_CHARS) {
      const noteParts: string[] = [];
      let inNotePara = false, noteLine = '';
      parseXml(archive.readText(notesPath, true) || '<notes/>', 'notes', tag => {
        if (tag === 'p') { inNotePara = true; noteLine = ''; }
      }, (tag, text) => {
        if (tag === 't' && inNotePara && text) noteLine += text;
        if (tag === 'p' && inNotePara) {
          inNotePara = false;
          if (noteLine.trim()) noteParts.push(noteLine.trim());
        }
      });
      notes = noteParts.join('\n');
      chars += notes.length;
    }

    slides.push({
      index: idx + 1,
      title: slideTitle || `幻灯片 ${idx + 1}`,
      blocks,
      tables,
      notes,
    });
  });

  return { kind: 'pptx', title, slides, warnings, truncated, stats: { slides: slides.length, chars } };
}

/** Format a read-only preview model as plain Markdown without active HTML or scripts. */
export function toPreviewMarkdown(model: DocumentPreviewModel): string {
  const lines: string[] = [`# ${model.title}`];
  if (model.kind === 'docx') {
    for (const block of model.blocks) {
      if (block.type === 'heading') lines.push(`${'#'.repeat(Math.min(6, Math.max(1, block.level)))} ${block.text}`);
      else if (block.type === 'list-item') lines.push(`- ${block.text}`);
      else if (block.type === 'paragraph') lines.push(block.text);
      else if (block.type === 'table') {
        block.rows.forEach((row, idx) => {
          lines.push(`| ${row.map(c => c.replaceAll('|', '\\|').replaceAll('\n', ' ')).join(' | ')} |`);
          if (idx === 0) lines.push(`| ${row.map(() => '---').join(' | ')} |`);
        });
      }
    }
  } else {
    for (const slide of model.slides) {
      lines.push(`## ${slide.index}. ${slide.title}`);
      for (const block of slide.blocks) lines.push(`- ${block}`);
      if (slide.notes) lines.push(`> 备注：${slide.notes}`);
    }
  }
  return lines.join('\n\n');
}
