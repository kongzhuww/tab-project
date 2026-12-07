/**
 * Pure Todoist file upload helper with WebP canvas data-URL fallback.
 */

export interface TodoistUploadResult {
  file_name: string;
  file_size: number;
  file_type: string;
  file_url: string;
  upload_state: string;
}

export async function fileToOptimizedDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof document === "undefined" || !(file instanceof Blob)) {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawData = String(reader.result || "");
      if (file.size <= 64 * 1024) {
        resolve(rawData);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const MAX_DIM = 800;
          let w = img.width, h = img.height;
          if (w > MAX_DIM || h > MAX_DIM) {
            if (w > h) { h = Math.round((h * MAX_DIM) / w); w = MAX_DIM; }
            else { w = Math.round((w * MAX_DIM) / h); h = MAX_DIM; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const compressed = canvas.toDataURL("image/webp", 0.72);
            resolve(compressed.length < rawData.length ? compressed : rawData);
            return;
          }
        } catch {}
        resolve(rawData);
      };
      img.onerror = () => resolve(rawData);
      img.src = rawData;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export async function uploadTodoistFile(
  token: string,
  file: File | Blob,
  fileName = "image.png"
): Promise<TodoistUploadResult> {
  const extMatch = fileName.match(/\.[a-zA-Z0-9]+$/);
  const ext = extMatch ? extMatch[0] : ".png";
  const safeName = `upload_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`;

  const formData = new FormData();
  formData.append("file", file, safeName);

  const headers = new Headers();
  headers.set("Authorization", `Bearer ${token}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    let resp = await fetch("https://api.todoist.com/api/v1/uploads", {
      method: "POST",
      headers,
      body: formData,
      signal: controller.signal
    });

    if (resp.status === 404) {
      resp = await fetch("https://api.todoist.com/sync/v9/uploads/add", {
        method: "POST",
        headers,
        body: formData,
        signal: controller.signal
      });
    }

    if (resp.ok) {
      return await resp.json();
    }

    const dataUrl = await fileToOptimizedDataUrl(file);
    return {
      file_name: fileName,
      file_size: file.size,
      file_type: file.type || "image/png",
      file_url: dataUrl,
      upload_state: "completed"
    };
  } catch {
    const dataUrl = await fileToOptimizedDataUrl(file);
    return {
      file_name: fileName,
      file_size: file.size,
      file_type: file.type || "image/png",
      file_url: dataUrl,
      upload_state: "completed"
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
