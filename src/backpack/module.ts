import type { DockModuleDefinition } from "../modules/registry";
import { backpackModuleState } from "./module-state";

export const backpackDockModule = {
  schemaVersion: 1,
  id: "backpack",
  title: "资料库",
  icon: "assets/nav-folder.svg",
  emoji: "📁",
  dockBefore: "music",
  rootId: "vue-backpack-dialog-root",
  settingsKeys: [],
  capabilities: ["view:retained", "library:prompts-articles-images"],
  loadView: () => import("./BackpackDialog.vue").then((m) => m.default),
  lifecycle: {
    isVisible: () => backpackModuleState.visible,
    open: () => {
      backpackModuleState.visible = true;
    },
    hide: () => {
      backpackModuleState.visible = false;
    },
  },
} satisfies DockModuleDefinition;
