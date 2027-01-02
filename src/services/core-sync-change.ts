import { canonicalJson, SYNC_ALL_FIELD_LABELS } from './sync-schema';
import { extractShardSettings } from './webdav-shards';
import { isRecord } from './sync-payload';
import { isPageTransitionStyle, type PageTransitionStyle } from '../core/page-transition-style';
import { AVAILABLE_SHORTCUT_TOOLS, DEFAULT_TOOL_SHORTCUTS } from './shortcut-definitions';

export type CoreCategory = 'appearance' | 'dock' | 'navigation' | 'linked';
export interface CoreRow {
  category: CoreCategory; id: string; title: string; local: string[]; remote: string[];
  state: 'local-only' | 'remote-only' | 'different'; reason: string;
}
export interface CorePreview { rows: CoreRow[]; localOnly: number; remoteOnly: number; different: number }
const orderKey = 'logicweaver_dock_custom_order';
const installed = 'logicweaver_installed_dock_modules';
const tools = new Map(AVAILABLE_SHORTCUT_TOOLS.map(t => [t.id, t.label]));
const labels = new Map([...tools, ['github', 'GitHub'], ['bilibili', 'B 站'], ['bookmarks', '书签'], ['aihot', 'AI HOT'], ['ai', 'AI 助手']]);
const switches = new Set(['dockAutoHide','railAutoFold','showClock','showSearch','showWeather','showMotto','showHomePlayer','showHomeSiren','showHomeNews','showSites','showHomeGitHub','showQuickSearchWallpaper','showLeftNavigation','showNavBall','showBookmarkPanel','showBookmarkFoldersTop','showStartupAnimation','pageTransitionEnabled','showHomeMusicVisualizer','enableQuickSearch','autoOpenSideDrawerOnAiNav','showBili','showTodo']);
const choices: Record<string, Record<string,string>> = {
  theme: { light:'浅色', dark:'深色', lonetrail:'暖纸色', auto:'跟随系统', obsidian:'深邃黑' },
  app_language: { zh:'简体中文', en:'English' }, dockPosition: { left:'左侧', right:'右侧', bottom:'底部', top:'顶部' },
  homeSkin: { transparent:'透明', glass:'玻璃', solid:'实色' }, startupAnimationStyle: { rhinelab:'莱茵生命', endfield:'终末地', astra:'孤星 · Ad Astra' },
  pageTransitionStyle: { fade:'淡入', rise:'上浮', slide:'滑入', zoom:'缩放' } satisfies Record<PageTransitionStyle, string>,
};
const simple = new Set(['displaySize','city','windowFocusColor','lw_clock_font','lw_clock_color','lw_clock_tz','lw_side_font','lw_side_color','lw_bottom_font','lw_bottom_color','sitesTransparency','githubTransparency','weatherTransparency','newsTransparency','playerTransparency']);
const ids = (v: unknown): v is string[] => Array.isArray(v) && v.every(id => typeof id === 'string' && /^[\w.:-]{1,100}$/.test(id)) && new Set(v).size === v.length;
const record = (v: unknown) => isRecord(v) ? v : {};
const equal = (a: unknown,b: unknown) => a === b || (a !== undefined && b !== undefined && canonicalJson(a) === canonicalJson(b));
const linked = '关联布局或附件，请使用模块同步';
const shortcutKey = (v: string) => v.toLowerCase().replace(/^(cmd|command)\+/, 'meta+');
function reason(key: string, part: string, value: unknown, other: unknown, cloud: Record<string, unknown>): string {
  if (value === undefined) return '仅云端有记录，不执行删除';
  if (switches.has(key) && typeof value === 'boolean') return '';
  if (key === 'pageTransitionStyle') return isPageTransitionStyle(value) ? '' : linked;
  if (typeof value === 'string' && choices[key] && Object.hasOwn(choices[key],value)) return '';
  if (simple.has(key) && (typeof value === 'number' || typeof value === 'string' && value.length <= 100 && !/data:|:\/\//i.test(value))) return '';
  if (key === 'customShortcuts' && tools.has(part) && typeof value === 'string' && value.length <= 48) {
    if (['alt+space','ctrl+k','meta+k','ctrl+w','meta+w','alt+h','alt+w'].includes(shortcutKey(value))) return '浏览器或系统保留快捷键';
    const bindings = { ...DEFAULT_TOOL_SHORTCUTS, ...record(cloud.customShortcuts) };
    if (value && Object.entries(bindings).some(([id,v]) => id !== part && typeof v === 'string' && shortcutKey(v) === shortcutKey(value))) return '云端快捷键已被占用';
    return '';
  }
  if (key === orderKey && ['cards','tools'].includes(part) && ids(value) && value.length) {
    if (other !== undefined && (!ids(other) || other.length !== value.length || !other.every(id => value.includes(id)))) return '两端 Dock 项目不同，请先核对启用组件';
    if (cloud[installed] !== undefined && !ids(cloud[installed])) return linked;
    return '';
  }
  return linked;
}
function lines(key: string, value: unknown): string[] {
  if (value === undefined) return [];
  if (typeof value === 'boolean') return [value ? '开启' : '关闭'];
  if (key === 'bookmarkFolderSizesV1') {
    if (value === 'large') return ['大卡片'];
    if (value === 'small') return ['小卡片'];
    if (isRecord(value)) {
      const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b, 'zh-Hans-CN'));
      return entries.length
        ? entries.map(([path, size]) => `${path}：${size === 'large' ? '大卡片' : size === 'small' ? '小卡片' : String(size)}`)
        : ['默认尺寸（无自定义）'];
    }
  }
  if (key === 'searchIgnoredBookmarkFolders' && Array.isArray(value)) {
    const folders = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    return folders.length ? folders : ['未排除任何目录'];
  }
  if (key === 'tab_project_search_slots' && Array.isArray(value)) {
    const slotNames = value.map((item, idx) => {
      if (isRecord(item)) {
        const name = typeof item.name === 'string' ? item.name : typeof item.label === 'string' ? item.label : typeof item.title === 'string' ? item.title : '';
        const id = typeof item.id === 'string' ? item.id : '';
        return `${idx + 1}. ${name || id || '未命名搜索引擎'}`;
      }
      return `${idx + 1}. ${String(item)}`;
    });
    return slotNames.length ? slotNames : ['空列表'];
  }
  if (key === 'heroBackground') {
    if (typeof value === 'string') return [value.startsWith('data:') ? '自定义本地图片' : value || '默认壁纸'];
    if (isRecord(value)) {
      const title = typeof value.name === 'string' ? value.name : typeof value.title === 'string' ? value.title : '';
      const kind = typeof value.kind === 'string' ? value.kind : typeof value.type === 'string' ? value.type : '';
      return [title ? `${kind ? `${kind}：` : ''}${title}` : kind || '自定义壁纸'];
    }
  }
  if ((key === installed || key === orderKey || key === 'bottomOrder') && ids(value)) return value.length ? value.map((id,i) => `${i+1}. ${labels.get(id) || id}`) : ['空列表'];
  if (typeof value === 'string' && choices[key] && Object.hasOwn(choices[key], value)) return [choices[key][value]];
  if ((simple.has(key) || key === 'customShortcuts') && typeof value === 'string' && value.length <= 100 && !/data:|:\/\//i.test(value)) return [value || (key === 'customShortcuts' ? '未绑定' : '未设置')];
  if (typeof value === 'number') return [String(value)];
  return [Array.isArray(value) ? `共 ${value.length} 项` : isRecord(value) ? `共 ${Object.keys(value).length} 项` : '已设置（内容隐藏）'];
}
export function buildCorePreview(local: Record<string,unknown>, remote: Record<string,unknown>): CorePreview {
  const a = extractShardSettings(local,'core'), b = extractShardSettings(remote,'core');
  const rows: CoreRow[] = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (equal(a[key], b[key])) continue;
    const nested = key === 'customShortcuts' || key === orderKey || key === 'bookmarkFolderSizesV1';
    const left = record(a[key]), right = record(b[key]);
    const parts = nested ? [...new Set([...Object.keys(left), ...Object.keys(right)])] : [];
    for (const part of parts.length ? parts : [null]) {
      const l = part === null ? a[key] : Object.hasOwn(left, part) ? left[part] : undefined;
      const r = part === null ? b[key] : Object.hasOwn(right, part) ? right[part] : undefined;
      if (equal(l,r)) continue;
      let why = reason(key,part ?? '',l,r,b);
      if (key === orderKey && !equal(a[installed],b[installed])) why = '两端启用组件不同，请先核对 Dock';
      const category = key === orderKey || key === installed || key.startsWith('dock') ? 'dock' :
        ['customShortcuts','enableQuickSearch','tab_project_search_slots','autoOpenSideDrawerOnAiNav','showNavBall','showLeftNavigation'].includes(key) ? 'navigation' : why === linked ? 'linked' : 'appearance';
      const title = part === null
        ? SYNC_ALL_FIELD_LABELS[key] || key
        : key === orderKey
          ? `Dock · ${part === 'cards' ? '卡片排序' : part === 'tools' ? '工具排序' : '其他布局'}`
          : key === 'bookmarkFolderSizesV1'
            ? `书签文件夹卡片尺寸 · ${part}`
            : `快捷键 · ${labels.get(part) || part}`;
      rows.push({ id: JSON.stringify([key,part]), category, title, local: lines(key,l), remote: lines(key,r), reason: why,
        state: l === undefined ? 'remote-only' : r === undefined ? 'local-only' : 'different' });
    }
  }
  return { rows, localOnly: rows.filter(r=>r.state==='local-only').length, remoteOnly: rows.filter(r=>r.state==='remote-only').length, different: rows.filter(r=>r.state==='different').length };
}
export function applyCoreChange(local: Record<string,unknown>, remote: Record<string,unknown>, id: string) {
  const row = buildCorePreview(local, remote).rows.find(r => r.id === id);
  if (!row || row.reason) throw new Error(row?.reason || '差异已变化，请重新检查');
  const [key,part] = JSON.parse(row.id) as [string,string|null];
  const source = extractShardSettings(local,'core'), settings = extractShardSettings(remote,'core');
  settings[key] = part === null ? source[key] : { ...record(settings[key]), [part]: record(source[key])[part] };
  return { settings, tombstoneTargets: key === 'customShortcuts' && part ? [{ key, id: part, clear:true }] : [] };
}
