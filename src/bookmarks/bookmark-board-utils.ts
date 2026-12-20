import type { BookmarkBoardFolder, BookmarkBoardLink } from "./board-data";
import type { BookmarkSectionGroup } from "./launcher-manager";

export type TileSize = "sm" | "md" | "lg";

export type ContextMenuTarget =
  | { kind: "category"; folder: BookmarkBoardFolder; isLooseRoot: boolean; x: number; y: number }
  | { kind: "section"; group: BookmarkSectionGroup; x: number; y: number }
  | { kind: "folder"; folder: BookmarkBoardFolder; x: number; y: number }
  | { kind: "main-blank"; x: number; y: number }
  | { kind: "link"; link: BookmarkBoardLink; x: number; y: number }
  | { kind: "sidebar-blank"; x: number; y: number };

export function getFolderPreviewLinks(folder: BookmarkBoardFolder): BookmarkBoardLink[] {
  const cap = folder.count > 4 ? 3 : 4;
  return folder.preview.slice(0, cap) as BookmarkBoardLink[];
}

export function safeHref(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return ["http:", "https:", "ftp:", "file:"].includes(parsed.protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}

export function countFolderDescendants(
  folder: BookmarkBoardFolder | null
): { folderCount: number; linkCount: number } {
  if (!folder) return { folderCount: 0, linkCount: 0 };
  let folderCount = 0;
  let linkCount = 0;
  const walk = (node: BookmarkBoardFolder) => {
    for (const child of node.items) {
      if (child.kind === "folder") {
        folderCount++;
        walk(child);
      } else {
        linkCount++;
      }
    }
  };
  walk(folder);
  return { folderCount, linkCount };
}
