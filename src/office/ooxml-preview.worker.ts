import { parseDocxPreview, parsePptxPreview, toPreviewMarkdown, type DocumentPreviewModel } from '../services/ooxml-preview';

export type DocPreviewJob = {
  kind: 'docx' | 'pptx';
  bytes: ArrayBuffer;
  title: string;
};

export interface DocPreviewResult {
  model: DocumentPreviewModel;
  markdown: string;
}

self.onmessage = ({ data }: MessageEvent<DocPreviewJob>) => {
  try {
    const model = data.kind === 'docx'
      ? parseDocxPreview(new Uint8Array(data.bytes), data.title)
      : parsePptxPreview(new Uint8Array(data.bytes), data.title);
    const result: DocPreviewResult = { model, markdown: toPreviewMarkdown(model) };
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : '文档预览解析失败' });
  }
};
