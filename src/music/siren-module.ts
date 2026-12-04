import type { DockModuleDefinition } from "../modules/registry";
import { sirenModuleState, pauseSirenReads } from "./siren-module-state";

export const sirenDockModule = {
  schemaVersion: 1,
  id: "siren",
  title: "莱茵唱片",
  icon: "assets/siren.svg",
  emoji: "💿",
  rootId: "vue-siren-workspace-root",
  settingsKeys: [],
  capabilities: ["catalog:read", "playback:shared-home-controls"],
  loadView: () => import("./RhineMusicDialog.vue").then((module) => module.default),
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
