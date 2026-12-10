import type { GitHubUserList } from "./lists-client";
import { parseFolderHierarchy } from "./github-stars-helpers";
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from "../core/storage-repo";
export const UNGROUPED_SECTION_NAME = "未分组";

export function normalizeGitHubSections(rawSections: unknown): string[] {
  const cleaned = Array.isArray(rawSections)
    ? rawSections
        .filter((s): s is string => typeof s === "string")
        .map(s => s.trim())
        .filter(s => Boolean(s) && s !== UNGROUPED_SECTION_NAME)
    : [];
  const userSections = cleaned.length ? [...new Set(cleaned)] : ["默认"];
  return [UNGROUPED_SECTION_NAME, ...userSections];
}

export interface LocalStarGroups {
  version: 1;
  owner: string;
  groups: { id: string; name: string; pinned?: boolean; section?: string }[];
  memberships: Record<string, string[]>;
  sections?: string[];
  activeSection?: string;
}
export interface LocalGroupSeed { lists: readonly GitHubUserList[]; names: ReadonlyMap<string, string[]> }
const keyFor = (owner: string) => `ghLocalStarGroupsV1:${owner}`;
function decode(value: any, owner: string): LocalStarGroups {
  if (!value || value.version !== 1 || value.owner !== owner || !Array.isArray(value.groups) ||
      !value.memberships || typeof value.memberships !== "object" || Array.isArray(value.memberships)) throw new Error("本地分组数据异常，未覆盖原数据。");
  const groups: LocalStarGroups["groups"] = value.groups.map((group: any) => {
    if (typeof group?.id !== "string" || !group.id || typeof group.name !== "string" || !group.name.trim()) throw new Error("本地分组格式异常。");
    return {
      id: group.id,
      name: group.name,
      pinned: Boolean(group.pinned),
      ...(typeof group.section === "string" && group.section.trim() ? { section: group.section.trim() } : {})
    };
  });
  if (new Set(groups.map(group => group.id)).size !== groups.length || new Set(groups.map(group => group.name)).size !== groups.length) throw new Error("本地分组存在重复记录。");
  const ids = new Set(groups.map(group => group.id));
  const memberships: Record<string, string[]> = Object.create(null);
  const sortedNames = Object.keys(value.memberships).sort();
  for (const name of sortedNames) {
    const raw = value.memberships[name];
    if (!/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(name) || !Array.isArray(raw) || raw.some(id => typeof id !== "string" || !ids.has(id))) throw new Error("本地仓库归属格式异常。");
    memberships[name.toLowerCase()] = [...new Set(raw)].sort() as string[];
  }
  const sections = normalizeGitHubSections(value.sections);
  const activeSection = typeof value.activeSection === "string" && sections.includes(value.activeSection) ? value.activeSection : sections[0];
  return { version: 1, owner, groups, memberships, sections, activeSection };
}
function fromSeed(owner: string, seed?: LocalGroupSeed): LocalStarGroups {
  const groups = (seed?.lists || []).map(list => ({ id: list.id, name: list.name }));
  const idByName = new Map(groups.map(group => [group.name, group.id]));
  const memberships = Object.fromEntries([...(seed?.names || new Map<string, string[]>())].map(([name, names]) =>
    [name.toLowerCase(), names.map(name => idByName.get(name)).filter((id): id is string => Boolean(id))]));
  return decode({ version: 1, owner, groups, memberships }, owner);
}
async function exclusive<T>(owner: string, run: () => Promise<T>): Promise<T> {
  if (!owner || !hasExtensionLocalStorage() || typeof navigator === "undefined" || !navigator.locks) throw new Error("本地分组存储不可用，请在扩展页面配置账号后重试。");
  return navigator.locks.request(`github-local-groups:${owner}`, { mode: "exclusive" }, run);
}
async function readOrSeed(owner: string, seed?: LocalGroupSeed): Promise<LocalStarGroups> {
  const key = keyFor(owner), legacyKey = `ghListsCache_${owner}`;
  const stored = await readExtensionStorage([key, legacyKey]) as Record<string, any>;
  if (stored[key] !== undefined) return decode(stored[key], owner);
  // One-time local import only. Never fetch or mutate GitHub Lists during migration.
  const cached = stored[legacyKey];
  const initial = seed?.lists.length ? seed : cached && Array.isArray(cached.lists)
    ? { lists: cached.lists, names: new Map<string, string[]>(Object.entries(cached.repoListNames || {})) } : seed;
  const data = fromSeed(owner, initial);
  await save(owner, data);
  return data;
}
function areLocalStarGroupsEquivalent(a: LocalStarGroups, b: LocalStarGroups): boolean {
  if (a.version !== b.version || a.owner !== b.owner) return false;
  if (a.activeSection !== b.activeSection) return false;
  if (a.groups.length !== b.groups.length) return false;
  for (let i = 0; i < a.groups.length; i++) {
    const ga = a.groups[i], gb = b.groups[i];
    if (ga.id !== gb.id || ga.name !== gb.name || Boolean(ga.pinned) !== Boolean(gb.pinned) || (ga.section || "") !== (gb.section || "")) {
      return false;
    }
  }
  const keysA = Object.keys(a.memberships).sort();
  const keysB = Object.keys(b.memberships).sort();
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return false;
    const listA = a.memberships[keysA[i]], listB = b.memberships[keysB[i]];
    if (listA.length !== listB.length) return false;
    const setB = new Set(listB);
    if (!listA.every(id => setB.has(id))) return false;
  }
  const secA = a.sections || ["默认"], secB = b.sections || ["默认"];
  if (secA.length !== secB.length || secA.some((s, i) => s !== secB[i])) return false;
  return true;
}

async function save(owner: string, data: LocalStarGroups): Promise<void> {
  const key = keyFor(owner), valid = decode(data, owner);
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
export async function changeLocalStarGroups(owner: string, change: (data: LocalStarGroups) => void, seed?: LocalGroupSeed): Promise<LocalStarGroups> {
  return exclusive(owner, async () => {
    const data = await readOrSeed(owner, seed);
    change(data);
    const valid = decode(data, owner);
    await save(owner, valid);
    return valid;
  });
}
export function projectLocalStarGroups(data: LocalStarGroups) {
  const byId = new Map(data.groups.map(group => [group.id, group.name]));
  const repoListIds = new Map<string, string[]>(Object.entries(data.memberships));
  const repoListNames = new Map([...repoListIds].map(([repo, ids]) => [repo, ids.map(id => byId.get(id)!).filter(Boolean)]));
  const sections = normalizeGitHubSections(data.sections);
  const firstUserSection = sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  const activeSection = data.activeSection && sections.includes(data.activeSection) ? data.activeSection : sections[0];
  const lists: GitHubUserList[] = data.groups.map(group => {
    const rawSec = group.section?.trim();
    const section = rawSec && rawSec !== UNGROUPED_SECTION_NAME ? rawSec : firstUserSection;
    return {
      ...group,
      description: "本地分组",
      isPrivate: true,
      pinned: Boolean(group.pinned),
      section,
      totalCount: [...repoListIds.values()].filter(ids => ids.includes(group.id)).length
    };
  });
  return { lists, repoListIds, repoListNames, sections, activeSection };
}
function resolveGroupSection(
  group: { section?: string },
  firstUserSection: string
): string {
  const raw = group.section?.trim();
  return raw && raw !== UNGROUPED_SECTION_NAME ? raw : firstUserSection;
}

export function addLocalGroup(data: LocalStarGroups, name: string, sectionName?: string): void {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) throw new Error("请输入 1-100 字的分组名，不能使用系统保留名称。");
  if (data.groups.some(group => group.name === trimmed)) throw new Error("本地分组已存在。");
  data.sections = normalizeGitHubSections(data.sections);
  const firstUserSection = data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  // 若创建的是「父/子」子文件夹且父文件夹已存在，强制继承父文件夹所在板块，防止跨板块变孤儿
  const parsed = parseFolderHierarchy(trimmed);
  const matchedParent = parsed
    ? data.groups.find(g => g.name.trim().toLowerCase() === parsed.parentPrefix.toLowerCase())
    : undefined;
  const candidateSection = matchedParent
    ? resolveGroupSection(matchedParent, firstUserSection)
    : sectionName && sectionName !== UNGROUPED_SECTION_NAME && data.sections.includes(sectionName)
      ? sectionName
      : data.activeSection && data.activeSection !== UNGROUPED_SECTION_NAME
        ? data.activeSection
        : firstUserSection;
  data.groups.push({ id: `local:${crypto.randomUUID()}`, name: trimmed, section: candidateSection });
}
export function addSection(data: LocalStarGroups, sectionName: string): string {
  const trimmed = sectionName.trim();
  if (!trimmed || trimmed.length > 30 || trimmed === UNGROUPED_SECTION_NAME) throw new Error("请输入 1-30 字的分组标签名。");
  const normalized = normalizeGitHubSections(data.sections);
  if (normalized.includes(trimmed)) throw new Error("该分组标签已存在。");
  data.sections = [...normalized, trimmed];
  data.activeSection = trimmed;
  return trimmed;
}
export function renameSection(data: LocalStarGroups, oldName: string, newName: string): string {
  if (oldName === UNGROUPED_SECTION_NAME) throw new Error("系统默认分区不可重命名。");
  const trimmed = newName.trim();
  if (!trimmed || trimmed.length > 30 || trimmed === UNGROUPED_SECTION_NAME) throw new Error("请输入 1-30 字的分区名称，不能使用保留名称。");
  data.sections = normalizeGitHubSections(data.sections);
  if (trimmed === oldName) return trimmed;
  if (data.sections.includes(trimmed)) throw new Error("该分区名称已存在。");
  const idx = data.sections.indexOf(oldName);
  if (idx < 0) throw new Error("未找到要重命名的分区。");
  data.sections[idx] = trimmed;
  if (data.activeSection === oldName) data.activeSection = trimmed;
  for (const g of data.groups) {
    if ((g.section || "默认") === oldName) g.section = trimmed;
  }
  return trimmed;
}
export function removeSection(data: LocalStarGroups, sectionName: string): void {
  if (sectionName === UNGROUPED_SECTION_NAME) throw new Error("系统默认分区不可删除。");
  data.sections = normalizeGitHubSections(data.sections);
  const userSections = data.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  if (userSections.length <= 1) throw new Error("至少保留一个自定义分组。");
  const idx = data.sections.indexOf(sectionName);
  if (idx < 0) return;
  data.sections.splice(idx, 1);
  const fallback = data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  if (data.activeSection === sectionName) {
    data.activeSection = fallback;
  }
  // 将原先在此大分组下的文件夹平移到 fallback 分组，数据不丢失
  data.groups.forEach(g => {
    if (g.section === sectionName) g.section = fallback;
  });
}
export function setActiveSection(data: LocalStarGroups, sectionName: string): void {
  data.sections = normalizeGitHubSections(data.sections);
  if (data.sections.includes(sectionName)) {
    data.activeSection = sectionName;
  }
}
export function reorderSections(data: LocalStarGroups, orderedUserSections: readonly string[]): void {
  const current = normalizeGitHubSections(data.sections);
  const existingUser = current.filter(s => s !== UNGROUPED_SECTION_NAME);
  const nextUser = orderedUserSections.filter(s => s !== UNGROUPED_SECTION_NAME && existingUser.includes(s));
  for (const s of existingUser) {
    if (!nextUser.includes(s)) nextUser.push(s);
  }
  data.sections = [UNGROUPED_SECTION_NAME, ...nextUser];
}
export function moveGroupToSection(data: LocalStarGroups, groupId: string, targetSection: string): void {
  const trimmedSection = targetSection.trim();
  data.sections = normalizeGitHubSections(data.sections);
  const firstUserSection = data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  if (!trimmedSection || trimmedSection === UNGROUPED_SECTION_NAME || !data.sections.includes(trimmedSection)) {
    throw new Error("目标大分区不存在。");
  }
  const target = data.groups.find(group => group.id === groupId);
  if (!target) throw new Error("未找到要移动的本地分组。");
  const oldSection = resolveGroupSection(target, firstUserSection);
  const parsed = parseFolderHierarchy(target.name);
  if (parsed) {
    const parentExistsInSameSection = data.groups.some(
      g =>
        g.id !== groupId &&
        resolveGroupSection(g, firstUserSection) === oldSection &&
        g.name.trim().toLowerCase() === parsed.parentPrefix.toLowerCase()
    );
    if (parentExistsInSameSection) {
      throw new Error("子文件夹跟随父文件夹所属板块，请直接移动父文件夹。");
    }
  }
  target.section = trimmedSection;
  const lowerSlash = `${target.name.toLowerCase()}/`;
  const lowerFullSlash = `${target.name.toLowerCase()}／`;
  for (const group of data.groups) {
    if (group.id === groupId) continue;
    if (resolveGroupSection(group, firstUserSection) !== oldSection) continue;
    const lower = group.name.toLowerCase();
    if (lower.startsWith(lowerSlash) || lower.startsWith(lowerFullSlash)) {
      group.section = trimmedSection;
    }
  }
}
export function removeLocalGroup(data: LocalStarGroups, id: string): void {
  const target = data.groups.find(group => group.id === id);
  if (!target) return;
  data.sections = normalizeGitHubSections(data.sections);
  const firstUserSection = data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  const targetSection = resolveGroupSection(target, firstUserSection);
  const lowerSlash = `${target.name.toLowerCase()}/`;
  const lowerFullSlash = `${target.name.toLowerCase()}／`;
  const removeIds = new Set(
    data.groups
      .filter(group => {
        if (group.id === id) return true;
        if (resolveGroupSection(group, firstUserSection) !== targetSection) return false;
        const lower = group.name.toLowerCase();
        return lower.startsWith(lowerSlash) || lower.startsWith(lowerFullSlash);
      })
      .map(group => group.id)
  );
  data.groups = data.groups.filter(group => !removeIds.has(group.id));
  for (const name of Object.keys(data.memberships)) {
    data.memberships[name] = data.memberships[name].filter(group => !removeIds.has(group));
  }
}
export function renameLocalGroup(data: LocalStarGroups, id: string, newName: string): void {
  const trimmed = newName.trim();
  if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) throw new Error("请输入 1-100 字的新分组名，不能使用系统保留名称。");
  const target = data.groups.find(group => group.id === id);
  if (!target) throw new Error("未找到要重命名的分组。");
  if (data.groups.some(group => group.id !== id && group.name === trimmed)) throw new Error("已存在同名本地分组。");
  const oldName = target.name;
  data.sections = normalizeGitHubSections(data.sections);
  const firstUserSection = data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || "默认";
  const targetSection = resolveGroupSection(target, firstUserSection);
  target.name = trimmed;
  if (oldName !== trimmed) {
    const lowerSlash = `${oldName.toLowerCase()}/`;
    const lowerFullSlash = `${oldName.toLowerCase()}／`;
    for (const group of data.groups) {
      if (group.id === id) continue;
      if (resolveGroupSection(group, firstUserSection) !== targetSection) continue;
      const lower = group.name.toLowerCase();
      if (lower.startsWith(lowerSlash) || lower.startsWith(lowerFullSlash)) {
        const candidate = `${trimmed}${group.name.slice(oldName.length)}`;
        if (!data.groups.some(other => other.id !== group.id && other.name === candidate)) {
          group.name = candidate;
        }
      }
    }
  }
}
export function togglePinLocalGroup(data: LocalStarGroups, id: string): boolean {
  const target = data.groups.find(group => group.id === id);
  if (!target) throw new Error("未找到要操作的分组。");
  const isPinned = !target.pinned;
  target.pinned = isPinned;
  // 置顶时移到所有置顶项末尾或首位；取消置顶时移到所有非置顶项首位
  const index = data.groups.indexOf(target);
  data.groups.splice(index, 1);
  if (isPinned) {
    // 移到最前面
    data.groups.unshift(target);
  } else {
    // 找到第一个未置顶项的位置放过去
    const firstUnpinned = data.groups.findIndex(g => !g.pinned);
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
  const fromIdx = data.groups.findIndex(group => group.id === fromId);
  const toIdx = data.groups.findIndex(group => group.id === toId);
  if (fromIdx < 0 || toIdx < 0) return;
  const [item] = data.groups.splice(fromIdx, 1);
  data.groups.splice(toIdx, 0, item);
}
export function assignLocalGroup(data: LocalStarGroups, names: readonly string[], groupId: string | null, mode: "add" | "toggle" | "clear" = "add"): void {
  if (groupId !== null && !data.groups.some(group => group.id === groupId)) throw new Error("目标本地分组已不存在，请刷新核对。");
  for (const name of names) {
    const key = name.toLowerCase(), current = data.memberships[key] || [];
    data.memberships[key] = mode === "clear" ? [] : mode === "toggle" && current.includes(groupId!)
      ? current.filter(id => id !== groupId) : [...new Set([...current, groupId!])];
  }
}

export function moveLocalGroup(data: LocalStarGroups, names: readonly string[], fromGroupId: string | null, toGroupId: string): void {
  if (!data.groups.some(group => group.id === toGroupId)) throw new Error("目标本地分组已不存在，请刷新核对。");
  for (const name of names) {
    const key = name.toLowerCase();
    const current = data.memberships[key] || [];
    const withoutSource = fromGroupId && fromGroupId !== toGroupId
      ? current.filter(id => id !== fromGroupId)
      : current;
    data.memberships[key] = [...new Set([...withoutSource, toGroupId])];
  }
}
