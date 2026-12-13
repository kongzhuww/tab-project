import { readXlsx, writeXlsx } from './xlsx';
import type { IWorkbookData } from '@univerjs/core';
export type Job =
  | { action: 'read'; bytes: ArrayBuffer; name: string; preserveFormulas?: boolean }
  | { action: 'write'; data: IWorkbookData };
self.onmessage = ({ data }: MessageEvent<Job>) => {
  try {
    const result = data.action === 'read'
      ? readXlsx(new Uint8Array(data.bytes), data.name, { preserveFormulas: Boolean(data.preserveFormulas) })
      : writeXlsx(data.data).slice().buffer;
    self.postMessage({ result }, { transfer: result instanceof ArrayBuffer ? [result] : [] });
  } catch (error) { self.postMessage({ error: error instanceof Error ? error.message : '转换失败' }); }
};
