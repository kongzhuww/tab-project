import type { GitHubUserList, GitHubUserListKind } from "./lists-client";
import { parseFolderHierarchy } from "./github-stars-helpers";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";

export const UNGROUPED_SECTION_NAME = "未分组";
export const DEFAULT_STAR_FOLDER_NAME = "默认";
const RESERVED_GROUP_NAMES = new Set(["全部", "未分类", UNGROUPED_SECTION_NAME]);

export type LocalStarGroupKind = GitHubUserListKind;

export interface LocalStarGroupItem {
  id: string;
  name: string;
  kind?: LocalStarGroupKind;
  parentId?: string;
  detached?: boolean;
  pinned?: boolean;
}

export interface LocalStarGroups {
  version: 1;
  owner: string;
  groups: LocalStarGroupItem[];
  memberships: Record<string, string[]>;
  defaultFolderName?: string;
  collapsedIds?: string[];
  migratedSectionsV2?: boolean;
}

export interface LocalGroupSeed {
  lists: readonly GitHubUserList[];
  names: ReadonlyMap<string, string[]>;
}

const keyFor = (owner: string) => `ghLocalStarGroupsV1:${owner}`;

function createsCycle(
  candidateParentId: string,
  childId: string,
  parentLookup: ReadonlyMap<string, string | undefined>
): boolean {
  let cursor: string | undefined = candidateParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === childId || visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentLookup.get(cursor);
  }
  return false;
}

function sanitizeParentIds(groups: LocalStarGroupItem[]): void {
  const byId = new Map(groups.map((g) => [g.id, g]));
  for (const g of groups) {
    if (!g.parentId || g.parentId === g.id || !byId.has(g.parentId)) {
      delete g.parentId;
    }
  }
  const parentLookup = new Map<string, string | undefined>(
    groups.map((g) => [g.id, g.parentId])
  );
  for (const g of groups) {
    if (g.parentId && createsCycle(g.parentId, g.id, parentLookup)) {
      delete g.parentId;
      parentLookup.set(g.id, undefined);
    }
  }
}

interface RawLegacyGroup {
  id: string;
  name: string;
  kind: LocalStarGroupKind;
  parentId?: string;
  detached?: boolean;
  pinned: boolean;
  legacySection?: string;
}

function migrateLegacySectionsIfNeeded(
  rawGroups: RawLegacyGroup[],
  alreadyMigrated: boolean
): LocalStarGroupItem[] {
  if (alreadyMigrated) {
    return rawGroups.map(({ legacySection: _sec, ...rest }) => {
      const item: LocalStarGroupItem = { id: rest.id, name: rest.name };
      if (rest.kind === "container") item.kind = "container";
      if (rest.parentId) item.parentId = rest.parentId;
      if (rest.detached) item.detached = true;
      if (rest.pinned) item.pinned = true;
      return item;
    });
  }

  const working: RawLegacyGroup[] = rawGroups.map((g) => ({ ...g }));
  const byId = new Map(working.map((g) => [g.id, g]));
  const hasExplicitParent = (g: RawLegacyGroup) => Boolean(g.parentId && byId.has(g.parentId));

  // Resolve slash-separated hierarchy within the same legacy section first (or globally if no legacy sections)
  const resolveSection = (g: RawLegacyGroup) =>
    g.legacySection && g.legacySection !== UNGROUPED_SECTION_NAME ? g.legacySection : "默认";

  for (const g of working) {
    if (hasExplicitParent(g) || g.detached) continue;
    const parsed = parseFolderHierarchy(g.name);
    if (!parsed) continue;
    const targetLower = parsed.parentPrefix.toLowerCase();
    const gSec = resolveSection(g);
    const sameSectionParent = working.find(
      (cand) => cand.id !== g.id && cand.name.trim().toLowerCase() === targetLower && resolveSection(cand) === gSec
    );
    if (sameSectionParent) {
      g.parentId = sameSectionParent.id;
      continue;
    }
    const crossSectionParent = working.find(
      (cand) => cand.id !== g.id && cand.name.trim().toLowerCase() === targetLower
    );
    if (crossSectionParent) {
      // Previously belonged to a different section -> keep detached at root instead of attaching across sections
      g.detached = true;
    }
  }

  // Convert non-default legacy sections that contain folders into pure directory containers
  const customSectionsOrder: string[] = [];
  for (const g of working) {
    const sec = resolveSection(g);
    if (sec !== "默认" && !customSectionsOrder.includes(sec)) {
      customSectionsOrder.push(sec);
    }
  }

  const result: RawLegacyGroup[] = [...working];
  for (const secName of customSectionsOrder) {
    const members = result.filter((g) => resolveSection(g) === secName);
    if (!members.length) continue;

    // Prefer an existing group with the exact section name if one already exists
    let container = result.find((g) => g.name.trim().toLowerCase() === secName.toLowerCase());
    if (!container) {
      container = {
        id: `migrated-sec:${encodeURIComponent(secName)}`,
        name: secName,
        kind: "container",
        pinned: false,
        legacySection: secName,
      };
      const firstMemberIdx = result.findIndex((g) => resolveSection(g) === secName);
      result.splice(Math.max(0, firstMemberIdx), 0, container);
    }

    const memberIds = new Set(members.map((m) => m.id));
    for (const m of members) {
      if (m.id === container.id) continue;
      // Only attach top-level folders of that section under the container
      if (!m.parentId || !memberIds.has(m.parentId)) {
        m.parentId = container.id;
      }
    }
  }

  const cleaned: LocalStarGroupItem[] = result.map((g) => {
    const item: LocalStarGroupItem = { id: g.id, name: g.name };
    if (g.kind === "container") item.kind = "container";
    if (g.parentId) item.parentId = g.parentId;
    if (g.detached) item.detached = true;
    if (g.pinned) item.pinned = true;
    return item;
  });
  sanitizeParentIds(cleaned);
  return cleaned;
}

function decode(value: any, owner: string): LocalStarGroups {
  if (
    !value ||
    value.version !== 1 ||
    value.owner !== owner ||
    !Array.isArray(value.groups) ||
    !value.memberships ||
    typeof value.memberships !== "object" ||
    Array.isArray(value.memberships)
  ) {
    throw new Error("本地分组数据异常，未覆盖原数据。");
  }

  const rawGroups: RawLegacyGroup[] = value.groups.map((group: any) => {
    if (typeof group?.id !== "string" || !group.id || typeof group.name !== "string" || !group.name.trim()) {
      throw new Error("本地分组格式异常。");
    }
    const kind: LocalStarGroupKind = group.kind === "container" ? "container" : "folder";
    return {
      id: group.id,
      name: group.name,
      kind,
      ...(typeof group.parentId === "string" && group.parentId.trim() ? { parentId: group.parentId.trim() } : {}),
      ...(group.detached ? { detached: true } : {}),
      pinned: Boolean(group.pinned),
      ...(typeof group.section === "string" && group.section.trim() ? { legacySection: group.section.trim() } : {}),
    };
  });

  if (
    new Set(rawGroups.map((g) => g.id)).size !== rawGroups.length ||
    new Set(rawGroups.map((g) => g.name)).size !== rawGroups.length
  ) {
    throw new Error("本地分组存在重复记录。");
  }

  const hasLegacySectionField =
    Array.isArray(value.sections) ||
    typeof value.activeSection === "string" ||
    rawGroups.some((g) => Boolean(g.legacySection));
  const alreadyMigrated = Boolean(value.migratedSectionsV2) && !hasLegacySectionField;
  const groups = migrateLegacySectionsIfNeeded(rawGroups, alreadyMigrated);
  sanitizeParentIds(groups);

  const ids = new Set(groups.map((group) => group.id));
  // Legacy type changes do not discard any repository assignments.
  for (const group of groups) if (group.kind === "container") delete group.kind;
  const memberships: Record<string, string[]> = Object.create(null);
  const sortedNames = Object.keys(value.memberships).sort();
  for (const name of sortedNames) {
    const raw = value.memberships[name];
    if (
      !/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(name) ||
      !Array.isArray(raw) ||
      raw.some((id) => typeof id !== "string" || !ids.has(id))
    ) {
      throw new Error("本地仓库归属格式异常。");
    }
    const validIds = [...new Set(raw)].sort() as string[];
    if (validIds.length) {
      memberships[name.toLowerCase()] = validIds;
    }
  }

  const collapsedIds: string[] = Array.isArray(value.collapsedIds)
    ? [...new Set<string>(value.collapsedIds.filter((id: unknown): id is string => typeof id === "string" && ids.has(id)))]
    : [];

  const rawDefaultName = typeof value.defaultFolderName === "string" ? value.defaultFolderName.trim() : "";
  const validDefaultName =
    rawDefaultName &&
    rawDefaultName.length <= 100 &&
    !["全部", "未分类"].includes(rawDefaultName) &&
    rawDefaultName !== DEFAULT_STAR_FOLDER_NAME &&
    !groups.some((g) => g.name.trim().toLowerCase() === rawDefaultName.toLowerCase())
      ? rawDefaultName
      : undefined;

  return {
    version: 1,
    owner,
    groups,
    memberships,
    ...(validDefaultName ? { defaultFolderName: validDefaultName } : {}),
    ...(collapsedIds.length ? { collapsedIds } : {}),
    migratedSectionsV2: true,
  };
}

function fromSeed(owner: string, seed?: LocalGroupSeed): LocalStarGroups {
  const groups: LocalStarGroupItem[] = (seed?.lists || []).map((list) => ({
    id: list.id,
    name: list.name,
    ...(list.kind === "container" ? { kind: "container" } : {}),
    ...(list.parentId ? { parentId: list.parentId } : {}),
    ...(list.detached ? { detached: true } : {}),
    ...(list.pinned ? { pinned: true } : {}),
  }));
  const idByName = new Map(groups.map((group) => [group.name, group.id]));
  const memberships = Object.fromEntries(
    [...(seed?.names || new Map<string, string[]>())].map(([name, names]) => [
      name.toLowerCase(),
      names.map((n) => idByName.get(n)).filter((id): id is string => Boolean(id)),
    ])
  );
  return decode({ version: 1, owner, groups, memberships, migratedSectionsV2: true }, owner);
}

async function exclusive<T>(owner: string, run: () => Promise<T>): Promise<T> {
  if (!owner || !hasExtensionLocalStorage() || typeof navigator === "undefined" || !navigator.locks) {
    throw new Error("本地分组存储不可用，请在扩展页面配置账号后重试。");
  }
  return navigator.locks.request(`github-local-groups:${owner}`, { mode: "exclusive" }, run);
}

async function readOrSeed(owner: string, seed?: LocalGroupSeed): Promise<LocalStarGroups> {
  const key = keyFor(owner);
  const legacyKey = `ghListsCache_${owner}`;
  const stored = (await readExtensionStorage([key, legacyKey])) as Record<string, any>;
  if (stored[key] !== undefined) {
    const raw = stored[key];
    const decoded = decode(raw, owner);
    // Persist one-time legacy section migration cleanly without waiting for another mutation
    const hasLegacyContainers = raw.groups.some((group: { kind?: string }) => group.kind === "container");
    if (hasLegacyContainers || !raw?.migratedSectionsV2 || Array.isArray(raw?.sections) || raw?.activeSection !== undefined) {
      const backupKey = key + "_before_folder_only_v1";
      if (hasLegacyContainers && (await readExtensionStorage(backupKey))[backupKey] === undefined) {
        await writeExtensionStorage({ [backupKey]: raw });
        if ((await readExtensionStorage(backupKey))[backupKey] === undefined) throw new Error("无法备份旧分组，未迁移。");
      }
      await save(owner, decoded);
    }
    return decoded;
  }
  // One-time local import only. Never fetch or mutate GitHub Lists during migration.
  const cached = stored[legacyKey];
  const initial = seed?.lists.length
    ? seed
    : cached && Array.isArray(cached.lists)
      ? { lists: cached.lists, names: new Map<string, string[]>(Object.entries(cached.repoListNames || {})) }
      : seed;
  const data = fromSeed(owner, initial);
  await save(owner, data);
  return data;
}

function areLocalStarGroupsEquivalent(a: LocalStarGroups, b: LocalStarGroups): boolean {
  if (a.version !== b.version || a.owner !== b.owner) return false;
  if (a.groups.length !== b.groups.length) return false;
  for (let i = 0; i < a.groups.length; i++) {
    const ga = a.groups[i];
    const gb = b.groups[i];
    if (
      ga.id !== gb.id ||
      ga.name !== gb.name ||
      (ga.kind || "folder") !== (gb.kind || "folder") ||
      (ga.parentId || "") !== (gb.parentId || "") ||
      Boolean(ga.detached) !== Boolean(gb.detached) ||
      Boolean(ga.pinned) !== Boolean(gb.pinned)
    ) {
      return false;
    }
  }
  const keysA = Object.keys(a.memberships).sort();
  const keysB = Object.keys(b.memberships).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return false;
    const listA = a.memberships[keysA[i]];
    const listB = b.memberships[keysB[i]];
    if (listA.length !== listB.length) return false;
    const setB = new Set(listB);
    if (!listA.every((id) => setB.has(id))) return false;
  }
  if ((a.defaultFolderName || DEFAULT_STAR_FOLDER_NAME) !== (b.defaultFolderName || DEFAULT_STAR_FOLDER_NAME)) {
    return false;
  }
  const colA = a.collapsedIds || [];
  const colB = b.collapsedIds || [];
  if (colA.length !== colB.length || colA.some((id, idx) => id !== colB[idx])) return false;
  return true;
}

async function save(owner: string, data: LocalStarGroups): Promise<void> {
  const key = keyFor(owner);
  const valid = decode(data, owner);
  try {
    await writeExtensionStorage({ [key]: valid });
    const stored = (await readExtensionStorage(key))[key];
    if (!stored) throw new Error("readback empty");
    const actual = decode(stored, owner);
    if (JSON.stringify(actual) !== JSON.stringify(valid) && !areLocalStarGroupsEquivalent(actual, valid)) {
      throw new Error("readback mismatch");
    }
  } catch (err) {
    console.error("[local-star-groups] 保存或核对异常:", err);
    throw new Error("本地分组保存或核对未完成，可能已保存；请刷新核对后再操作。");
  }
}

/** Read an existing group snapshot without creating or migrating any data. */
export async function peekLocalStarGroups(owner: string): Promise<LocalStarGroups | null> {
  if (!owner || !hasExtensionLocalStorage()) return null;
  const key = keyFor(owner);
  const stored = await readExtensionStorage(key);
  return stored[key] === undefined ? null : decode(stored[key], owner);
}

export async function loadLocalStarGroups(owner: string, seed?: LocalGroupSeed): Promise<LocalStarGroups> {
  return exclusive(owner, () => readOrSeed(owner, seed));
}

export async function changeLocalStarGroups(
  owner: string,
  change: (data: LocalStarGroups) => void,
  seed?: LocalGroupSeed
): Promise<LocalStarGroups> {
  return exclusive(owner, async () => {
    const data = await readOrSeed(owner, seed);
    change(data);
    const valid = decode(data, owner);
    await save(owner, valid);
    return valid;
  });
}

export interface GitHubGroupNodeLike {
  id: string;
  name: string;
  kind?: LocalStarGroupKind;
  parentId?: string;
  detached?: boolean;
  pinned?: boolean;
}

/**
 * Resolves the effective `childId -> parentId` hierarchy across groups.
 * Explicit `parentId` wins; otherwise falls back to slash-separated prefix (`A/B`) unless `detached`.
 */
export function resolveGitHubGroupParentMap<T extends GitHubGroupNodeLike>(
  groups: readonly T[]
): Map<string, string> {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const byNameLower = new Map<string, T>();
  for (const g of groups) {
    const key = g.name.trim().toLowerCase();
    if (!byNameLower.has(key)) byNameLower.set(key, g);
  }

  const parentById = new Map<string, string>();
  for (const g of groups) {
    let candidateId: string | undefined;
    if (g.parentId && g.parentId !== g.id && byId.has(g.parentId)) {
      candidateId = g.parentId;
    } else if (!g.detached) {
      const parsed = parseFolderHierarchy(g.name);
      if (parsed) {
        const matched = byNameLower.get(parsed.parentPrefix.toLowerCase());
        if (matched && matched.id !== g.id) {
          candidateId = matched.id;
        }
      }
    }
    if (candidateId && !createsCycle(candidateId, g.id, parentById)) {
      parentById.set(g.id, candidateId);
    }
  }
  return parentById;
}

export function getGitHubGroupDisplayName<T extends GitHubGroupNodeLike>(
  group: T,
  parentById: ReadonlyMap<string, string>,
  byId: ReadonlyMap<string, T>
): string {
  const pId = parentById.get(group.id);
  if (!pId) return group.name;
  const parent = byId.get(pId);
  const parsed = parseFolderHierarchy(group.name);
  if (parent && parsed && parsed.parentPrefix.toLowerCase() === parent.name.trim().toLowerCase()) {
    return parsed.childName;
  }
  return group.name;
}

export interface GitHubGroupTreeNode<T extends GitHubGroupNodeLike = GitHubUserList> {
  item: T;
  displayName: string;
  isContainer: boolean;
  children: GitHubGroupTreeNode<T>[];
}

export function buildGitHubGroupTree<T extends GitHubGroupNodeLike>(
  groups: readonly T[]
): GitHubGroupTreeNode<T>[] {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const parentById = resolveGitHubGroupParentMap(groups);
  const nodeById = new Map<string, GitHubGroupTreeNode<T>>();

  for (const g of groups) {
    nodeById.set(g.id, {
      item: g,
      displayName: getGitHubGroupDisplayName(g, parentById, byId),
      isContainer: g.kind === "container",
      children: [],
    });
  }

  const roots: GitHubGroupTreeNode<T>[] = [];
  for (const g of groups) {
    const node = nodeById.get(g.id)!;
    const pId = parentById.get(g.id);
    const parentNode = pId ? nodeById.get(pId) : undefined;
    if (parentNode && parentNode !== node) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export interface FlattenedGitHubGroupRow<T extends GitHubGroupNodeLike = GitHubUserList> {
  id: string;
  item: T;
  name: string;
  displayName: string;
  isContainer: boolean;
  parentId?: string;
  depth: number;
  hasChildren: boolean;
  collapsed: boolean;
  pinned: boolean;
}

export function flattenGitHubGroupTree<T extends GitHubGroupNodeLike>(
  groups: readonly T[],
  collapsedIds: ReadonlySet<string>
): FlattenedGitHubGroupRow<T>[] {
  const tree = buildGitHubGroupTree(groups);
  const out: FlattenedGitHubGroupRow<T>[] = [];

  const walk = (nodes: readonly GitHubGroupTreeNode<T>[], depth: number, parentId?: string) => {
    for (const node of nodes) {
      const hasChildren = node.children.length > 0;
      const collapsed = (hasChildren || node.isContainer) && collapsedIds.has(node.item.id);
      out.push({
        id: node.item.id,
        item: node.item,
        name: node.item.name,
        displayName: node.displayName,
        isContainer: node.isContainer,
        parentId,
        depth,
        hasChildren,
        collapsed,
        pinned: Boolean(node.item.pinned),
      });
      if (hasChildren && !collapsed) {
        walk(node.children, depth + 1, node.item.id);
      }
    }
  };

  walk(tree, 0, undefined);
  return out;
}

export function projectLocalStarGroups(data: LocalStarGroups) {
  const byId = new Map(data.groups.map((group) => [group.id, group.name]));
  const repoListIds = new Map<string, string[]>(Object.entries(data.memberships));
  const repoListNames = new Map(
    [...repoListIds].map(([repo, ids]) => [repo, ids.map((id) => byId.get(id)!).filter(Boolean)])
  );
  const lists: GitHubUserList[] = data.groups.map((group) => ({
    id: group.id,
    name: group.name,
    kind: group.kind === "container" ? "container" : "folder",
    ...(group.parentId ? { parentId: group.parentId } : {}),
    ...(group.detached ? { detached: true } : {}),
    description: group.kind === "container" ? "本地目录分组" : "本地分组",
    isPrivate: true,
    pinned: Boolean(group.pinned),
    totalCount:
      group.kind === "container"
        ? 0
        : [...repoListIds.values()].filter((ids) => ids.includes(group.id)).length,
  }));
  return {
    lists,
    repoListIds,
    repoListNames,
    defaultFolderName: data.defaultFolderName || DEFAULT_STAR_FOLDER_NAME,
    collapsedIds: new Set(data.collapsedIds || []),
  };
}

function validateNewGroupName(data: LocalStarGroups, rawName: string): string {
  const trimmed = rawName.trim();
  const currentDefault = (data.defaultFolderName || DEFAULT_STAR_FOLDER_NAME).trim().toLowerCase();
  if (!trimmed || trimmed.length > 100 || RESERVED_GROUP_NAMES.has(trimmed)) {
    throw new Error("请输入 1-100 字的分组名，不能使用系统保留名称。");
  }
  if (trimmed.toLowerCase() === currentDefault || data.groups.some((group) => group.name.trim().toLowerCase() === trimmed.toLowerCase())) {
    throw new Error("本地分组已存在。");
  }
  return trimmed;
}

export function renameDefaultLocalGroup(data: LocalStarGroups, newName: string): string {
  const trimmed = newName.trim();
  if (!trimmed || trimmed.length > 100 || ["全部", "未分类"].includes(trimmed) || /[/／]/.test(trimmed)) {
    throw new Error("请输入 1-100 字的默认仓库名称，不能使用保留名称或“/”。");
  }
  if (data.groups.some((group) => group.name.trim().toLowerCase() === trimmed.toLowerCase())) {
    throw new Error("已存在同名本地分组，请换一个名称。");
  }
  if (trimmed === DEFAULT_STAR_FOLDER_NAME) {
    delete data.defaultFolderName;
  } else {
    data.defaultFolderName = trimmed;
  }
  return trimmed;
}

export function addLocalGroup(data: LocalStarGroups, name: string, parentId?: string): void {
  const trimmed = validateNewGroupName(data, name);
  let resolvedParentId =
    parentId && data.groups.some((g) => g.id === parentId) ? parentId : undefined;
  if (!resolvedParentId) {
    const parsed = parseFolderHierarchy(trimmed);
    if (parsed) {
      const matched = data.groups.find(
        (g) => g.name.trim().toLowerCase() === parsed.parentPrefix.toLowerCase()
      );
      if (matched) resolvedParentId = matched.id;
    }
  }
  data.groups.push({
    id: `local:${crypto.randomUUID()}`,
    name: trimmed,
    kind: "folder",
    ...(resolvedParentId ? { parentId: resolvedParentId } : {}),
  });
}

export function addLocalContainer(data: LocalStarGroups, name: string, parentId?: string): void {
  const trimmed = validateNewGroupName(data, name);
  const resolvedParentId =
    parentId && data.groups.some((g) => g.id === parentId) ? parentId : undefined;
  data.groups.push({
    id: `local:${crypto.randomUUID()}`,
    name: trimmed,
    kind: "container",
    ...(resolvedParentId ? { parentId: resolvedParentId } : {}),
  });
}

function collectDescendantIds(
  rootId: string,
  parentById: ReadonlyMap<string, string>
): Set<string> {
  const result = new Set<string>();
  const queue = [rootId];
  while (queue.length) {
    const cur = queue.shift()!;
    if (result.has(cur)) continue;
    result.add(cur);
    for (const [childId, pId] of parentById.entries()) {
      if (pId === cur && !result.has(childId)) {
        queue.push(childId);
      }
    }
  }
  return result;
}

export function moveLocalGroupNode(
  data: LocalStarGroups,
  sourceId: string,
  targetId: string,
  mode: "before" | "after" | "into"
): boolean {
  const source = data.groups.find((g) => g.id === sourceId);
  if (!source) return false;
  const parentById = resolveGitHubGroupParentMap(data.groups);

  if (targetId === "root") {
    delete source.parentId;
    if (parseFolderHierarchy(source.name)) {
      source.detached = true;
    } else {
      delete source.detached;
    }
    const idx = data.groups.indexOf(source);
    if (idx >= 0) {
      data.groups.splice(idx, 1);
      data.groups.push(source);
    }
    return true;
  }

  const target = data.groups.find((g) => g.id === targetId);
  if (!target || target.id === source.id) return false;
  const sourceSubtree = collectDescendantIds(source.id, parentById);
  if (sourceSubtree.has(target.id)) return false;

  const targetParentId = parentById.get(target.id);
  if (mode === "into") {
    source.parentId = target.id;
    delete source.detached;
    const fromIdx = data.groups.indexOf(source);
    if (fromIdx >= 0) data.groups.splice(fromIdx, 1);
    const targetSubtree = collectDescendantIds(target.id, parentById);
    let insertAt = data.groups.indexOf(target) + 1;
    while (insertAt < data.groups.length && targetSubtree.has(data.groups[insertAt].id)) {
      insertAt++;
    }
    data.groups.splice(insertAt, 0, source);
    return true;
  }

  if (targetParentId) {
    source.parentId = targetParentId;
    delete source.detached;
  } else {
    delete source.parentId;
    if (parseFolderHierarchy(source.name)) {
      source.detached = true;
    } else {
      delete source.detached;
    }
  }

  const fromIdx = data.groups.indexOf(source);
  if (fromIdx >= 0) data.groups.splice(fromIdx, 1);
  const toIdx = data.groups.indexOf(target);
  if (toIdx < 0) {
    data.groups.push(source);
  } else {
    data.groups.splice(toIdx + (mode === "after" ? 1 : 0), 0, source);
  }
  return true;
}

export function unwrapLocalContainer(data: LocalStarGroups, id: string): boolean {
  const target = data.groups.find((g) => g.id === id);
  if (!target) return false;
  const parentById = resolveGitHubGroupParentMap(data.groups);
  const grandParentId = parentById.get(id);

  for (const g of data.groups) {
    if (g.id === id) continue;
    if (parentById.get(g.id) === id) {
      if (grandParentId) {
        g.parentId = grandParentId;
        delete g.detached;
      } else {
        delete g.parentId;
        if (parseFolderHierarchy(g.name)) {
          g.detached = true;
        }
      }
    }
  }

  data.groups = data.groups.filter((g) => g.id !== id);
  if (data.collapsedIds) {
    data.collapsedIds = data.collapsedIds.filter((cid) => cid !== id);
  }
  return true;
}

export function toggleCollapsedLocalGroup(data: LocalStarGroups, id: string): boolean {
  const set = new Set(data.collapsedIds || []);
  let collapsed: boolean;
  if (set.has(id)) {
    set.delete(id);
    collapsed = false;
  } else {
    set.add(id);
    collapsed = true;
  }
  data.collapsedIds = [...set];
  return collapsed;
}

export function removeLocalGroup(data: LocalStarGroups, id: string): void {
  const target = data.groups.find((group) => group.id === id);
  if (!target) return;
  const parentById = resolveGitHubGroupParentMap(data.groups);
  const removeIds = collectDescendantIds(id, parentById);

  const lowerSlash = `${target.name.toLowerCase()}/`;
  const lowerFullSlash = `${target.name.toLowerCase()}／`;
  for (const group of data.groups) {
    if (group.detached) continue;
    const lower = group.name.toLowerCase();
    if (lower.startsWith(lowerSlash) || lower.startsWith(lowerFullSlash)) {
      removeIds.add(group.id);
    }
  }

  data.groups = data.groups.filter((group) => !removeIds.has(group.id));
  for (const name of Object.keys(data.memberships)) {
    data.memberships[name] = data.memberships[name].filter((group) => !removeIds.has(group));
  }
  if (data.collapsedIds) {
    data.collapsedIds = data.collapsedIds.filter((cid) => !removeIds.has(cid));
  }
}

export function renameLocalGroup(data: LocalStarGroups, id: string, newName: string): void {
  const trimmed = newName.trim();
  const currentDefault = (data.defaultFolderName || DEFAULT_STAR_FOLDER_NAME).trim().toLowerCase();
  if (!trimmed || trimmed.length > 100 || RESERVED_GROUP_NAMES.has(trimmed)) {
    throw new Error("请输入 1-100 字的新分组名，不能使用系统保留名称。");
  }
  const target = data.groups.find((group) => group.id === id);
  if (!target) throw new Error("未找到要重命名的分组。");
  if (
    trimmed.toLowerCase() === currentDefault ||
    data.groups.some((group) => group.id !== id && group.name.trim().toLowerCase() === trimmed.toLowerCase())
  ) {
    throw new Error("已存在同名本地分组。");
  }
  const oldName = target.name;
  target.name = trimmed;
  if (oldName !== trimmed) {
    const lowerSlash = `${oldName.toLowerCase()}/`;
    const lowerFullSlash = `${oldName.toLowerCase()}／`;
    for (const group of data.groups) {
      if (group.id === id) continue;
      const lower = group.name.toLowerCase();
      if (lower.startsWith(lowerSlash) || lower.startsWith(lowerFullSlash)) {
        const candidate = `${trimmed}${group.name.slice(oldName.length)}`;
        if (!data.groups.some((other) => other.id !== group.id && other.name === candidate)) {
          group.name = candidate;
        }
      }
    }
  }
}

export function togglePinLocalGroup(data: LocalStarGroups, id: string): boolean {
  const target = data.groups.find((group) => group.id === id);
  if (!target) throw new Error("未找到要操作的分组。");
  const isPinned = !target.pinned;
  target.pinned = isPinned;
  const index = data.groups.indexOf(target);
  data.groups.splice(index, 1);
  if (isPinned) {
    data.groups.unshift(target);
  } else {
    const firstUnpinned = data.groups.findIndex((g) => !g.pinned);
    if (firstUnpinned >= 0) {
      data.groups.splice(firstUnpinned, 0, target);
    } else {
      data.groups.push(target);
    }
  }
  return isPinned;
}

export function pinLocalGroup(data: LocalStarGroups, id: string): void {
  togglePinLocalGroup(data, id);
}

export function reorderLocalGroups(data: LocalStarGroups, fromId: string, toId: string): void {
  if (fromId === toId) return;
  const fromIdx = data.groups.findIndex((group) => group.id === fromId);
  const toIdx = data.groups.findIndex((group) => group.id === toId);
  if (fromIdx < 0 || toIdx < 0) return;
  const [item] = data.groups.splice(fromIdx, 1);
  data.groups.splice(toIdx, 0, item);
}

export function assignLocalGroup(
  data: LocalStarGroups,
  names: readonly string[],
  groupId: string | null,
  mode: "add" | "toggle" | "clear" = "add"
): void {
  const target = groupId !== null ? data.groups.find((group) => group.id === groupId) : null;
  if (groupId !== null && (!target || target.kind === "container")) {
    throw new Error("目标本地分组已不存在或为纯目录分组，请刷新核对。");
  }
  for (const name of names) {
    const key = name.toLowerCase();
    const current = data.memberships[key] || [];
    data.memberships[key] =
      mode === "clear"
        ? []
        : mode === "toggle" && current.includes(groupId!)
          ? current.filter((id) => id !== groupId)
          : [...new Set([...current, groupId!])];
  }
}

export function moveLocalGroup(
  data: LocalStarGroups,
  names: readonly string[],
  fromGroupId: string | null,
  toGroupId: string
): void {
  const target = data.groups.find((group) => group.id === toGroupId);
  if (!target || target.kind === "container") {
    throw new Error("目标本地分组已不存在或为纯目录分组，请刷新核对。");
  }
  for (const name of names) {
    const key = name.toLowerCase();
    const current = data.memberships[key] || [];
    const withoutSource =
      fromGroupId && fromGroupId !== toGroupId
        ? current.filter((id) => id !== fromGroupId)
        : current;
    data.memberships[key] = [...new Set([...withoutSource, toGroupId])];
  }
}
