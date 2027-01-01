import type { GitHubService } from '../services/github.service';
import type { GitHubFolderController } from './folders';
import type { GitHubHeroController } from './hero';
import type { GitHubRepositoryController } from './repositories';
import type { GitHubBatchBarController } from './batch-bar';
import type { githubRepoDetailController } from './repo-detail-store';

type WorkspaceService = Pick<GitHubService,
  'selectFolder' | 'deleteFolder' | 'dropRepositoryIntoFolder' | 'promptCreateFolder' |
  'refreshRepositories' | 'analyzeAllWithAi' | 'toggleBatchMode' | 'findRepository' |
  'toggleSelectRepo' | 'setRepoSelection' | 'resetLocalSearch' | 'changePage' |
  'startRepositoryDrag' | 'toggleSelectAllCurrentView' | 'batchToggleUsed' |
  'batchAnalyzeWithAi' | 'batchUnstar' | 'loadLists'>;

interface WorkspaceControllers {
  folders: Pick<GitHubFolderController, 'setActions'>;
  hero: Pick<GitHubHeroController, 'setActions'>;
  repositories: Pick<GitHubRepositoryController, 'setActions'>;
  batch: Pick<GitHubBatchBarController, 'setActions'>;
  detail: Pick<typeof githubRepoDetailController, 'open'>;
}

// UI 事件映射与浏览器订阅留在工作区适配层，不混入请求、缓存和写入状态机。
export function bindGitHubWorkspaceActions(
  service: WorkspaceService,
  controllers: WorkspaceControllers,
  events: Pick<EventTarget, 'addEventListener'> | undefined = typeof window === 'undefined' ? undefined : window
): void {
  controllers.folders.setActions({
    select: title => service.selectFolder(title),
    delete: title => service.deleteFolder(title),
    dropRepository: (fullName, title) => service.dropRepositoryIntoFolder(fullName, title)
  });
  controllers.hero.setActions({
    createFolder: () => service.promptCreateFolder(),
    refresh: () => service.refreshRepositories(),
    analyzeAll: () => service.analyzeAllWithAi(),
    toggleBatch: () => service.toggleBatchMode()
  });
  controllers.repositories.setActions({
    openDetail: fullName => {
      const repo = service.findRepository(fullName);
      if (repo) controllers.detail.open(repo.full_name, undefined, repo);
      else controllers.detail.open(fullName);
    },
    removeUsed: () => {},
    toggleSelection: fullName => service.toggleSelectRepo(fullName),
    setSelection: (fullName, selected) => service.setRepoSelection(fullName, selected),
    resetSearch: () => service.resetLocalSearch(),
    changePage: page => service.changePage(page),
    startDrag: (fullName, event) => service.startRepositoryDrag(fullName, event)
  });
  controllers.batch.setActions({
    toggleSelectAll: () => service.toggleSelectAllCurrentView(),
    toggleUsed: () => service.batchToggleUsed(),
    analyzeAi: () => service.batchAnalyzeWithAi(),
    unstar: () => service.batchUnstar()
  });
  // 与应用单例同寿命；不在每次打开工作区时重复绑定。
  events?.addEventListener('logicweaver:sync-restored', event => {
    const detail = (event as CustomEvent<unknown>).detail;
    if (detail && typeof detail === 'object' &&
        (('ghLocalStarGroupsV1' in detail && detail.ghLocalStarGroupsV1) || ('ghUser' in detail && detail.ghUser))) {
      void service.loadLists();
    }
  });
}

export function openRepositoryOnGitHub(
  fullName: string,
  browser: Pick<Window, 'open'> | undefined = typeof window === 'undefined' ? undefined : window
): boolean {
  if (!browser) return false;
  browser.open(`https://github.com/${fullName.split('/').map(encodeURIComponent).join('/')}`, '_blank', 'noopener,noreferrer');
  return true;
}
