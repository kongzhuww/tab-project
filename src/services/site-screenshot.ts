import { detectStickerImageType } from '../stickers/image-transfer';

/** Shared by book cards and website preview. Only user-selected/pasted raster images, no automatic page capture. */
export async function readSiteScreenshot(file: Blob): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error('截图请小于 10 MB');
  const [, mimeType] = await detectStickerImageType(file);
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('截图读取失败'));
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('截图读取失败'));
    reader.readAsDataURL(new Blob([file], { type: mimeType }));
  });
  if (raw.length <= 280_000) return raw;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 960 / Math.max(image.width || 1, image.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      if (!context) { reject(new Error('当前环境无法处理截图')); return; }
      try {
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.86));
      } catch { reject(new Error('截图压缩失败，未替换原图')); }
    };
    image.onerror = () => reject(new Error('无法识别截图内容，未替换原图'));
    image.src = raw;
  });
}
