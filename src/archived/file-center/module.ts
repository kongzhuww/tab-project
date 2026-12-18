import { moduleIcons } from '../../sdk/ui/module-icons';
import { reactive } from 'vue';
import type { DockModuleDefinition } from '../../modules/registry';
import { pluginMarketController } from '../../modules/market-store';
import { FILE_REFERENCES_KEY } from '../../services/file-references';

export const fileCenterState = reactive({ visible: false, writing: false, commandRequest: 0, requestedView: 'files' as 'files' | 'trash' });
export const fileCenterModule = {
  schemaVersion: 1, id: 'file-center', title: '文件中心', rootId: 'vue-file-center-root', icon: moduleIcons.backpack,
  settingsKeys: [FILE_REFERENCES_KEY], capabilities: ['storage:own-keys', 'storage:shared-read', 'catalog:metadata', 'references:edit'],
  loadView: () => import('./FileCenter.vue').then(m => m.default),
  lifecycle: {
    isVisible: () => fileCenterState.visible,
    canOpen: () => pluginMarketController.isInstalled('file-center'),
    open: () => { if (pluginMarketController.isInstalled('file-center')) fileCenterState.visible = true; },
    hide: () => { fileCenterState.visible = false; },
    canUnmount: () => !fileCenterState.writing,
    unmountBlockedMessage: '文件中心正在写入，请稍后再退出。'
  }
} satisfies DockModuleDefinition;
