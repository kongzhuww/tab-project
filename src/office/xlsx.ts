import { SaxesParser } from 'saxes';
import { strToU8, zipSync } from 'fflate';
import type { ICellData, IWorkbookData } from '@univerjs/core';
import { blankWorkbook, validateWorkbook, MAX_OFFICE_CELLS, MAX_OFFICE_COLS, MAX_OFFICE_ROWS, MAX_OFFICE_DOCUMENT_BYTES } from './schema';
import { openPackage, MAX_PACKAGE } from './xlsx-package';
import { evaluateFormulaSecurity, expandSharedFormula, parseA1Range, type SharedFormulaMaster } from './xlsx-formula-policy';

const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
function fail(reason = '内容无效或暂不支持'): never { throw new Error(`XLSX：${reason}，未转换`); }
function parse(xml: string, root: string, open: (key: string, attrs: Record<string, string>) => void, close?: (key: string, text: string) => void) {
  const parser = new SaxesParser();
  const stack: string[] = [];
  let text = '', nodes = 0;
  parser.on('doctype', () => fail('不允许 DTD'));
  parser.on('opentag', tag => {
    const key = tag.name.split(':').pop()!;
    if ((!stack.length && key !== root) || stack.length > 64 || ++nodes > 800000) fail();
    stack.push(key); text = '';
    open(key, tag.attributes);
  });
  const capture = (value: string) => { text += value; };
  parser.on('text', capture); parser.on('cdata', capture);
  parser.on('closetag', () => { close?.(stack.pop()!, text); text = ''; });
  parser.write(xml).close();
}
function sheetName(name: string, used: Set<string>) {
  if (!name?.trim() || name.length > 31 || /[\\/*?:\[\]]|^'|'$/.test(name) || used.has(name.toUpperCase())) fail('工作表名称不兼容或重复');
  used.add(name.toUpperCase());
  return name;
}
export interface ReadXlsxOptions {
  readonly preserveFormulas?: boolean;
}

export interface ReadXlsxResult {
  readonly data: IWorkbookData;
  readonly formulas: number;
  readonly preservedFormulas: number;
  readonly downgradedFormulas: number;
  readonly formulaWarnings: readonly string[];
}

export function readXlsx(bytes: Uint8Array, name: string, options: ReadXlsxOptions = {}): ReadXlsxResult {
  const preserveFormulas = Boolean(options.preserveFormulas);
  const part = openPackage(bytes);
  const data = blankWorkbook('import-preview', name);
  data.sheets = {}; data.sheetOrder = [];
  if (/macroEnabled|vbaProject/i.test(part('[Content_Types].xml'))) fail('不支持宏');
  const paths = new Map<string, string>(), names = new Set<string>();
  parse(part('xl/_rels/workbook.xml.rels'), 'Relationships', (key, a) => {
    if (key !== 'Relationship' || !a.Type?.endsWith('/worksheet')) return;
    const path = a.Target?.startsWith('/') ? a.Target.slice(1) : `xl/${a.Target}`;
    if (!/^xl\/worksheets\/[^/]+\.xml$/.test(path) || paths.has(a.Id) || a.TargetMode === 'External') fail();
    paths.set(a.Id, path);
  });
  const strings: string[] = [];
  let rich = '', phonetic = false;
  const shared = part('xl/sharedStrings.xml', true);
  if (shared) parse(shared, 'sst', key => {
    if (key === 'si') rich = '';
    if (key === 'rPh') phonetic = true;
  }, (key, text) => {
    if (key === 'rPh') phonetic = false;
    if (key === 't' && !phonetic) rich += text;
    if (key === 'si') strings.push(rich);
  });
  let cells = 0, chars = 0, formulas = 0, preservedFormulas = 0, downgradedFormulas = 0;
  const formulaWarnings = new Set<string>();
  parse(part('xl/workbook.xml'), 'workbook', (key, a) => {
    if (key !== 'sheet') return;
    const path = paths.get(a['r:id']);
    if (!path || data.sheetOrder.length >= 16) fail('工作表类型不支持或超过 16 张');
    const id = `sheet-${data.sheetOrder.length + 1}`;
    data.sheetOrder.push(id);
    const grid: Record<number, Record<number, ICellData>> = {};
    const sheet = { id, name: sheetName(a.name, names), rowCount: 1000, columnCount: 26, cellData: grid };
    data.sheets[id] = sheet;
    const sharedMasters = new Map<string, SharedFormulaMaster>();
    let address = '', type = '', value = '', formula = false, inside = false;
    let inFormula = false, fType = '', fSi = '', fRef = '', formulaRaw = '';
    parse(part(path), 'worksheet', (tag, attr) => {
      if (tag === 'c') {
        if (inside || ++cells > MAX_OFFICE_CELLS) fail();
        inside = true; address = attr.r; type = attr.t || 'n'; value = ''; formula = false;
        inFormula = false; fType = ''; fSi = ''; fRef = ''; formulaRaw = '';
      }
      if (inside && tag === 'f') {
        formula = true;
        inFormula = true;
        fType = attr.t || 'normal';
        fSi = attr.si || '';
        fRef = attr.ref || '';
        formulaRaw = '';
      }
      if (tag === 'rPh') phonetic = true;
    }, (tag, text) => {
      if (tag === 'rPh') phonetic = false;
      if (!inside) return;
      if (tag === 'f' && inFormula) { inFormula = false; formulaRaw = text; }
      if (tag === 'v' || (type === 'inlineStr' && tag === 't' && !phonetic)) value += text;
      if (tag !== 'c') return;
      inside = false;
      if (formula) {
        formulas++;
        if (!preserveFormulas && !value) fail('公式缺少缓存结果，请先用原软件重新计算并保存');
      }
      if (!value && type !== 'inlineStr' && type !== 'str' && !(formula && preserveFormulas)) return;
      const match = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(address);
      if (!match) fail('单元格地址无效');
      const row = Number(match[2]) - 1, col = [...match[1]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
      if (row >= MAX_OFFICE_ROWS || col >= MAX_OFFICE_COLS || grid[row]?.[col]) fail('单元格越界或重复');

      let safeFormula: string | undefined;
      if (formula && preserveFormulas) {
        let resolvedFormula = formulaRaw.trim();
        if (fType === 'shared') {
          if (resolvedFormula) {
            if (!fSi) fail('共享公式缺少索引');
            const range = fRef ? parseA1Range(fRef) : undefined;
            sharedMasters.set(fSi, { si: fSi, baseRow: row, baseCol: col, formula: resolvedFormula, range });
          } else {
            const master = fSi ? sharedMasters.get(fSi) : undefined;
            if (!master) fail('共享公式缺少主公式定义');
            resolvedFormula = expandSharedFormula(master, row, col, { maxRows: MAX_OFFICE_ROWS, maxCols: MAX_OFFICE_COLS });
          }
        }
        const decision = evaluateFormulaSecurity(resolvedFormula, { hasCachedValue: Boolean(value) });
        if (decision.mode === 'reject') fail(decision.reason || '公式缺少缓存值或包含受限外部引用');
        if (decision.mode === 'preserve' && decision.formula) {
          safeFormula = decision.formula;
          preservedFormulas++;
        } else {
          downgradedFormulas++;
          if (decision.reason) formulaWarnings.add(decision.reason);
        }
      }

      if (!value && type !== 'inlineStr' && type !== 'str') {
        if (!safeFormula) return;
        (grid[row] ||= {})[col] = { f: safeFormula };
        sheet.rowCount = Math.max(sheet.rowCount, row + 1); sheet.columnCount = Math.max(sheet.columnCount, col + 1);
        return;
      }

      let cell: ICellData;
      if (type === 'n' && value.trim() && Number.isFinite(Number(value))) cell = { t: 2, v: Number(value) };
      else if (type === 'b' && /^[01]$/.test(value)) cell = { t: 3, v: Number(value) };
      else {
        if (type === 's' && /^\d+$/.test(value)) value = strings[Number(value)];
        else if (!['str', 'inlineStr', 'd', 'e'].includes(type)) fail('单元格类型或数值无效');
        if (typeof value !== 'string' || (chars += value.length) > MAX_OFFICE_DOCUMENT_BYTES) fail();
        if (/_x[0-9a-f]{4}_/i.test(value)) fail('暂不支持 Excel 特殊转义');
        cell = { t: 1, v: value };
      }
      if (safeFormula) cell.f = safeFormula;
      (grid[row] ||= {})[col] = cell;
      sheet.rowCount = Math.max(sheet.rowCount, row + 1); sheet.columnCount = Math.max(sheet.columnCount, col + 1);
    });
  });
  return { data: validateWorkbook(data), formulas, preservedFormulas, downgradedFormulas, formulaWarnings: [...formulaWarnings] };
}

function escape(text: string) {
  if (text.length > 32767 || /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]|_x[0-9a-f]{4}_/i.test(text)) fail('文本超过 Excel 限制或含特殊转义');
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\r', '&#13;');
}
function column(n: number): string { return (n >= 26 ? column(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26); }
export function writeXlsx(snapshot: IWorkbookData) {
  const data = validateWorkbook(snapshot), names = new Set<string>();
  const files: Record<string, Uint8Array> = {};
  let sheets = '', links = '', types = '', size = 0;
  function add(path: string, xml: string) {
    const bytes = strToU8(xml);
    if ((size += bytes.length) > 24 * 1024 * 1024) fail('展开后超过 24 MB');
    files[path] = bytes;
  }
  data.sheetOrder.forEach((id, i) => {
    const sheet = data.sheets[id]!, n = i + 1, path = `worksheets/sheet${n}.xml`;
    sheets += `<sheet name="${escape(sheetName(sheet.name!, names))}" sheetId="${n}" r:id="rId${n}"/>`;
    links += `<Relationship Id="rId${n}" Type="${rel}/worksheet" Target="${path}"/>`;
    types += `<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
    let rows = '';
    for (const [r, cols] of Object.entries(sheet.cellData || {})) {
      const row = Number(r) + 1;
      let cells = '';
      for (const [c, cell] of Object.entries(cols as Record<string, ICellData | null>)) {
        if (!cell) continue;
        const v = cell.v, ref = column(Number(c)) + row;
        if (cell.p) fail('富文本请先转为纯文本');
        if (v == null) { if (cell.f || cell.si) fail('公式尚未计算'); continue; }
        if (cell.t === 3) cells += `<c r="${ref}" t="b"><v>${Number(v) ? 1 : 0}</v></c>`;
        else if (typeof v === 'number') cells += `<c r="${ref}"><v>${v}</v></c>`;
        else if (typeof v === 'string') cells += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escape(v)}</t></is></c>`;
        else fail('值类型不兼容');
      }
      if (cells) rows += `<row r="${row}">${cells}</row>`;
    }
    add(`xl/${path}`, `<worksheet xmlns="${main}"><sheetData>${rows}</sheetData></worksheet>`);
  });
  add('[Content_Types].xml', `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${types}</Types>`);
  add('_rels/.rels', `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  add('xl/workbook.xml', `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${sheets}</sheets></workbook>`);
  add('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${pkg}">${links}</Relationships>`);
  const bytes = zipSync(files, { level: 4 });
  if (bytes.length > MAX_PACKAGE) fail('压缩后超过 8 MB');
  return bytes;
}
