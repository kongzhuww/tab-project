/**
 * Bilibili local favorites folder tree topology & persistence manager.
 */
declare const chrome: any;

export interface BiliFavTreeNode {
  id: string;
  name?: string;
  type: "folder" | "fav";
  children?: BiliFavTreeNode[];
}

export interface BiliOrganizerFolderView {
  id: string;
  title: string;
  count: number;
  kind: "created" | "collected" | "other";
  depth: number;
  group: boolean;
  collapsed: boolean;
  selected: boolean;
  writable: boolean;
}

export class BilibiliFavoritesTreeManager {
  private static instance: BilibiliFavoritesTreeManager;
  private constructor() {}

  public static getInstance(): BilibiliFavoritesTreeManager {
    if (!BilibiliFavoritesTreeManager.instance) {
      BilibiliFavoritesTreeManager.instance = new BilibiliFavoritesTreeManager();
    }
    return BilibiliFavoritesTreeManager.instance;
  }

  public async loadTree(): Promise<BiliFavTreeNode> {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const stored = await chrome.storage.local.get("foTree");
        if (stored?.foTree?.children) return stored.foTree;
      } catch {}
    }
    if (typeof localStorage !== "undefined") {
      try {
        const str = localStorage.getItem("foTree");
        if (str) {
          const parsed = JSON.parse(str);
          if (parsed?.children) return parsed;
        }
      } catch {}
    }
    return { id: "root", type: "folder", children: [] };
  }

  public async saveTree(tree: BiliFavTreeNode): Promise<void> {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        await chrome.storage.local.set({ foTree: tree });
      } catch {}
    }
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("foTree", JSON.stringify(tree));
      } catch {}
    }
  }

  public async loadCollapsedGroups(): Promise<Set<string>> {
    let list: string[] = [];
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const stored = await chrome.storage.local.get("foCollapsedGroupsV1");
        if (Array.isArray(stored?.foCollapsedGroupsV1)) list = stored.foCollapsedGroupsV1.map(String);
      } catch {}
    }
    if (!list.length && typeof localStorage !== "undefined") {
      try {
        const str = localStorage.getItem("foCollapsedGroupsV1");
        if (str) {
          const parsed = JSON.parse(str);
          if (Array.isArray(parsed)) list = parsed.map(String);
        }
      } catch {}
    }
    return new Set(list);
  }

  public async saveCollapsedGroups(groups: Set<string>): Promise<void> {
    const list = Array.from(groups);
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        await chrome.storage.local.set({ foCollapsedGroupsV1: list });
      } catch {}
    }
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("foCollapsedGroupsV1", JSON.stringify(list));
      } catch {}
    }
  }

  public findNode(node: BiliFavTreeNode | null, id: string): BiliFavTreeNode | null {
    if (!node) return null;
    if (String(node.id) === String(id)) return node;
    for (const c of node.children || []) {
      const r = this.findNode(c, id);
      if (r) return r;
    }
    return null;
  }

  public findParent(node: BiliFavTreeNode | null, id: string): BiliFavTreeNode | null {
    if (!node) return null;
    for (const c of node.children || []) {
      if (String(c.id) === String(id)) return node;
      const r = this.findParent(c, id);
      if (r) return r;
    }
    return null;
  }

  public removeNodeById(node: BiliFavTreeNode, id: string): boolean {
    if (!node?.children) return false;
    const i = node.children.findIndex((c) => String(c.id) === String(id));
    if (i >= 0) {
      node.children.splice(i, 1);
      return true;
    }
    for (const c of node.children) {
      if (this.removeNodeById(c, id)) return true;
    }
    return false;
  }

  public isDescendant(node: BiliFavTreeNode | null, ancestorId: string): boolean {
    if (!node) return false;
    if (String(node.id) === String(ancestorId)) return true;
    for (const c of node.children || []) {
      if (this.isDescendant(c, ancestorId)) return true;
    }
    return false;
  }

  public createGroupNode(name: string): BiliFavTreeNode {
    return {
      id: "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type: "folder",
      name,
      children: []
    };
  }

  public unwrapGroup(tree: BiliFavTreeNode, id: string): boolean {
    const parent = this.findParent(tree, id) || tree;
    const index = (parent.children || []).findIndex((node) => String(node.id) === String(id));
    if (index < 0) return false;
    const folder = parent.children![index];
    parent.children!.splice(index, 1, ...(folder.children || []));
    return true;
  }

  public moveNode(
    tree: BiliFavTreeNode,
    sourceId: string,
    targetId: string,
    mode: "before" | "after" | "into",
    fallbackFavName?: string
  ): boolean {
    let source = this.findNode(tree, sourceId);
    if (!source) {
      source = { id: String(sourceId), type: "fav", name: fallbackFavName || "收藏夹", children: [] };
    }
    const target = String(targetId) === "root" ? tree : this.findNode(tree, targetId);
    if (!source || !target || source === target || (source.type === "folder" && this.isDescendant(source, target.id))) {
      return false;
    }

    this.removeNodeById(tree, source.id);
    if (target === tree || (mode === "into" && target.type === "folder")) {
      if (!Array.isArray(target.children)) target.children = [];
      target.children.push(source);
    } else {
      const parent = this.findParent(tree, target.id) || tree;
      if (!Array.isArray(parent.children)) parent.children = [];
      const index = Math.max(0, parent.children.findIndex((node) => String(node.id) === String(target.id)));
      parent.children.splice(index + (mode === "after" ? 1 : 0), 0, source);
    }
    return true;
  }

  public syncTreeWithFolders(tree: BiliFavTreeNode, createdFolders: any[]): boolean {
    let changed = false;
    const remoteIdMap = new Map<string, any>();
    for (const f of createdFolders) {
      remoteIdMap.set(String(f.id || f.fid), f);
    }

    const cleanup = (node: BiliFavTreeNode) => {
      if (!node.children) return;
      for (let i = node.children.length - 1; i >= 0; i--) {
        const child = node.children[i];
        if (child.type === "fav") {
          if (!remoteIdMap.has(String(child.id))) {
            node.children.splice(i, 1);
            changed = true;
          } else {
            const remote = remoteIdMap.get(String(child.id));
            if (remote?.title && child.name !== remote.title) {
              child.name = remote.title;
              changed = true;
            }
          }
        } else {
          cleanup(child);
        }
      }
    };
    cleanup(tree);

    const treeFavIds = new Set<string>();
    const collectFavIds = (node: BiliFavTreeNode) => {
      for (const child of node.children || []) {
        if (child.type === "fav") treeFavIds.add(String(child.id));
        else collectFavIds(child);
      }
    };
    collectFavIds(tree);

    if (!tree.children) tree.children = [];
    for (const f of createdFolders) {
      const id = String(f.id || f.fid);
      if (!treeFavIds.has(id)) {
        tree.children.push({
          id,
          type: "fav",
          name: f.title || "未命名收藏夹",
          children: []
        });
        changed = true;
      }
    }

    return changed;
  }

  public flattenTree(
    tree: BiliFavTreeNode,
    allFolders: any[],
    collapsedGroups: Set<string>,
    activeFolderId: string
  ): BiliOrganizerFolderView[] {
    const foldersById = new Map<string, any>((allFolders || []).map((f) => [String(f.id || f.fid), f]));
    const flattened: BiliOrganizerFolderView[] = [];
    const treeFavIds = new Set<string>();

    const countTreeFavorites = (node: BiliFavTreeNode): number =>
      (node.children || []).reduce(
        (acc, c) => acc + (c.type === "fav" ? 1 : countTreeFavorites(c)),
        0
      );

    const appendTree = (node: BiliFavTreeNode, depth = 0) => {
      for (const child of node.children || []) {
        const childId = String(child.id);
        const folder = foldersById.get(childId);
        const isGroup = child.type === "folder";
        if (!isGroup) treeFavIds.add(childId);

        const isCollapsed = isGroup && collapsedGroups.has(childId);
        const isSelected = !isGroup && childId === String(activeFolderId);

        flattened.push({
          id: childId,
          title: String(child.name || folder?.title || "未命名收藏夹"),
          count: Number(isGroup ? countTreeFavorites(child) : (folder?.media_count || 0)),
          kind: folder?.isCollected ? "collected" : folder?.isOther ? "other" : "created",
          depth,
          group: isGroup,
          collapsed: isCollapsed,
          selected: isSelected,
          writable: !isGroup && !folder?.isCollected && !folder?.isOther
        });

        if (isGroup && !isCollapsed) {
          appendTree(child, depth + 1);
        }
      }
    };

    appendTree(tree, 0);

    for (const f of allFolders || []) {
      const fId = String(f.id || f.fid);
      if (flattened.some((item) => !item.group && item.id === fId)) continue;
      if (!f.isCollected && !f.isOther && treeFavIds.has(fId)) continue;

      flattened.push({
        id: fId,
        title: f.title || "未命名收藏",
        count: Number(f.media_count || 0),
        kind: f.isCollected ? "collected" : f.isOther ? "other" : "created",
        depth: 0,
        group: false,
        collapsed: false,
        selected: fId === String(activeFolderId),
        writable: !f.isCollected && !f.isOther
      });
    }

    return flattened;
  }
}
