import type { LauncherLink } from "./icon-source-cache";

export interface BoardLinkItem extends LauncherLink {
  materials?: import('../bookmarks/book-materials').BookMaterials;
  id: string;
  kind: "link";
  parentId: string;
}

export interface BoardFolderItem {
  kind: "folder";
  id: string;
  parentId?: string;
  title: string;
  path: string;
  items: BoardNodeItem[];
  preview: LauncherLink[];
  count: number;
  movable?: boolean;
}

export type BoardNodeItem = BoardFolderItem | BoardLinkItem;

export interface BoardSource {
  id: string;
  title: string;
  sections: BoardFolderItem[];
}

export interface BoardProjection {
  sources: BoardSource[];
  folders: Map<string, BoardFolderItem>;
}
