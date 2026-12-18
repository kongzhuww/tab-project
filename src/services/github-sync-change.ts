import { buildGitHubSyncPreview, splitGitHubOrderScope } from './github-sync-preview';
import { extractShardSettings } from './webdav-shards';

const object = (v: unknown): Record<string, any> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {};
const list = (v: unknown): string[] => Array.isArray(v) && v.every(x => typeof x === 'string') ? v : [];
const copy = <T>(v: T): T => structuredClone(v);
const requireValue = (ok: unknown, message: string): void => { if (!ok) throw new Error(message); };

export function gitHubChangeSubmitReason(id: string, state: string): string {
  if (state === 'remote-only') return '云端独有，请先下载；单条提交不执行删除';
  if (id.startsWith('["star-preferences",')) return '显示偏好暂不支持单条提交';
  return '';
}

/** Apply one named preview entry to a clone of the cloud snapshot, never to local storage. */
export function applyGitHubChange(local: Record<string, unknown>, remote: Record<string, unknown>, id: string) {
  const row = buildGitHubSyncPreview(local, remote).rows.find(row => row.id === id);
  requireValue(row, '差异已变化，请重新检查');
  const reason = gitHubChangeSubmitReason(id, row!.state);
  requireValue(!reason, reason);
  const source = extractShardSettings(local, 'github');
  const next = copy(extractShardSettings(remote, 'github'));
  const tombstoneTargets: { key: string; id: string; clear: boolean }[] = [];
  const target = id === 'my-group-order' ? ['my-group-order'] : id === 'webhook' ? ['webhook'] : JSON.parse(id) as string[];
  requireValue(Array.isArray(target) && target.every(v => typeof v === 'string'), '提交目标无效');
  const [kind, scope, item] = target;
  const stars = object(next.ghLocalStarGroupsV1);
  const ownerKey = `ghLocalStarGroupsV1:${scope}`;
  const localAccount = object(object(source.ghLocalStarGroupsV1)[ownerKey]);
  let account = object(stars[ownerKey]);
  const recordEntry = (field: string, key: string) => {
    const values = object(source[field]);
    requireValue(Object.hasOwn(values, key), '本机条目已不存在，请重新检查');
    next[field] = { ...object(next[field]), [key]: copy(values[key]) };
    tombstoneTargets.push({ key: field, id: key, clear: true });
  };
  if (kind.startsWith('star-')) {
    requireValue(Object.keys(localAccount).length, '本机分组账号已不存在');
    if (!Object.hasOwn(stars, ownerKey)) {
      requireValue(kind === 'star-group', '请先提交对应分组');
      account = { version: localAccount.version, owner: localAccount.owner, groups: [], memberships: {},
        ...(localAccount.migratedSectionsV2 ? { migratedSectionsV2: true } : {}) };
    }
    requireValue(Array.isArray(account.groups) && Array.isArray(localAccount.groups), '分组格式无效');
    next.ghLocalStarGroupsV1 = { ...stars, [ownerKey]: account };
    if (kind === 'star-group') {
      const selected = localAccount.groups.find((g: any) => g.id === item);
      requireValue(selected, '本机分组已不存在');
      const index = account.groups.findIndex((g: any) => g.id === item);
      if (index < 0) account.groups.push(copy(selected));
      else account.groups[index] = copy(selected);
      tombstoneTargets.push({ key: `ghLocalStarGroupsV1:${ownerKey}:groups`, id: item, clear: true });
    } else if (kind === 'star-member') {
      const membership = object(localAccount.memberships);
      requireValue(Object.hasOwn(membership, item) && Array.isArray(membership[item]), '仓库归属无效');
      account.memberships = { ...object(account.memberships), [item]: copy(membership[item]) };
      tombstoneTargets.push({ key: `ghLocalStarGroupsV1:${ownerKey}:memberships`, id: item, clear: membership[item].length > 0 });
    } else if (kind === 'star-order') {
      const order = localAccount.groups.map((g: any) => g.id);
      requireValue(order.length === account.groups.length && account.groups.every((g: any) => order.includes(g.id)), '两端分组不同，请先提交或下载分组，再提交排序');
      const byId = new Map(account.groups.map((g: any) => [g.id, g]));
      account.groups = order.map((key: string) => byId.get(key));
    } else throw new Error('此类型暂不支持单条提交');
    validateAccount(account);
  } else if (kind === 'my-group') {
    const groups = list(next.gh_my_repo_groups_v2);
    requireValue(list(source.gh_my_repo_groups_v2).includes(scope), '本机分组已不存在');
    next.gh_my_repo_groups_v2 = groups.includes(scope) ? groups : [...groups, scope];
    tombstoneTargets.push({ key: 'gh_my_repo_groups_v2', id: scope, clear: true });
  } else if (kind === 'my-group-order') {
    const localGroups = list(source.gh_my_repo_groups_v2), cloudGroups = list(next.gh_my_repo_groups_v2);
    requireValue(localGroups.length === cloudGroups.length && cloudGroups.every(g => localGroups.includes(g)), '两端分组不同，请先提交或下载分组，再提交排序');
    next.gh_my_repo_groups_v2 = copy(localGroups);
  } else if (kind === 'my-member') {
    recordEntry('gh_my_repo_groups_map_v2', scope);
    const groups = list(next.gh_my_repo_groups_v2);
    requireValue(list(object(next.gh_my_repo_groups_map_v2)[scope]).every(g => groups.includes(g)), '云端缺少关联分组，请先提交分组');
  } else if (kind === 'ghSidebarTileOrderV1' || kind === 'ghFolderRepoOrderV1') {
    // Saved layout order is a preference, not a repository/group creation request.
    // Keep cloud-only layout entries; do not erase their positions implicitly.
    const suffix = scope.startsWith(`${kind}:`) ? scope.slice(kind.length + 1) : scope;
    const owners = Object.keys(stars).map(key => key.replace(/^ghLocalStarGroupsV1:/, ''));
    const parsed = splitGitHubOrderScope(suffix, owners);
    const cloudAccount = object(stars[`ghLocalStarGroupsV1:${parsed.owner}`]);
    const cloudGroups = Array.isArray(cloudAccount.groups) ? cloudAccount.groups : [];
    if (kind === 'ghFolderRepoOrderV1') {
      requireValue(cloudGroups.some((group: any) => group.id === parsed.folder), '云端缺少对应分组，请先提交分组');
    }
    const requested = list(object(source[kind])[scope]);
    for (const value of requested) {
      if (/^(folder|list):/.test(value)) requireValue(cloudGroups.some((group: any) => group.id === value.replace(/^(folder|list):/, '')), '云端缺少排序关联分组，请先提交分组');
    }
    const existing = list(object(next[kind])[scope]);
    requireValue(existing.every(value => requested.includes(value)), '排序会移除云端独有条目，请先核对两端工作区');
    recordEntry(kind, scope);
  } else if (kind === 'ghRepoRemarksV1' || kind === 'ghFolderSizesV1') {
    recordEntry(kind, scope);
  } else if (kind === 'webhook') {
    requireValue(Object.hasOwn(source, 'ghArchifyWebhookUrl'), '本机配置已不存在');
    next.ghArchifyWebhookUrl = source.ghArchifyWebhookUrl;
  } else throw new Error('此类型暂不支持单条提交');
  return { settings: next, tombstoneTargets };
}

function validateAccount(account: Record<string, any>) {
  const groups = account.groups as Record<string, any>[];
  requireValue(groups.every(g => typeof g.id === 'string' && g.id && typeof g.name === 'string' && g.name.trim()), '分组格式无效，未提交');
  const byId = new Map(groups.map(g => [g.id, g]));
  requireValue(byId.size === groups.length && new Set(groups.map(g => g.name)).size === groups.length, '分组 ID 或名称重复，未提交');
  for (const group of groups) {
    const seen = new Set([group.id]);
    let parent = group.parentId;
    while (parent) {
      requireValue(byId.has(parent), '云端缺少上级分组，请先提交上级分组');
      requireValue(!seen.has(parent), '分组存在循环关系，未提交');
      seen.add(parent);
      parent = byId.get(parent)!.parentId;
    }
  }
  for (const membership of Object.values(object(account.memberships))) {
    requireValue(Array.isArray(membership) && membership.every(id => typeof id === 'string' && byId.has(id)), '云端缺少仓库关联分组，请先提交分组');
  }
}
