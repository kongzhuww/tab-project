import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
import { createModuleCapabilityBroker, createScopedModuleStorage } from "../sdk/modules";
import { buildIndexedDbFolderHierarchy } from "../services/stickers-board-projection";
import { groupPaths, type LibraryGroup, type LibraryIndex } from "./library-index";
import { StickerLibraryRepository } from "./library-repository";
import { STICKER_ROOT_NAME_KEY, STICKER_SETTINGS_KEYS } from "./settings-keys";
import { IMAGE_LIBRARY_VIEW_KEY } from '../services/image-library-sync';

const summaryStorage = (isEnabled: () => boolean) => createScopedModuleStorage(
  createModuleCapabilityBroker(
    {
      id: "stickers",
      settingsKeys: STICKER_SETTINGS_KEYS,
      sharedReadKeys: [IMAGE_LIBRARY_VIEW_KEY],
      capabilities: ["storage:own-keys", "storage:shared-read"],
    },
    { isEnabled }
  ),
  {
    read: keys => readExtensionStorage(keys as string[]),
    write: values => writeExtensionStorage(values),
  }
);

export interface StickerNavFolderSummary {
  name: string;
  path: string;
  depth: number;
  itemCount: number;
}

export interface StickerNavSummary {
  total: number | null;
  folders: StickerNavFolderSummary[];
}

export function summarizeLibraryIndex(index: LibraryIndex): StickerNavSummary {
  try {
    const paths = groupPaths(index);
    const childrenByParent = new Map<string, LibraryGroup[]>();
    const sortedGroups = [...index.groups].sort((a, b) => a.order - b.order);
    for (const group of sortedGroups) {
      const list = childrenByParent.get(group.parentId) || [];
      list.push(group);
      childrenByParent.set(group.parentId, list);
    }

    const directCount = new Map<string, number>();
    let total = 0;
    for (const image of index.images) {
      if (image.hidden) continue;
      total += 1;
      const groupId = paths.has(image.groupId) ? image.groupId : "";
      directCount.set(groupId, (directCount.get(groupId) || 0) + 1);
    }

    const folders: StickerNavFolderSummary[] = [];
    const visit = (parentId: string, depth: number): number => {
      let subtreeSum = 0;
      const children = childrenByParent.get(parentId) || [];
      for (const group of children) {
        const path = paths.get(group.id) || group.id;
        const entry: StickerNavFolderSummary = {
          name: group.name,
          path,
          depth,
          itemCount: 0,
        };
        folders.push(entry);
        const childTotal = (directCount.get(group.id) || 0) + visit(group.id, depth + 1);
        entry.itemCount = childTotal;
        subtreeSum += childTotal;
      }
      return subtreeSum;
    };
    visit("", 1);

    return { total, folders };
  } catch {
    return { total: null, folders: [] };
  }
}

const summaryRepo = new StickerLibraryRepository("backpack-summary");

/**
 * Lightweight read of sticker count and folder tree metadata without mounting
 * StickerBoard or decoding image blobs.
 */
export async function loadStickerNavSummary(isEnabled: () => boolean = () => false): Promise<StickerNavSummary> {
  if (!isEnabled() || typeof indexedDB === "undefined") {
    return { total: null, folders: [] };
  }
  try {
    const stored = hasExtensionLocalStorage()
      ? await summaryStorage(isEnabled).read([STICKER_ROOT_NAME_KEY, IMAGE_LIBRARY_VIEW_KEY])
      : {};
    const internal = stored[IMAGE_LIBRARY_VIEW_KEY] === 'internal';
    const root = internal ? null : await summaryRepo.readRoot();

    if (root) {
      const index = await summaryRepo.find(root);
      return index ? summarizeLibraryIndex(index) : { total: null, folders: [] };
    }
    if (!internal && stored[STICKER_ROOT_NAME_KEY]) {
      return { total: null, folders: [] };
    }

    const { getStickerGroups, getStickersCountSummary } = await import("./sticker-db");
    const [groups, summary] = await Promise.all([
      getStickerGroups(),
      getStickersCountSummary(),
    ]);
    const { orderedFolders } = buildIndexedDbFolderHierarchy(groups, summary.groupCounts, "");
    return {
      total: summary.total,
      folders: orderedFolders.map((folder) => ({
        name: folder.name,
        path: folder.path,
        depth: folder.depth,
        itemCount: folder.itemCount,
      })),
    };
  } catch {
    return { total: null, folders: [] };
  }
}
