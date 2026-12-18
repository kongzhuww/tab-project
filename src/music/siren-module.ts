import { moduleIcons } from '../sdk/ui/module-icons';
import type { DockModuleDefinition } from "../modules/registry";
import { sirenModuleState, pauseSirenReads } from "./siren-module-state";
import { ensureMusicWorkspaceStyles } from "./styles";

export const sirenDockModule = {
  schemaVersion: 1,
  id: "siren",
  title: "莱茵唱片",
  icon: moduleIcons.siren,
  emoji: "💿",
  rootId: "vue-siren-workspace-root",
  settingsKeys: ["msFavoriteSongs"],
  capabilities: ["storage:own-keys", "network:fixed-origin:https://monster-siren.hypergryph.com", "catalog:read", "playback:shared-home-controls"],
  loadView: async () => {
    const [module] = await Promise.all([
      import("./RhineMusicDialog.vue"),
      ensureMusicWorkspaceStyles(),
    ]);
    return module.default;
  },
  lifecycle: {
    isVisible: () => sirenModuleState.visible,
    open: () => {
      sirenModuleState.visible = true;
    },
    hide: () => {
      sirenModuleState.visible = false;
      pauseSirenReads();
    },
    canUnmount: () => true,
  },
} satisfies DockModuleDefinition;
