import { canonicalJson, isPortableStarGroupKey, STAR_GROUP_BACKUP_SUFFIX } from './sync-schema';

export type GitHubDiffCategory = 'groups' | 'memberships' | 'order' | 'other';
export interface GitHubDiffRow {
  id: string;
  category: GitHubDiffCategory;
  title: string;
  state: 'local-only' | 'remote-only' | 'different';
  local: string[];
  remote: string[];
}
export interface GitHubSyncPreview {
  rows: GitHubDiffRow[];
  localOnly: number;
  remoteOnly: number;
  different: number;
}
interface Entry { category: GitHubDiffCategory; title: string; lines: string[]; signature: string }
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
const text = (value: unknown, fallback: string) => typeof value === 'string' && value ? value : fallback;
const accountLabel = (owner: string) => owner.startsWith('github-id:') ? '' : owner;
const withAccount = (owner: string, title: string) => {
  const label = accountLabel(owner);
  return label ? `${label} · ${title}` : title;
};

export function splitGitHubOrderScope(suffix: string, owners: readonly string[] = []): { owner: string; folder: string } {
  const owner = [...owners].sort((a, b) => b.length - a.length).find(owner => suffix.startsWith(`${owner}:`))
    || suffix.match(/^github-id:[^:]+/)?.[0] || suffix.split(':')[0];
  return { owner, folder: suffix.slice(owner.length).replace(/^:/, '') };
}

// A read-only projection of the existing portable snapshot. No storage, network,
// mutations, merge decisions or credential values belong in this module.
function project(settings: Record<string, unknown>): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  const put = (id: string, category: GitHubDiffCategory, title: string, lines: string[], value: unknown) => {
    entries.set(id, { category, title, lines, signature: canonicalJson(value) });
  };
  const groupNames = new Map<string, Map<string, string>>();
  for (const [key, raw] of Object.entries(record(settings.ghLocalStarGroupsV1))) {
    if (!isPortableStarGroupKey(key)) continue;
    const owner = key.slice('ghLocalStarGroupsV1:'.length);
    const data = record(raw);
    const groups = Array.isArray(data.groups) ? data.groups.map(record) : [];
    const names = new Map(groups.map(g => [text(g.id, ''), text(g.name, '未命名分组')]));
    const byId = new Map(groups.map(g => [text(g.id, ''), g]));
    groupNames.set(owner, names);
    const name = (id: string) => names.get(id) || `未识别分组（${id}）`;
    const groupPath = (id: string) => {
      const parts: string[] = [], seen = new Set<string>();
      let cursor = id;
      while (cursor && !seen.has(cursor)) {
        seen.add(cursor);
        parts.unshift(name(cursor));
        cursor = text(byId.get(cursor)?.parentId, '');
      }
      return parts.join(' / ');
    };
    for (const group of groups) {
      const id = text(group.id, '');
      if (!id) continue;
      const parent = text(group.parentId, '');
      put(JSON.stringify(['star-group', owner, id]), 'groups', withAccount(owner, `分组：${groupPath(id)}`), [
        text(group.name, '未命名分组'),
        `上级：${parent ? name(parent) : '顶层'}`,
        group.kind === 'container' ? '类型：目录' : '类型：收藏分组',
        ...(group.pinned ? ['已置顶'] : []),
      ], group);
    }
    put(JSON.stringify(['star-order', owner]), 'order', withAccount(owner, 'Star 分组顺序'),
      groups.map((g, i) => `${i + 1}. ${text(g.name, '未命名分组')}`), groups.map(g => g.id));
    for (const [repo, ids] of Object.entries(record(data.memberships))) {
      const sorted = [...new Set(strings(ids))].sort();
      put(JSON.stringify(['star-member', owner, repo]), 'memberships', withAccount(owner, `仓库：${repo}`),
        sorted.length ? sorted.map(name) : ['未分组'], sorted);
    }
    const { groups: _groups, memberships: _memberships, ...preferences } = data;
    put(JSON.stringify(['star-preferences', owner]), 'other', withAccount(owner, 'Star 显示偏好'),
      ['包含默认目录、折叠状态等设置；不展示原始数据'], preferences);
  }

  const myGroups = strings(settings.gh_my_repo_groups_v2);
  for (const name of myGroups) put(JSON.stringify(['my-group', name]), 'groups', '我的仓库 · 分组', [name], name);
  if (settings.gh_my_repo_groups_v2 !== undefined) {
    put('my-group-order', 'order', '我的仓库 · 分组顺序', myGroups.map((v, i) => `${i + 1}. ${v}`), myGroups);
  }
  for (const [repo, raw] of Object.entries(record(settings.gh_my_repo_groups_map_v2))) {
    const groups = [...new Set(strings(raw))].sort();
    put(JSON.stringify(['my-member', repo]), 'memberships', `我的仓库 · ${repo}`, groups.length ? groups : ['未分组'], groups);
  }

  for (const [prefix, label] of [
    ['ghSidebarTileOrderV1', '侧栏排列'], ['ghFolderRepoOrderV1', '组内仓库排列'],
  ] as const) {
    for (const [key, raw] of Object.entries(record(settings[prefix]))) {
      const suffix = key.startsWith(`${prefix}:`) ? key.slice(prefix.length + 1) : key;
      const { owner, folder } = splitGitHubOrderScope(suffix, [...groupNames.keys()]);
      if (owner.endsWith(STAR_GROUP_BACKUP_SUFFIX)) continue;
      const names = groupNames.get(owner);
      const displayId = (id: string) => names?.get(id) || names?.get(id.replace(/^(folder|list):/, '')) || id.replace(/^repo:/, '').replace(/^default$/, '默认');
      const order = strings(raw);
      put(JSON.stringify([prefix, key]), 'order', withAccount(owner, `${label} · ${displayId(folder || 'default')}`),
        order.map((id, i) => `${i + 1}. ${displayId(id)}`), raw);
    }
  }

  for (const [key, label] of [
    ['ghRepoRemarksV1', '仓库备注'], ['ghFolderSizesV1', '文件夹卡片大小'],
  ] as const) {
    for (const [id, value] of Object.entries(record(settings[key]))) {
      put(JSON.stringify([key, id]), 'other', `${label} · ${id}`, ['已保存内容（首版仅提示差异）'], value);
    }
  }
  if (settings.ghArchifyWebhookUrl !== undefined) {
    // Never display a URL: webhook paths and query strings can contain secrets.
    put('webhook', 'other', 'Archify Webhook', [settings.ghArchifyWebhookUrl ? '已配置（地址隐藏）' : '未配置'], settings.ghArchifyWebhookUrl);
  }
  return entries;
}

export function buildGitHubSyncPreview(
  localSettings: Record<string, unknown> | null | undefined,
  remoteSettings: Record<string, unknown> | null | undefined,
): GitHubSyncPreview {
  const local = project(localSettings || {});
  const remote = project(remoteSettings || {});
  const rows: GitHubDiffRow[] = [];
  for (const id of new Set([...local.keys(), ...remote.keys()])) {
    const l = local.get(id), r = remote.get(id);
    if (l && r && l.signature === r.signature) continue;
    const entry = l || r!;
    rows.push({
      id, category: entry.category, title: entry.title,
      state: !r ? 'local-only' : !l ? 'remote-only' : 'different',
      local: l?.lines || [], remote: r?.lines || [],
    });
  }
  return {
    rows,
    localOnly: rows.filter(row => row.state === 'local-only').length,
    remoteOnly: rows.filter(row => row.state === 'remote-only').length,
    different: rows.filter(row => row.state === 'different').length,
  };
}
