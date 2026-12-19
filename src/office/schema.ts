export interface IWorkbookData {
  id: string;
  name: string;
  appVersion?: string;
  locale?: string;
  styles: Record<string, any>;
  sheetOrder: string[];
  sheets: Record<string, {
    id: string;
    name: string;
    rowCount: number;
    columnCount: number;
    cellData?: Record<string, Record<string, any>>;
    [key: string]: any;
  }>;
  [key: string]: any;
}

// User-authored data, registered for backup/WebDAV. No filesystem handles or account credentials.
export const OFFICE_DOCUMENTS_KEY = 'officeDocumentsV1';
export const OFFICE_SDK_VERSION = '1.6.3';
export const MAX_OFFICE_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const MAX_OFFICE_LIBRARY_BYTES = 12 * 1024 * 1024;
export const MAX_OFFICE_DOCUMENTS = 50;
export const MAX_OFFICE_ROWS = 50000;
export const MAX_OFFICE_COLS = 256;
export const MAX_OFFICE_CELLS = 200000;
export interface OfficeDocument {
  schemaVersion: 1;
  id: string;
  name: string;
  editToken: string;
  createdAt: number;
  updatedAt: number;
  data: IWorkbookData;
}
const record = (v: unknown): v is Record<string, any> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
function validateJson(value: unknown, depth = 0): void {
  if (depth > 40) throw new Error('表格快照嵌套过深或包含循环引用');
  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number' && Number.isFinite(value)) return;
  if (Array.isArray(value)) { for (const item of value) validateJson(item, depth + 1); return; }
  if (record(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    for (const [key, item] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('表格快照包含不安全的字段');
      validateJson(item, depth + 1);
    }
    return;
  }
  throw new Error('表格包含无法完整保存为 JSON 的数据');
}
export function validateWorkbook(raw: unknown): IWorkbookData {
  if (!record(raw) || typeof raw.id !== 'string' || !raw.id || typeof raw.name !== 'string' ||
    !Array.isArray(raw.sheetOrder) || !raw.sheetOrder.length || raw.sheetOrder.length > 16 ||
    new Set(raw.sheetOrder).size !== raw.sheetOrder.length || !record(raw.sheets) || !record(raw.styles)) throw new Error('表格快照格式无效');
  let cells = 0;
  for (const id of raw.sheetOrder) {
    const sheet = raw.sheets[id];
    if (typeof id !== 'string' || !record(sheet) || sheet.id !== id || typeof sheet.name !== 'string' ||
      !Number.isInteger(sheet.rowCount) || sheet.rowCount < 1 || sheet.rowCount > MAX_OFFICE_ROWS ||
      !Number.isInteger(sheet.columnCount) || sheet.columnCount < 1 || sheet.columnCount > MAX_OFFICE_COLS ||
      (sheet.cellData !== undefined && !record(sheet.cellData))) throw new Error('工作表格式无效或超过实验版行列限制（50000 行 / 256 列）');
    for (const [row, columns] of Object.entries(sheet.cellData || {})) {
      if (!/^\d+$/.test(row) || Number(row) >= sheet.rowCount || !record(columns)) throw new Error('单元格行索引无效');
      for (const [col, cell] of Object.entries(columns)) {
        if (!/^\d+$/.test(col) || Number(col) >= sheet.columnCount || (cell !== null && !record(cell))) throw new Error('单元格列索引或内容无效');
        if (cell !== null && ++cells > MAX_OFFICE_CELLS) throw new Error('实验版最多保存 200000 个非空单元格，未截断数据');
      }
    }
  }
  if (Object.keys(raw.sheets).some(id => !raw.sheetOrder.includes(id))) throw new Error('快照存在未列入顺序的工作表，未丢弃数据');
  validateJson(raw);
  const json = JSON.stringify(raw);
  if (new TextEncoder().encode(json).length > MAX_OFFICE_DOCUMENT_BYTES) throw new Error('单份表格快照超过 4 MB，未截断数据；请先导出 JSON 保存草稿');
  return JSON.parse(json);
}
export function validateOfficeDocuments(raw: unknown): OfficeDocument[] {
  if (!Array.isArray(raw) || raw.length > MAX_OFFICE_DOCUMENTS) throw new Error('表格资料库格式无效或超过 50 份文档限制');
  const ids = new Set<string>();
  const output = raw.map(item => {
    if (!record(item) || item.schemaVersion !== 1 || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(item.id) || ids.has(item.id) ||
      typeof item.name !== 'string' || !item.name.trim() || item.name.length > 120 || typeof item.editToken !== 'string' || !item.editToken ||
      !Number.isSafeInteger(item.createdAt) || item.createdAt < 0 || !Number.isSafeInteger(item.updatedAt) || item.updatedAt < 0) throw new Error('表格记录无效或存在重复 ID');
    const data = validateWorkbook(item.data);
    if (data.id !== item.id || data.name !== item.name) throw new Error('表格记录与内容身份不一致');
    ids.add(item.id);
    return { schemaVersion: 1 as const, id: item.id, name: item.name, editToken: item.editToken, createdAt: item.createdAt, updatedAt: item.updatedAt, data };
  });
  if (new TextEncoder().encode(JSON.stringify(output)).length > MAX_OFFICE_LIBRARY_BYTES) throw new Error('表格资料库超过 12 MB，未生成不完整备份');
  return output;
}
export function blankWorkbook(id: string, name: string): IWorkbookData {
  return { id, name, appVersion: OFFICE_SDK_VERSION, locale: 'zhCN' as IWorkbookData['locale'], styles: {}, sheetOrder: ['sheet-1'], sheets: {
    'sheet-1': { id: 'sheet-1', name: '工作表 1', rowCount: 1000, columnCount: 26, cellData: {} }
  } };
}
