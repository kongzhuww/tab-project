import { moduleIcons } from '../sdk/ui/module-icons';
import type { DockModuleDefinition } from "../modules/registry";
import { MUSIC_SETTINGS_KEYS } from "./settings-keys";
import { musicModuleState, pauseMusicReads } from "./module-state";
import { ensureMusicWorkspaceStyles } from "./styles";

export const musicDockModule = {
  schemaVersion: 1, id: "music", title: "网易云模块", icon: moduleIcons.music,
  rootId: "vue-music-workspace-root", settingsKeys: MUSIC_SETTINGS_KEYS,
  capabilities: ["catalog:read", "settings:endpoint", "account:explicit-login-logout", "playback:shared-home-controls"],
  loadView: async () => {
    const [module] = await Promise.all([
      import("./MusicWorkspaceDialog.vue"),
      ensureMusicWorkspaceStyles(),
    ]);
    return module.default;
  },
  lifecycle: {
    isVisible: () => musicModuleState.visible,
    open: () => { musicModuleState.visible = true; },
    hide: () => { musicModuleState.visible = false; pauseMusicReads(); },
    canUnmount: () => musicModuleState.pendingWrites === 0,
    unmountBlockedMessage: "节点保存、登录确认/退出或记录写入正在处理，暂不能退出/重载；可以隐藏。退出窗口不会停止首页播放。"
  }
} satisfies DockModuleDefinition;
