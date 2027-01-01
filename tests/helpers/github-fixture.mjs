import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { computed, reactive, shallowReactive, readonly } from 'vue';

const root = fileURLToPath(new URL('../../', import.meta.url));
let sequence = 0;

export function isolateGitHubGlobals(t, onFetch) {
  const saved = ['chrome', 'fetch', 'navigator', 'crypto'].map(key =>
    [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  globalThis.fetch = async () => {
    onFetch?.();
    throw Error('Network forbidden in GitHub fixtures');
  };
}

// 独立的模块实例和 Vue 运行时：测试中的 computed 必须跟踪同一个响应式对象。
export async function loadGitHubFixture(t, hooks, exports, overrides) {
  const key = '__tabGitHubFixture' + ++sequence;
  globalThis[key] = { hooks, vue: { computed, reactive, shallowReactive, readonly } };
  t.after(() => { delete globalThis[key]; });
  const mocks = {
    vue: `export const { computed, reactive, shallowReactive, readonly } = globalThis.${key}.vue;`,
    '../github/folders': `export const githubFolderController = { update() {}, setActions() {} };`,
    '../github/hero': `export const githubHeroController = { update() {}, setActions() {} };`,
    '../github/repositories': `export const githubRepositoryController = { update() {}, setActions() {} };`,
    '../github/batch-bar': `export const githubBatchBarController = { update() {}, setActions() {} };`,
    '../github/repo-detail-store': `export const githubRepoDetailController = { open() {} };`,
    './storage-cache.service': `export const storageCache = { async get() { return null; }, async set() {} };`,
    '../github/ai-job': `export const githubAiJob = { run() {}, cancel() {} };`,
    '../github/repository-drag': `export const REPOSITORY_DRAG_TYPE = 'application/x-gh-repo';`,
    '../github/ai-request': `export const readAiReadme = async () => ''; export const requestGitHubAi = async () => ''; export const parseGitHubAiOutput = () => ({});`,
    '../core/app-dialog.store': `export const appDialog = { prompt: async () => '', confirm: async () => true, alert: async () => {} };`,
    '../github/api-client': `export const createGitHubReadHeaders = () => ({}); export class GitHubReadError extends Error {}`,
    '../github/remark-storage': `export const GH_REMARKS_KEY = 'fixture-remarks'; export const patchRemark = async () => {}; export const readRemarks = async () => ({}); export const isRemarkStorageBusy = () => false;`,
    '../github/store': `export const githubStatusController = { update() {} };`,
    '../github/star-request': `export const inspectGitHubStar = async () => false; export const submitGitHubStar = async () => ({ ok: true });`,
    ...overrides(`globalThis.${key}.hooks`)
  };
  const result = await build({
    stdin: { contents: `export { GitHubService, gitHubService } from './src/services/github.service.ts';\n${exports}`,
      resolveDir: root, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', target: 'node20', write: false,
    external: ['vue', 'node:*'],
    plugins: [{
      name: 'github-fixture',
      setup(b) {
        b.onResolve({ filter: /.*/ }, args => Object.hasOwn(mocks, args.path) ? { path: args.path, namespace: 'mock' } : null);
        b.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: mocks[args.path], loader: 'js' }));
      }
    }]
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}
