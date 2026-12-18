import { moduleIcons } from '../../sdk/ui/module-icons';
import type { DockModuleDefinition } from '../../modules/registry';
import { pluginMarketController } from '../../modules/market-store';
import { OFFICE_DOCUMENTS_KEY } from '../../office/schema';
import { officeModuleState } from './module-state';

export const officeDockModule = {
  schemaVersion: 1, id: 'office', title: '表格编辑器（实验性）', icon: moduleIcons.office,
  rootId: 'vue-office-root', settingsKeys: [OFFICE_DOCUMENTS_KEY],
  capabilities: ['storage:own-keys', 'worker:compute', 'spreadsheet:local-edit', 'csv:import-export', 'snapshot:backup', 'sync:registered'],
  loadView: () => import('./OfficeWindow.vue').then(module => module.default),
  lifecycle: {
    isVisible: () => officeModuleState.visible,
    canOpen: () => pluginMarketController.isInstalled('office'),
    open: () => { if (pluginMarketController.isInstalled('office')) officeModuleState.visible = true; },
    hide: () => { officeModuleState.visible = false; },
    canUnmount: () => !officeModuleState.dirty && !officeModuleState.saving && !officeModuleState.loading,
    unmountBlockedMessage: '表格正在加载或仍有未保存草稿，暂不能退出/重载；请先保存，或在表格工具栏导出 JSON/另存副本。隐藏窗口不会丢弃草稿。'
  }
} satisfies DockModuleDefinition;
