import { moduleIcons } from '../sdk/ui/module-icons';
import type { DockModuleDefinition } from "../modules/registry";
import { backpackModuleState } from "./module-state";
import { ARTICLES_STORAGE_KEY, ARTICLE_CATEGORIES_KEY, BACKPACK_CATEGORIES_KEY, BACKPACK_STORAGE_KEY } from "./constants";
import { ARTICLE_REVISION_KEY, PROMPT_REVISION_KEY } from "./revision-guard";

export const BACKPACK_MODULE_KEYS = [
  BACKPACK_STORAGE_KEY,
  BACKPACK_CATEGORIES_KEY,
  PROMPT_REVISION_KEY,
  ARTICLES_STORAGE_KEY,
  ARTICLE_CATEGORIES_KEY,
  ARTICLE_REVISION_KEY,
] as const;

export const backpackDockModule = {
  schemaVersion: 1,
  id: "backpack",
  title: "资料库",
  icon: moduleIcons.backpack,
  emoji: "📁",
  dockBefore: "music",
  rootId: "vue-backpack-dialog-root",
  settingsKeys: BACKPACK_MODULE_KEYS,
  capabilities: ["storage:own-keys", "view:retained", "library:prompts-articles-images"],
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
