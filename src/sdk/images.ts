import { imageViewerController } from "../viewers/image-viewer-store";
import type { ImageGalleryEntry, ImagePreviewHandle } from "../viewers/image-viewer-store";

export interface ImagePreviewOptions {
  source: string | Blob | (() => Promise<Blob>);
  title?: string;
  gallery?: ImageGalleryEntry[];
  index?: number;
}
export type { ImageGalleryEntry, ImagePreviewHandle };

/** Trusted built-in UI only. Uses the host's existing singleton; never mounts another viewer.
 * Blob input is owned by the viewer; caller-created blob URLs remain caller-owned.
 * Opening another preview replaces this one. A stale handle cannot close the new preview.
 * The host must mount FloatingImageViewer (AppOverlays & StandaloneHost already do this).
 */
export const images = Object.freeze({
  open({ source, title, gallery, index }: ImagePreviewOptions): ImagePreviewHandle | null {
    return imageViewerController.open(source, title, gallery ? { gallery, index } : undefined) ?? null;
  }
});
