
export type Memberships = Record<string, string[]>;
export function snapshotMemberships(source: Memberships, names: readonly string[]): Memberships {
  return Object.fromEntries([...new Set(names.map(name=>name.toLowerCase()))].map(name=>[name,[...(source[name] || [])].sort()]));
}
export function restoreUnchangedMemberships(current: Memberships, before: Memberships, after: Memberships, validGroups: ReadonlySet<string>): number {
  let restored = 0;
  for (const [name, oldIds] of Object.entries(before)) {
    const nextIds = after[name] || [];
    if (JSON.stringify(oldIds) === JSON.stringify(nextIds)) continue;
    if (JSON.stringify([...(current[name] || [])].sort()) !== JSON.stringify(nextIds)) continue;
    if (oldIds.some(id=>!validGroups.has(id))) continue;
    if (oldIds.length) current[name] = [...oldIds];
    else delete current[name];
    restored++;
  }
  return restored;
}
