import { ref, readonly, reactive, onMounted, onUnmounted } from 'vue';
import type { TodoistColumnItem } from './task-list-store';
import { hasExtensionLocalStorage, readExtensionStorage, removeExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
declare const chrome: any;
export interface GitHubTaskTarget { projectId: string; sectionId: string; title: string }
const KEY = 'todoist_github_task_target_v1';
const selected = ref<GitHubTaskTarget | null>(null);
export const githubTaskTarget = readonly(selected);
export const githubTaskCreation = reactive({ saving: false });
function isValidTarget(value: any): value is GitHubTaskTarget {
  return Boolean(value && typeof value.projectId === 'string' && value.projectId && typeof value.sectionId === 'string' && value.sectionId && typeof value.title === 'string');
}
export function refreshGitHubTaskTarget() {
  const raw = localStorage.getItem(KEY);
  if (!raw) { selected.value = null; return; }
  const value = JSON.parse(raw);
  if (!isValidTarget(value)) throw new Error('GitHub任务区配置无效');
  selected.value = value;
}
export function useGitHubTaskTarget() {
  function refresh() { try { refreshGitHubTaskTarget(); } catch { selected.value = null; } }
  function changed(event: StorageEvent) { if (event.key === KEY || event.key === null) refresh(); }
  function onSynced(ev: any) {
    const val = ev?.detail?.[KEY];
    if (isValidTarget(val)) {
      try { localStorage.setItem(KEY, JSON.stringify(val)); } catch {}
      selected.value = val;
    }
  }
  refresh();
  if (hasExtensionLocalStorage()) {
    void readExtensionStorage([KEY]).then((res) => {
      if (isValidTarget(res?.[KEY])) {
        try { localStorage.setItem(KEY, JSON.stringify(res[KEY])); } catch {}
        selected.value = res[KEY] as GitHubTaskTarget;
      }
    }).catch(() => {});
  }
  onMounted(() => {
    window.addEventListener('storage', changed);
    window.addEventListener('logicweaver:sync-restored', onSynced);
  });
  onUnmounted(() => {
    window.removeEventListener('storage', changed);
    window.removeEventListener('logicweaver:sync-restored', onSynced);
  });
  return githubTaskTarget;
}
export function isGitHubTaskTarget(col: TodoistColumnItem) {
  return !!selected.value && selected.value.projectId === col.projectId && selected.value.sectionId === col.sectionId;
}
export function selectGitHubTaskTarget(col: TodoistColumnItem) {
  if (githubTaskCreation.saving) throw new Error('任务正在创建，暂不能切换任务区。');
  if (!col.projectId || !col.sectionId) throw new Error('请选择实际的Todoist分组。');
  const next = isGitHubTaskTarget(col) ? null : { projectId: col.projectId, sectionId: col.sectionId, title: col.title };
  if (next) {
    localStorage.setItem(KEY, JSON.stringify(next));
    if (hasExtensionLocalStorage()) void writeExtensionStorage({ [KEY]: next }).catch(() => {});
  } else {
    localStorage.removeItem(KEY);
    if (hasExtensionLocalStorage()) void removeExtensionStorage(KEY).catch(() => {});
  }
  selected.value = next;
}
