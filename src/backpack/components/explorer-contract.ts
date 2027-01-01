import type { UnifiedExplorerItem, UnifiedFolderRow } from "../types";

export interface ExplorerProps {
  folders: UnifiedFolderRow[];
  items: UnifiedExplorerItem[];
  showInlineCreate: boolean;
  inlineFolderName: string;
  selectedFolderKey: string | null;
  dragOverTargetKey: string | null;
  renamingFolderKey: string | null;
  renamingFolderDraft: string;
  renamingItemKey: string | null;
  renamingDraft: string;
  isItemSelected: (key: string) => boolean;
  isItemCopied: (item: UnifiedExplorerItem) => boolean;
  scrollContainer: HTMLElement | null;
  pinnedDragKeys: string[];
  scrollKey: string;
  hasFilter: boolean;
  canCreateFolderHere: boolean;
}

export type ExplorerEvents = {
  "update:inlineFolderName": [val: string];
  "submit-inline-create": [];
  "cancel-inline-create": [];
  "select-folder": [folder: UnifiedFolderRow];
  "open-folder": [folder: UnifiedFolderRow];
  "open-folder-menu": [kind: "prompt" | "article",
    folder: { id: string; name: string; isProtected: boolean },
    event: MouseEvent];
  "folder-drag-over": [targetKey: string, kind: "prompt" | "article", event: DragEvent];
  "folder-drag-leave": [targetKey: string];
  "drop-to-folder": [kind: "prompt" | "article", folderId: string];
  "update:renamingFolderDraft": [val: string];
  "commit-folder-rename": [folder: UnifiedFolderRow];
  "cancel-folder-rename": [];
  "select-item": [item: UnifiedExplorerItem, event: MouseEvent];
  "open-item": [item: UnifiedExplorerItem];
  "open-item-menu": [item: UnifiedExplorerItem, event: MouseEvent];
  "item-drag-start": [item: UnifiedExplorerItem, event: DragEvent];
  "item-drag-end": [];
  "update:renamingDraft": [val: string];
  "commit-item-rename": [item: UnifiedExplorerItem];
  "cancel-item-rename": [];
  "create-folder": [];
  "create-prompt": [];
  "create-article": [];
};
