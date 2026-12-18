import { moduleIcons } from '../../sdk/ui/module-icons';
import { reactive } from 'vue';
import type { DockModuleDefinition } from '../../modules/registry';
import { pluginMarketController } from '../../modules/market-store';

export const DIAGNOSTICS_PREFS_KEY = 'diagnosticsPrefsV1';

export const diagnosticsState = reactive({
  visible: false,
});

export const diagnosticsDockModule = {
  schemaVersion: 1,
  id: 'diagnostics',
  title: '开发者诊断',
  rootId: 'vue-diagnostics-root',
  icon: moduleIcons.diagnostics,
  settingsKeys: [DIAGNOSTICS_PREFS_KEY],
  capabilities: ['ui:diagnostics', 'runtime:inspect', 'storage:cache-prune'],
  loadView: () => import('./DiagnosticsDialog.vue').then((m) => m.default),
  lifecycle: {
    isVisible: () => diagnosticsState.visible,
    canOpen: () => pluginMarketController.isInstalled('diagnostics'),
    open: () => {
      if (pluginMarketController.isInstalled('diagnostics')) {
        diagnosticsState.visible = true;
      }
    },
    hide: () => {
      diagnosticsState.visible = false;
    },
  },
} satisfies DockModuleDefinition;
