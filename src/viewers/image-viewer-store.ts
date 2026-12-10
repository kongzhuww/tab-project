import { reactive, readonly } from "vue";
import { notificationController } from "../notifications/store";
import { fetchWithTimeout } from "../core/http-timeout";
import { sendRuntimeMessage } from "../core/runtime-protocol";

export interface ImagePreviewHandle {
  /** Close only this preview, not one subsequently opened by another application. */
  close(): void;
}

export interface ImageGalleryEntry {
  source: string | Blob | (() => Promise<Blob>);
  title?: string;
}

export interface ImageViewerState {
  isOpen: boolean;
  src: string;
  alt: string;
  zoom: number; // 0.25 ~ 4.0
  rotation: number; // 0, 90, 180, 270
  naturalWidth: number;
  naturalHeight: number;
  loading: boolean;
  galleryIndex: number;
  galleryCount: number;
  canSaveToFolder: boolean;
}

const state = reactive<ImageViewerState>({
  isOpen: false,
  src: "",
  alt: "",
  zoom: 1.0,
  rotation: 0,
  naturalWidth: 0,
  naturalHeight: 0,
  loading: false,
  galleryIndex: 0,
  galleryCount: 0,
  canSaveToFolder: false,
});

export const imageViewerState = readonly(state);

let ownedPreviewUrl = "";
let previewVersion = 0;
let activeGallery: ImageGalleryEntry[] = [];

function releasePreviewUrl() {
  if (ownedPreviewUrl) URL.revokeObjectURL(ownedPreviewUrl);
  ownedPreviewUrl = "";
}

async function blobToPngBlob(srcBlob: Blob): Promise<Blob> {
  if (srcBlob.type === "image/png") return srcBlob;
  const bitmap = await createImageBitmap(srcBlob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画布不可用");
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error("PNG 转换失败");
    return pngBlob;
  } finally {
    bitmap.close();
  }
}

async function fetchViewerBlob(source: string): Promise<Blob> {
  try {
    const resp = await fetchWithTimeout(source, {
      credentials: source.startsWith("blob:") || source.startsWith("data:") ? "same-origin" : "omit",
      referrerPolicy: "no-referrer",
      timeoutMs: 15000,
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blob = await resp.blob();
    if (!blob || blob.size === 0) throw new Error("图片内容为空");
    return blob;
  } catch (err) {
    if (/^https?:\/\//i.test(source)) {
      const res = await sendRuntimeMessage({ type: "stickers:fetch-image-data-url", url: source });
      if (res?.ok && res.dataUrl) {
        return await (await fetch(res.dataUrl)).blob();
      }
    }
    throw err;
  }
}

async function loadGalleryEntry(index: number, version: number): Promise<void> {
  const entry = activeGallery[index];
  if (!entry) return;
  state.galleryIndex = index;
  state.galleryCount = activeGallery.length;
  state.alt = entry.title || "图片预览";
  state.zoom = 1.0;
  state.rotation = 0;
  state.naturalWidth = 0;
  state.naturalHeight = 0;

  if (typeof entry.source === "function") {
    state.loading = true;
    try {
      const blob = await entry.source();
      if (version !== previewVersion) return;
      const url = URL.createObjectURL(blob);
      releasePreviewUrl();
      ownedPreviewUrl = url;
      state.src = url;
      state.canSaveToFolder = false;
    } catch {
      if (version !== previewVersion) return;
      notificationController.show({
        appName: "图片查看器",
        title: "图片读取失败",
        message: "无法加载原图，请重试",
        level: "error",
        duration: 2800,
        history: false,
      });
    } finally {
      if (version === previewVersion) state.loading = false;
    }
    return;
  }

  state.loading = false;
  if (entry.source instanceof Blob) {
    const url = URL.createObjectURL(entry.source);
    releasePreviewUrl();
    ownedPreviewUrl = url;
    state.src = url;
    state.canSaveToFolder = false;
  } else {
    releasePreviewUrl();
    state.src = entry.source;
    state.canSaveToFolder = /^https?:\/\//i.test(entry.source);
  }
}

export const imageViewerController = {
  state,

  open(
    src: string | Blob | (() => Promise<Blob>),
    alt = "图片预览",
    options?: { gallery?: ImageGalleryEntry[]; index?: number }
  ): ImagePreviewHandle | null {
    const gallery = Array.isArray(options?.gallery) && options.gallery.length > 0
      ? options.gallery
      : src
        ? [{ source: src, title: alt }]
        : [];
    if (!gallery.length) return null;

    const clampedIndex = Math.max(0, Math.min(gallery.length - 1, options?.index ?? 0));
    const version = ++previewVersion;
    activeGallery = gallery;
    state.isOpen = true;
    void loadGalleryEntry(clampedIndex, version);

    return Object.freeze({
      close() {
        if (version === previewVersion) imageViewerController.close();
      }
    });
  },

  step(delta: number) {
    if (!state.isOpen || activeGallery.length <= 1) return;
    const next = (state.galleryIndex + delta + activeGallery.length) % activeGallery.length;
    const version = ++previewVersion;
    void loadGalleryEntry(next, version);
  },

  prev() {
    this.step(-1);
  },

  next() {
    this.step(1);
  },

  close() {
    ++previewVersion;
    activeGallery = [];
    state.isOpen = false;
    state.src = "";
    state.alt = "";
    state.zoom = 1.0;
    state.rotation = 0;
    state.naturalWidth = 0;
    state.naturalHeight = 0;
    state.loading = false;
    state.galleryIndex = 0;
    state.galleryCount = 0;
    state.canSaveToFolder = false;
    releasePreviewUrl();
  },

  setDimensions(width: number, height: number) {
    state.naturalWidth = width;
    state.naturalHeight = height;
  },

  setZoom(zoom: number) {
    state.zoom = Math.max(0.25, Math.min(4.0, Number(zoom.toFixed(2))));
  },

  zoomIn() {
    this.setZoom(state.zoom + 0.25);
  },

  zoomOut() {
    this.setZoom(state.zoom - 0.25);
  },

  resetZoom() {
    state.zoom = 1.0;
    state.rotation = 0;
  },

  rotateRight() {
    state.rotation = (state.rotation + 90) % 360;
  },

  async copyImage() {
    if (!state.isOpen || !state.src) return;
    const source = state.src, version = previewVersion;
    const current = () => state.isOpen && previewVersion === version;
    try {
      const rawBlob = await fetchViewerBlob(source);
      if (!current()) return;
      const pngBlob = await blobToPngBlob(rawBlob);
      if (!current()) return;
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": pngBlob })
      ]);
      if (!current()) return;
      notificationController.show({
        appName: "图片查看器",
        title: "已复制图片",
        message: "图片已复制到剪贴板，可直接粘贴发送",
        level: "success",
        duration: 2200,
        history: false,
      });
    } catch {
      if (!current()) return;
      notificationController.show({
        appName: "图片查看器",
        title: "复制失败",
        message: "无法复制此图片到剪贴板，请重试",
        level: "error",
        duration: 2800,
        history: false,
      });
    }
  }
};
