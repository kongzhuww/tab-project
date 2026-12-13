import { canonicalJson, SENSITIVE_SYNC_KEYS, SYNC_CONNECTION_GROUPS } from "./sync-schema";
import { mergeSyncSettings } from "./sync-merger";

export const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type TombstoneMap = Record<string, Record<string, number>>;

export interface SyncConflictItem {
  key: string;
  itemId?: string;
  reason: "both-modified" | "delete-vs-modify" | "connection-mismatch";
  localValue?: unknown;
  remoteValue?: unknown;
}

export interface ThreeWayMergeResult {
  merged: Record<string, unknown>;
  tombstones: TombstoneMap;
  conflicts: SyncConflictItem[];
  changedKeys: string[];
}

export interface ThreeWayMergeOptions {
  localTombstones?: TombstoneMap;
  remoteTombstones?: TombstoneMap;
  now?: number;
  prefer?: "local" | "remote";
  protectConnections?: boolean;
}

const ARRAY_COLLECTION_ID_EXTRACTORS: Record<string, (item: any) => string | null> = {
  officeDocumentsV1: it => it && typeof it.id === 'string' ? it.id : null,
  unifiedTrashV1: it => it && typeof it.trashId === 'string' ? it.trashId : null,
  fileReferencesV1: it => it && typeof it.id === 'string' ? it.id : null,
  logicweaver_prompt_backpack_v1: (it) => (it && typeof it === "object" && it.id != null ? String(it.id) : null),
  logicweaver_prompt_backpack_categories_v1: (it) => (it && typeof it === "object" && it.id != null ? String(it.id) : null),
  logicweaver_saved_articles_v1: (it) => (it && typeof it === "object" && it.id != null ? String(it.id) : null),
  logicweaver_saved_article_categories_v1: (it) => (it && typeof it === "object" && it.id != null ? String(it.id) : null),
  "lw-rss-channels-v1": (it) => (it && typeof it === "object" && typeof it.url === "string" && it.url.trim() ? it.url.trim() : null),
  digitalEmployeesV1: (it) => (it && typeof it === "object" && typeof it.id === "string" && it.id.trim() ? it.id.trim() : null),
  tab_project_installed_web_plugins_v1: (it) => (it?.manifest?.id && typeof it.manifest.id === "string" ? it.manifest.id.trim() : null),
  tab_project_search_slots: (it) => (it && typeof it === "object" && typeof it.id === "string" && it.id.trim() ? it.id.trim() : null),
  gh_my_repo_groups_v2: (it) => (typeof it === "string" && it.trim() ? it : null),
};

const RECORD_COLLECTION_KEYS = new Set<string>([
  "ghRepoRemarksV1",
  "gh_my_repo_groups_map_v2",
  "bookmarkFolderSizesV1",
  "msFavoriteSongs",
  "todoist_task_start_dates",
  "googleTodoistCalendarLinksV1",
  "todoist_reminder_v2",
  "ghSidebarTileOrderV1",
  "ghFolderRepoOrderV1",
  "ghFolderSizesV1",
  "biliEmbeddedPlaybackPositionsV1",
  "customShortcuts",
]);

function cloneVal<T>(v: T): T {
  if (v === undefined) return undefined as T;
  return JSON.parse(JSON.stringify(v));
}

function sameVal(a: unknown, b: unknown): boolean {
  if (a === undefined && b === undefined) return true;
  if (a === undefined || b === undefined) return false;
  return canonicalJson(a) === canonicalJson(b);
}

export function pruneTombstones(tombstones: TombstoneMap | undefined, now = Date.now()): TombstoneMap {
  if (!tombstones || typeof tombstones !== "object") return {};
  const cutoff = now - TOMBSTONE_TTL_MS;
  const out: TombstoneMap = {};
  for (const [col, entries] of Object.entries(tombstones)) {
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) continue;
    const clean: Record<string, number> = {};
    for (const [id, ts] of Object.entries(entries)) {
      if (typeof ts === "number" && Number.isFinite(ts) && ts >= cutoff) {
        clean[id] = ts;
      }
    }
    if (Object.keys(clean).length) out[col] = clean;
  }
  return out;
}

export function mergeTombstoneMaps(
  local: TombstoneMap | undefined,
  remote: TombstoneMap | undefined,
  now = Date.now()
): TombstoneMap {
  const merged: TombstoneMap = {};
  for (const src of [pruneTombstones(local, now), pruneTombstones(remote, now)]) {
    for (const [col, entries] of Object.entries(src)) {
      if (!merged[col]) merged[col] = {};
      for (const [id, ts] of Object.entries(entries)) {
        merged[col][id] = Math.max(merged[col][id] || 0, ts);
      }
    }
  }
  return merged;
}

function itemUpdatedAt(item: unknown): number {
  if (!item || typeof item !== "object") return 0;
  const rec = item as Record<string, unknown>;
  for (const field of ["updatedAt", "modifiedAt", "addedAt", "createdAt"]) {
    const val = rec[field];
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string") {
      const parsed = Date.parse(val);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return 0;
}

function mergeKeyedEntries(
  collectionKey: string,
  baseMap: Map<string, unknown>,
  locMap: Map<string, unknown>,
  remMap: Map<string, unknown>,
  tombstones: Record<string, number>,
  now: number,
  prefer: "local" | "remote",
  conflicts: SyncConflictItem[]
): { result: Map<string, unknown>; nextTombstones: Record<string, number> } {
  const allIds = new Set<string>([...baseMap.keys(), ...locMap.keys(), ...remMap.keys()]);
  const result = new Map<string, unknown>();
  const nextTombstones: Record<string, number> = { ...tombstones };

  for (const id of allIds) {
    const hasB = baseMap.has(id);
    const hasL = locMap.has(id);
    const hasR = remMap.has(id);
    const bVal = baseMap.get(id);
    const lVal = locMap.get(id);
    const rVal = remMap.get(id);
    const tombTs = nextTombstones[id] || 0;

    if (hasL && hasR) {
      delete nextTombstones[id];
      if (sameVal(lVal, rVal)) {
        result.set(id, cloneVal(lVal));
      } else if (hasB && sameVal(lVal, bVal)) {
        result.set(id, cloneVal(rVal));
      } else if (hasB && sameVal(rVal, bVal)) {
        result.set(id, cloneVal(lVal));
      } else {
        // Both modified differently (or added independently with same id)
        const lTs = itemUpdatedAt(lVal);
        const rTs = itemUpdatedAt(rVal);
        let winner = prefer === "remote" ? rVal : lVal;
        if (collectionKey !== 'officeDocumentsV1' && collectionKey !== 'unifiedTrashV1' && lTs > 0 && rTs > 0 && lTs !== rTs) {
          winner = rTs > lTs ? rVal : lVal;
        } else {
          conflicts.push({
            key: collectionKey,
            itemId: id,
            reason: "both-modified",
            localValue: lVal,
            remoteValue: rVal,
          });
        }
        result.set(id, cloneVal(winner));
      }
      continue;
    }

    if (hasL && !hasR) {
      if (hasB) {
        // Remote deleted this item since base.
        if (sameVal(lVal, bVal)) {
          nextTombstones[id] = Math.max(tombTs, now);
          continue;
        }
        // Local edited while remote deleted -> conflict, preserve local edit.
        conflicts.push({
          key: collectionKey,
          itemId: id,
          reason: "delete-vs-modify",
          localValue: lVal,
          remoteValue: undefined,
        });
        result.set(id, cloneVal(lVal));
      } else if (tombTs > 0 && tombTs > itemUpdatedAt(lVal)) {
        // Re-deleted by a newer remote tombstone (when base is missing/partial)
        continue;
      } else {
        // Newly added locally
        delete nextTombstones[id];
        result.set(id, cloneVal(lVal));
      }
      continue;
    }

    if (!hasL && hasR) {
      if (hasB) {
        // Local deleted this item since base.
        if (sameVal(rVal, bVal)) {
          nextTombstones[id] = Math.max(tombTs, now);
          continue;
        }
        // Remote edited while local deleted -> conflict, preserve remote edit.
        conflicts.push({
          key: collectionKey,
          itemId: id,
          reason: "delete-vs-modify",
          localValue: undefined,
          remoteValue: rVal,
        });
        result.set(id, cloneVal(rVal));
      } else if (tombTs > 0 && tombTs > itemUpdatedAt(rVal)) {
        continue;
      } else {
        // Newly added remotely
        delete nextTombstones[id];
        result.set(id, cloneVal(rVal));
      }
      continue;
    }

    // Deleted on both sides -> ensure tombstone recorded
    if (hasB) {
      nextTombstones[id] = Math.max(tombTs, now);
    }
  }

  return { result, nextTombstones };
}

function mergeArrayCollectionThreeWay(
  key: string,
  baseArr: unknown[],
  locArr: unknown[],
  remArr: unknown[],
  idOf: (item: any) => string | null,
  tombstones: Record<string, number>,
  now: number,
  prefer: "local" | "remote",
  conflicts: SyncConflictItem[]
): { value: unknown[]; nextTombstones: Record<string, number> } | null {
  const toMap = (arr: unknown[]): Map<string, unknown> | null => {
    const map = new Map<string, unknown>();
    for (const item of arr) {
      const id = idOf(item);
      if (!id) return null;
      map.set(id, item);
    }
    return map;
  };
  const bMap = toMap(baseArr);
  const lMap = toMap(locArr);
  const rMap = toMap(remArr);
  if (!bMap || !lMap || !rMap) return null;

  const { result, nextTombstones } = mergeKeyedEntries(
    key,
    bMap,
    lMap,
    rMap,
    tombstones,
    now,
    prefer,
    conflicts
  );

  // Preserve local ordering first, then append newly added remote items in remote order.
  const ordered: unknown[] = [];
  const emitted = new Set<string>();
  for (const item of locArr) {
    const id = idOf(item)!;
    if (result.has(id) && !emitted.has(id)) {
      ordered.push(result.get(id));
      emitted.add(id);
    }
  }
  for (const item of remArr) {
    const id = idOf(item)!;
    if (result.has(id) && !emitted.has(id)) {
      ordered.push(result.get(id));
      emitted.add(id);
    }
  }
  return { value: ordered, nextTombstones };
}

function mergeRecordCollectionThreeWay(
  key: string,
  baseObj: Record<string, unknown>,
  locObj: Record<string, unknown>,
  remObj: Record<string, unknown>,
  tombstones: Record<string, number>,
  now: number,
  prefer: "local" | "remote",
  conflicts: SyncConflictItem[]
): { value: Record<string, unknown>; nextTombstones: Record<string, number> } {
  const toMap = (obj: Record<string, unknown>) => new Map<string, unknown>(Object.entries(obj));
  const { result, nextTombstones } = mergeKeyedEntries(
    key,
    toMap(baseObj),
    toMap(locObj),
    toMap(remObj),
    tombstones,
    now,
    prefer,
    conflicts
  );
  return {
    value: Object.fromEntries(result.entries()),
    nextTombstones,
  };
}

function mergeStarAccountThreeWay(
  accKey: string,
  baseAcc: any,
  locAcc: any,
  remAcc: any,
  tombstones: TombstoneMap,
  now: number,
  prefer: "local" | "remote",
  conflicts: SyncConflictItem[]
): Record<string, unknown> {
  const bGroups = Array.isArray(baseAcc?.groups) ? baseAcc.groups : [];
  const lGroups = Array.isArray(locAcc?.groups) ? locAcc.groups : [];
  const rGroups = Array.isArray(remAcc?.groups) ? remAcc.groups : [];
  const groupRes = mergeArrayCollectionThreeWay(
    `ghLocalStarGroupsV1:${accKey}:groups`,
    bGroups,
    lGroups,
    rGroups,
    (g) => (g && typeof g === "object" && typeof g.id === "string" && g.id ? g.id : null),
    tombstones[`ghLocalStarGroupsV1:${accKey}:groups`] || {},
    now,
    prefer,
    conflicts
  );
  const mergedGroups = groupRes ? groupRes.value : (prefer === "remote" ? rGroups : lGroups);
  if (groupRes && Object.keys(groupRes.nextTombstones).length) {
    tombstones[`ghLocalStarGroupsV1:${accKey}:groups`] = groupRes.nextTombstones;
  } else {
    delete tombstones[`ghLocalStarGroupsV1:${accKey}:groups`];
  }

  const validGroupIds = new Set(mergedGroups.map((g: any) => g?.id).filter((id: unknown): id is string => typeof id === "string"));

  const bMem = baseAcc?.memberships && typeof baseAcc.memberships === "object" && !Array.isArray(baseAcc.memberships) ? baseAcc.memberships : {};
  const lMem = locAcc?.memberships && typeof locAcc.memberships === "object" && !Array.isArray(locAcc.memberships) ? locAcc.memberships : {};
  const rMem = remAcc?.memberships && typeof remAcc.memberships === "object" && !Array.isArray(remAcc.memberships) ? remAcc.memberships : {};
  const memRes = mergeRecordCollectionThreeWay(
    `ghLocalStarGroupsV1:${accKey}:memberships`,
    bMem,
    lMem,
    rMem,
    tombstones[`ghLocalStarGroupsV1:${accKey}:memberships`] || {},
    now,
    prefer,
    conflicts
  );
  if (Object.keys(memRes.nextTombstones).length) {
    tombstones[`ghLocalStarGroupsV1:${accKey}:memberships`] = memRes.nextTombstones;
  } else {
    delete tombstones[`ghLocalStarGroupsV1:${accKey}:memberships`];
  }
  const cleanedMemberships: Record<string, string[]> = {};
  for (const [repo, list] of Object.entries(memRes.value)) {
    if (!Array.isArray(list)) continue;
    const filtered = list.filter((gid) => typeof gid === "string" && validGroupIds.has(gid));
    if (filtered.length) cleanedMemberships[repo] = [...new Set(filtered)].sort();
  }

  const bSec = Array.isArray(baseAcc?.sections) ? baseAcc.sections : [];
  const lSec = Array.isArray(locAcc?.sections) ? locAcc.sections : [];
  const rSec = Array.isArray(remAcc?.sections) ? remAcc.sections : [];
  const secRes = mergeArrayCollectionThreeWay(
    `ghLocalStarGroupsV1:${accKey}:sections`,
    bSec,
    lSec,
    rSec,
    (s) => (typeof s === "string" && s.trim() ? s : null),
    tombstones[`ghLocalStarGroupsV1:${accKey}:sections`] || {},
    now,
    prefer,
    conflicts
  );
  const sections = secRes ? (secRes.value as string[]) : Array.from(new Set([...lSec, ...rSec]));
  if (secRes && Object.keys(secRes.nextTombstones).length) {
    tombstones[`ghLocalStarGroupsV1:${accKey}:sections`] = secRes.nextTombstones;
  } else {
    delete tombstones[`ghLocalStarGroupsV1:${accKey}:sections`];
  }

  const bActive = baseAcc?.activeSection;
  const lActive = locAcc?.activeSection;
  const rActive = remAcc?.activeSection;
  let activeSection = lActive === bActive ? rActive : (rActive === bActive ? lActive : (prefer === "remote" ? rActive : lActive));
  if (typeof activeSection !== "string" || (sections.length && !sections.includes(activeSection))) {
    activeSection = sections[0] || "默认";
  }

  const lCollapsed = Array.isArray(locAcc?.collapsedIds) ? locAcc.collapsedIds : [];
  const rCollapsed = Array.isArray(remAcc?.collapsedIds) ? remAcc.collapsedIds : [];
  const collapsedIds = [...new Set([...lCollapsed, ...rCollapsed].filter((id): id is string => typeof id === "string" && validGroupIds.has(id)))];
  const migratedSectionsV2 = Boolean(locAcc?.migratedSectionsV2 || remAcc?.migratedSectionsV2);

  const lDefaultName = typeof locAcc?.defaultFolderName === "string" ? locAcc.defaultFolderName.trim() : "";
  const rDefaultName = typeof remAcc?.defaultFolderName === "string" ? remAcc.defaultFolderName.trim() : "";
  const defaultFolderName = prefer === "remote" ? (rDefaultName || lDefaultName) : (lDefaultName || rDefaultName);

  if (migratedSectionsV2) {
    return {
      version: 1,
      owner: locAcc?.owner || remAcc?.owner || baseAcc?.owner,
      groups: mergedGroups,
      memberships: cleanedMemberships,
      ...(defaultFolderName ? { defaultFolderName } : {}),
      ...(collapsedIds.length ? { collapsedIds } : {}),
      migratedSectionsV2: true,
    };
  }

  return {
    version: 1,
    owner: locAcc?.owner || remAcc?.owner || baseAcc?.owner,
    groups: mergedGroups,
    memberships: cleanedMemberships,
    sections: sections.length ? sections : ["默认"],
    activeSection,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function isConnectionProtectedKey(key: string, local: Record<string, unknown>): boolean {
  for (const group of SYNC_CONNECTION_GROUPS) {
    if (group.includes(key) && group.some((gKey) => local[gKey] !== undefined && local[gKey] !== null && local[gKey] !== "")) {
      return true;
    }
  }
  return false;
}

/**
 * True 3-way merge using a shared aligned Base snapshot + Tombstone maps.
 * - Falls back to `mergeSyncSettings` if no base snapshot is available.
 * - Propagates deletions cleanly for both scalars and keyed collections.
 * - Reports exact field/item conflicts instead of silently clobbering or refusing unrelated changes.
 */
export function mergeThreeWay(
  base: Record<string, unknown> | null | undefined,
  local: Record<string, unknown> | null | undefined,
  remote: Record<string, unknown> | null | undefined,
  options: ThreeWayMergeOptions = {}
): ThreeWayMergeResult {
  const now = options.now ?? Date.now();
  const prefer = options.prefer ?? "local";
  const protectConnections = options.protectConnections ?? true;
  const loc = isPlainObject(local) ? local : {};
  const rem = isPlainObject(remote) ? remote : {};
  const nextTombstones = mergeTombstoneMaps(options.localTombstones, options.remoteTombstones, now);

  if (!base || !isPlainObject(base)) {
    const merged2 = mergeSyncSettings(loc, rem) as Record<string, unknown>;
    if (protectConnections) {
      for (const group of SYNC_CONNECTION_GROUPS) {
        if (!group.some((k) => loc[k] !== undefined && loc[k] !== null && loc[k] !== "")) continue;
        for (const k of group) {
          if (loc[k] !== undefined) merged2[k] = loc[k];
          else delete merged2[k];
        }
      }
    }
    return {
      merged: merged2,
      tombstones: nextTombstones,
      conflicts: [],
      changedKeys: Object.keys(merged2),
    };
  }

  const allKeys = new Set<string>([...Object.keys(base), ...Object.keys(loc), ...Object.keys(rem)]);
  const merged: Record<string, unknown> = {};
  const conflicts: SyncConflictItem[] = [];
  const changedKeys: string[] = [];

  for (const key of allKeys) {
    const bVal = base[key];
    const lVal = loc[key];
    const rVal = rem[key];

    if (protectConnections && isConnectionProtectedKey(key, loc)) {
      if (lVal !== undefined) merged[key] = cloneVal(lVal);
      if (!sameVal(lVal, rVal) && (rVal !== undefined || bVal !== undefined)) {
        if (SENSITIVE_SYNC_KEYS.has(key) || key === "ghUser" || key === "todoistActiveProjectIdV1") {
          conflicts.push({
            key,
            reason: "connection-mismatch",
          });
        }
      }
      continue;
    }

    if (sameVal(lVal, rVal)) {
      if (lVal !== undefined) merged[key] = cloneVal(lVal);
      continue;
    }

    if (sameVal(lVal, bVal)) {
      if (rVal !== undefined) merged[key] = cloneVal(rVal);
      changedKeys.push(key);
      continue;
    }

    if (sameVal(rVal, bVal)) {
      if (lVal !== undefined) merged[key] = cloneVal(lVal);
      changedKeys.push(key);
      continue;
    }

    // Both sides changed relative to base -> try structural 3-way merge!
    if (key === "ghLocalStarGroupsV1" && (isPlainObject(bVal) || bVal === undefined) && (isPlainObject(lVal) || lVal === undefined) && (isPlainObject(rVal) || rVal === undefined)) {
      const bStars = isPlainObject(bVal) ? bVal : {};
      const lStars = isPlainObject(lVal) ? lVal : {};
      const rStars = isPlainObject(rVal) ? rVal : {};
      const accounts = new Set([...Object.keys(bStars), ...Object.keys(lStars), ...Object.keys(rStars)]);
      const mergedStars: Record<string, unknown> = {};
      for (const acc of accounts) {
        const ba = bStars[acc], la = lStars[acc], ra = rStars[acc];
        if (la && ra) {
          mergedStars[acc] = mergeStarAccountThreeWay(acc, ba, la, ra, nextTombstones, now, prefer, conflicts);
        } else if (la && !ra) {
          if (ba && sameVal(la, ba)) continue; // deleted remotely
          if (ba) conflicts.push({ key, itemId: acc, reason: "delete-vs-modify", localValue: la });
          mergedStars[acc] = cloneVal(la);
        } else if (!la && ra) {
          if (ba && sameVal(ra, ba)) continue; // deleted locally
          if (ba) conflicts.push({ key, itemId: acc, reason: "delete-vs-modify", remoteValue: ra });
          mergedStars[acc] = cloneVal(ra);
        }
      }
      if (Object.keys(mergedStars).length) merged[key] = mergedStars;
      changedKeys.push(key);
      continue;
    }

    const idExtractor = ARRAY_COLLECTION_ID_EXTRACTORS[key];
    if (idExtractor && (Array.isArray(bVal) || bVal === undefined) && (Array.isArray(lVal) || lVal === undefined) && (Array.isArray(rVal) || rVal === undefined)) {
      const mergedArray = mergeArrayCollectionThreeWay(
        key,
        Array.isArray(bVal) ? bVal : [],
        Array.isArray(lVal) ? lVal : [],
        Array.isArray(rVal) ? rVal : [],
        idExtractor,
        nextTombstones[key] || {},
        now,
        prefer,
        conflicts
      );
      if (mergedArray) {
        merged[key] = mergedArray.value;
        if (Object.keys(mergedArray.nextTombstones).length) {
          nextTombstones[key] = mergedArray.nextTombstones;
        } else {
          delete nextTombstones[key];
        }
        changedKeys.push(key);
        continue;
      }
    }

    if (RECORD_COLLECTION_KEYS.has(key) && (isPlainObject(bVal) || bVal === undefined) && (isPlainObject(lVal) || lVal === undefined) && (isPlainObject(rVal) || rVal === undefined)) {
      const recRes = mergeRecordCollectionThreeWay(
        key,
        isPlainObject(bVal) ? bVal : {},
        isPlainObject(lVal) ? lVal : {},
        isPlainObject(rVal) ? rVal : {},
        nextTombstones[key] || {},
        now,
        prefer,
        conflicts
      );
      merged[key] = recRes.value;
      if (Object.keys(recRes.nextTombstones).length) {
        nextTombstones[key] = recRes.nextTombstones;
      } else {
        delete nextTombstones[key];
      }
      changedKeys.push(key);
      continue;
    }

    // Scalar or opaque object changed on both sides
    const isDeleteVsModify = (lVal === undefined && rVal !== undefined) || (rVal === undefined && lVal !== undefined);
    conflicts.push({
      key,
      reason: isDeleteVsModify ? "delete-vs-modify" : "both-modified",
      localValue: SENSITIVE_SYNC_KEYS.has(key) ? undefined : lVal,
      remoteValue: SENSITIVE_SYNC_KEYS.has(key) ? undefined : rVal,
    });
    const chosen = prefer === "remote" ? rVal : lVal;
    if (chosen !== undefined) merged[key] = cloneVal(chosen);
    changedKeys.push(key);
  }

  return {
    merged,
    tombstones: pruneTombstones(nextTombstones, now),
    conflicts,
    changedKeys,
  };
}

/**
 * Computes deletion tombstones when only local changed relative to base
 * (e.g. local deleted an item while remote remained equal to base).
 */
export function extractDeletionTombstones(
  base: Record<string, unknown> | null | undefined,
  local: Record<string, unknown> | null | undefined,
  existingTombstones?: TombstoneMap,
  now = Date.now()
): TombstoneMap {
  let next = pruneTombstones(existingTombstones, now);
  if (!isPlainObject(base) || !isPlainObject(local)) return next;

  for (const [key, bVal] of Object.entries(base)) {
    const lVal = local[key];
    if (sameVal(bVal, lVal)) continue;

    if (key === "ghLocalStarGroupsV1" && isPlainObject(bVal)) {
      const lStars = isPlainObject(lVal) ? lVal : {};
      for (const [acc, bAcc] of Object.entries(bVal)) {
        const lAcc = lStars[acc] as any;
        const bAccObj = bAcc as any;
        if (!bAccObj || typeof bAccObj !== "object") continue;
        if (!lAcc || typeof lAcc !== "object") continue;
        const bGroups = Array.isArray(bAccObj.groups) ? bAccObj.groups : [];
        const lGroupIds = new Set((Array.isArray(lAcc.groups) ? lAcc.groups : []).map((g: any) => g?.id).filter(Boolean));
        for (const g of bGroups) {
          if (g?.id && !lGroupIds.has(g.id)) {
            const col = `ghLocalStarGroupsV1:${acc}:groups`;
            next[col] = { ...(next[col] || {}), [String(g.id)]: now };
          }
        }
        const bMem = isPlainObject(bAccObj.memberships) ? bAccObj.memberships : {};
        const lMem = isPlainObject(lAcc.memberships) ? lAcc.memberships : {};
        for (const repo of Object.keys(bMem)) {
          if (!Object.hasOwn(lMem, repo) || (Array.isArray(lMem[repo]) && lMem[repo].length === 0)) {
            const col = `ghLocalStarGroupsV1:${acc}:memberships`;
            next[col] = { ...(next[col] || {}), [repo]: now };
          }
        }
      }
      continue;
    }

    const idExtractor = ARRAY_COLLECTION_ID_EXTRACTORS[key];
    if (idExtractor && Array.isArray(bVal)) {
      const lArr = Array.isArray(lVal) ? lVal : [];
      const lIds = new Set(lArr.map((it) => idExtractor(it)).filter((id): id is string => Boolean(id)));
      for (const item of bVal) {
        const id = idExtractor(item);
        if (id && !lIds.has(id)) {
          next[key] = { ...(next[key] || {}), [id]: now };
        }
      }
      continue;
    }

    if (RECORD_COLLECTION_KEYS.has(key) && isPlainObject(bVal)) {
      const lObj = isPlainObject(lVal) ? lVal : {};
      for (const k of Object.keys(bVal)) {
        if (!Object.hasOwn(lObj, k)) {
          next[key] = { ...(next[key] || {}), [k]: now };
        }
      }
    }
  }

  return pruneTombstones(next, now);
}
