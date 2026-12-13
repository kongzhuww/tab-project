import type { IWorkbookData, ICellData } from '@univerjs/core';
import { blankWorkbook, validateWorkbook, MAX_OFFICE_CELLS } from './schema';

export const MAX_CSV_BYTES = 2 * 1024 * 1024;
/** RFC4180-style quoted fields; imports are TEXT, never executed spreadsheet formulas. */
export function parseCsv(text: string, delimiter: ',' | '\t' = ','): string[][] {
  if (new TextEncoder().encode(text).length > MAX_CSV_BYTES) throw new Error('CSV/TSV 文件请小于 2 MB');
  text = text.replace(/^\uFEFF/, '');
  if (text.includes('\u0000')) throw new Error('文件不是受支持的 UTF-8 CSV/TSV 文本');
  if (!text) return [];
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false, closed = false, cells = 0;
  const addField = () => {
    if (++cells > MAX_OFFICE_CELLS || row.length >= 256) throw new Error('导入最多 200000 个单元格、256 列；未截断文件');
    row.push(field); field = ''; closed = false;
  };
  const addRow = () => { addField(); rows.push(row); row = []; if (rows.length > 10000) throw new Error('CSV 导入最多 10000 行，未截断文件'); };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else field += char;
    } else if (char === '"' && !field && !closed) quoted = true;
    else if (char === delimiter) addField();
    else if (char === '\n' || char === '\r') { if (char === '\r' && text[i + 1] === '\n') i++; addRow(); }
    else {
      if (closed || char === '"') throw new Error('CSV 引号格式无效，请使用标准 UTF-8 CSV；没有导入部分数据');
      field += char;
    }
  }
  if (quoted) throw new Error('CSV 引号未闭合，未导入部分数据');
  if (field || row.length || closed || !/[\r\n]$/.test(text)) addRow();
  return rows;
}
export function workbookFromCsv(text: string, id: string, name: string, delimiter: ',' | '\t' = ','): IWorkbookData {
  const rows = parseCsv(text, delimiter);
  const data = blankWorkbook(id, name);
  const sheet = data.sheets['sheet-1'];
  sheet.rowCount = Math.max(1000, rows.length);
  sheet.columnCount = Math.max(26, ...rows.map(row => row.length));
  sheet.cellData = {};
  rows.forEach((row, r) => {
    const columns: Record<number, { v: string; t: 1 }> = {};
    row.forEach((value, c) => { if (value !== '') columns[c] = { v: value, t: 1 }; });
    if (Object.keys(columns).length) sheet.cellData![r] = columns;
  });
  return validateWorkbook(data);
}
function csvValue(cell: any): string {
  const value = cell?.v ?? (cell?.p?.body?.dataStream ? String(cell.p.body.dataStream).replace(/\r?\n$/, '') : '');
  if (cell?.f && cell.v === undefined) throw new Error('存在尚未计算的公式，未导出可能不完整的 CSV');
  let text = String(value);
  // Prevent Excel/LibreOffice formula injection when a text value is later opened as CSV.
  if (typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
/** Current worksheet only, raw cached values (not formatting, merged cells, formulas or other sheets). */
export function workbookToCsv(data: IWorkbookData, sheetId?: string): string {
  const sheet = data.sheets[sheetId || data.sheetOrder[0]];
  if (!sheet) throw new Error('未找到当前工作表');
  const cells = sheet.cellData || {};
  let maxRow = -1, maxCol = -1;
  for (const [r, columns] of Object.entries(cells)) for (const [c, cell] of Object.entries(columns as Record<string, ICellData | null>)) {
    if (cell && (cell.v !== undefined || cell.f || cell.p)) { maxRow = Math.max(maxRow, Number(r)); maxCol = Math.max(maxCol, Number(c)); }
  }
  if ((maxRow + 1) * (maxCol + 1) > MAX_OFFICE_CELLS) throw new Error('CSV 展开范围超过 200000 个单元格；请缩小范围，或导出 JSON 备份');
  const rows: string[] = [];
  for (let r = 0; r <= maxRow; r++) {
    const row: string[] = [];
    for (let c = 0; c <= maxCol; c++) row.push(csvValue(cells[r]?.[c]));
    rows.push(row.join(','));
  }
  return '\uFEFF' + rows.join('\r\n');
}
