import type { IWorkbookData } from '@univerjs/core';
import { createFileRouter } from '../core/file-router';
import { MAX_CSV_BYTES, workbookFromCsv } from './csv';
import { validateOfficeDocuments } from './schema';
import type { Job } from './xlsx.worker';
import { runFileWorker } from '../core/file-worker';

export type SheetPreview = {
  data: IWorkbookData;
  formulas?: number;
  preservedFormulas?: number;
  downgradedFormulas?: number;
  formulaWarnings?: readonly string[];
};

function convert(job: Job & { action: 'read' }, signal: AbortSignal): Promise<SheetPreview>;
function convert(job: Job & { action: 'write' }, signal: AbortSignal): Promise<ArrayBuffer>;
function convert(job: Job, signal: AbortSignal) {
  return runFileWorker<SheetPreview | ArrayBuffer>(
    () => new Worker(new URL('./xlsx.worker.ts', import.meta.url), { type: 'module' }),
    job, job.action === 'read' ? [job.bytes] : [], signal
  );
}
function name(file: File) { return file.name.replace(/\.[^.]+$/, '').trim().slice(0, 120) || '导入表格'; }
async function text(file: File) {
  const bytes = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('文件不是有效的 UTF-8 文本'); }
}

function createSheetRouter(preserveFormulas: boolean) {
  return createFileRouter<SheetPreview>([
    { extensions: ['.xlsx'], maxBytes: 8 * 1048576, async read(file, signal) {
      return convert({ action: 'read', name: name(file), bytes: await file.arrayBuffer(), preserveFormulas }, signal);
    } },
    { extensions: ['.csv', '.tsv'], maxBytes: MAX_CSV_BYTES, async read(file) {
      return { data: workbookFromCsv(await text(file), 'import-preview', name(file), /\.tsv$/i.test(file.name) ? '\t' : ',') };
    } },
    { extensions: ['.json'], maxBytes: 6 * 1048576, async read(file) {
      const parsed = JSON.parse(await text(file));
      if (parsed?.format !== 'tab-project-sheet' || parsed.version !== 1) throw new Error('仅支持本模块导出的 JSON 快照');
      return { data: validateOfficeDocuments([parsed.document])[0].data };
    } }
  ]);
}

export const sheetFiles = createSheetRouter(false);
const sheetFilesWithFormulas = createSheetRouter(true);

export function previewSheetFile(file: File, signal: AbortSignal, options: { preserveFormulas?: boolean } = {}) {
  return (options.preserveFormulas ? sheetFilesWithFormulas : sheetFiles).preview(file, signal);
}

export const exportValues = (data: IWorkbookData, signal: AbortSignal) => convert({ action: 'write', data }, signal);
