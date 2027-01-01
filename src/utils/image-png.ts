export async function blobToPngBlob(srcBlob: Blob, forceAvif = false): Promise<Blob> {
  // AVIF 文件头优先于服务器给出的 MIME，即使误标为 PNG 也必须解码。
  if (!forceAvif && srcBlob.type === "image/png") return srcBlob;
  const bitmap = await createImageBitmap(srcBlob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画布不可用");
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error(forceAvif ? "AVIF 转 PNG 失败" : "PNG 转换失败");
    return pngBlob;
  } finally {
    bitmap.close();
  }
}
