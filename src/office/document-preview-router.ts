import { createFileRouter } from '../core/file-router';
import { runFileWorker } from '../core/file-worker';
import { MAX_DOC_PACKAGE_BYTES } from '../services/ooxml-preview';
import type { DocPreviewJob, DocPreviewResult } from './ooxml-preview.worker';

function docTitle(file: File): string {
  return file.name.replace(/\.[^.]+$/, '').trim().slice(0, 120) || '未命名文档';
}

function previewInWorker(job: DocPreviewJob, signal: AbortSignal): Promise<DocPreviewResult> {
  return runFileWorker<DocPreviewResult>(
    () => new Worker(new URL('./ooxml-preview.worker.ts', import.meta.url), { type: 'module' }),
    job,
    [job.bytes],
    signal
  );
}

/** Read-only ephemeral preview router for DOCX and PPTX; never writes to storage or opens an editor. */
export const documentPreviewFiles = createFileRouter<DocPreviewResult>([
  {
    extensions: ['.docx'],
    maxBytes: MAX_DOC_PACKAGE_BYTES,
    async read(file, signal) {
      return previewInWorker({ kind: 'docx', title: docTitle(file), bytes: await file.arrayBuffer() }, signal);
    }
  },
  {
    extensions: ['.pptx'],
    maxBytes: MAX_DOC_PACKAGE_BYTES,
    async read(file, signal) {
      return previewInWorker({ kind: 'pptx', title: docTitle(file), bytes: await file.arrayBuffer() }, signal);
    }
  }
]);
