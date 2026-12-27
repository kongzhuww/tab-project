import { pathKey } from './workspace-path';
import { computed, onBeforeUnmount, ref } from 'vue';
import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { checkNativeDir, pickNativeDir } from '../services/native-bridge.service';
import type { NativeConversation } from './use-native-agent';

// 本机偏好，不进入同步、模型提示词或项目文件。会话归属沿用已有的 cwd。
const KEY = 'nativeWorkspacePathsV1';
const limit = 12;

export { pathKey } from './workspace-path';

export function workspaceName(path: string) {
  return path.split(/[\\/]/).filter(Boolean).at(-1) || path || '未关联目录';
}

export function groupWorkspaces(chats: readonly NativeConversation[]) {
  const groups = new Map<string, { key: string; path: string; chats: NativeConversation[] }>();
  for (const chat of chats) {
    const path = chat.cwd || '';
    const key = pathKey(path);
    if (!groups.has(key)) groups.set(key, { key, path, chats: [] });
    groups.get(key)!.chats.push(chat);
  }
  return [...groups.values()];
}

function paths(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  return values.filter((v): v is string => {
    if (typeof v !== 'string' || !v || seen.has(pathKey(v))) return false;
    seen.add(pathKey(v));
    return true;
  }).slice(0, limit);
}

export function useNativeWorkspaces() {
  const pinned = ref<string[]>([]);
  const recent = ref<string[]>([]);
  const busy = ref(false);
  const error = ref('');
  let revision = 0;
  onBeforeUnmount(() => { revision++; });
  const unpinned = computed(() => recent.value.filter(path => !isPinned(path)));
  function isPinned(path: string) { return pinned.value.some(p => pathKey(p) === pathKey(path)); }

  async function load() {
    const version = ++revision;
    error.value = '';
    if (!hasExtensionLocalStorage()) return;
    try {
      const saved = (await readExtensionStorage(KEY))[KEY] as { pinned?: unknown; recent?: unknown } | undefined;
      if (version !== revision) return;
      pinned.value = paths(saved?.pinned);
      recent.value = paths(saved?.recent);
    } catch { error.value = '无法读取最近目录。'; }
  }

  async function save(nextPinned: string[], nextRecent: string[]) {
    if (hasExtensionLocalStorage()) await writeExtensionStorage({ [KEY]: { pinned: nextPinned, recent: nextRecent } });
    pinned.value = nextPinned;
    recent.value = nextRecent;
  }

  async function togglePin(path: string) {
    if (busy.value || !path) return;
    const removing = isPinned(path);
    if (!removing && pinned.value.length >= limit) { error.value = `最多固定 ${limit} 个目录。`; return; }
    revision++;
    busy.value = true;
    error.value = '';
    try {
      const next = removing ? pinned.value.filter(p => pathKey(p) !== pathKey(path)) : [path, ...pinned.value];
      await save(next, [...recent.value]);
    } catch { error.value = '无法保存固定目录。'; }
    finally { busy.value = false; }
  }

  async function select(raw?: string) {
    if (busy.value) return;
    const version = ++revision;
    busy.value = true;
    error.value = '';
    try {
      const input = raw?.trim().replace(/^"(.*)"$/, '$1');
      if (input !== undefined && !/^(?:[a-z]:[\\/]|\\\\|\/|~(?:[\\/]|$))/i.test(input)) {
        error.value = '请输入绝对路径，例如 D:\\Projects\\demo。';
        return;
      }
      const cwd = input === undefined ? await pickNativeDir() : await checkNativeDir(input);
      if (!cwd || version !== revision) return;
      await save([...pinned.value], paths([cwd, ...recent.value]));
      if (version === revision) return cwd;
    } catch (err) {
      if (version === revision) error.value = err instanceof Error ? err.message : '无法选择目录。';
    } finally { busy.value = false; }
  }
  function cancel() { revision++; error.value = ''; }
  return { pinned, recent: unpinned, busy, error, load, isPinned, togglePin, select, cancel };
}
