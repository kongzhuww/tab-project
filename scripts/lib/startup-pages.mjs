// 两个浏览器探针共用真实入口。等待挂载，避免把 HTML 中的加载占位视为应用就绪。
export const pages = [
  ['newtab', '#mac-dock'],
  ['options', '#vue-options-root[data-v-app]'],
  ['bilibili', '#vue-bili-favorites-root[data-v-app]'],
  ['sidepanel', '#vue-sidepanel-root[data-v-app]'],
  ['todoist-embedded', '#todoist-embedded-root[data-v-app]'],
  ['newtab-search', '#vue-search-launcher-root[data-v-app]']
].map(([name, selector]) => ({ name, ready: `Boolean(document.querySelector('${selector}'))` }));

export const copyItems = ['generated', 'assets', ...pages.map(page => page.name + '.html')];
