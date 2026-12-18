import { moduleIcons } from '../sdk/ui/module-icons';
import type { DockModuleDefinition } from "../modules/registry";
import { fullscreenCardState, openRegisteredCard, hideRegisteredCard } from "../core/fullscreen-card-state";
import { ensureGitHubWorkspaceStyles } from "./styles";

export const githubDockModule = {
  schemaVersion: 1, id: "card-github", title: "github插件", icon: moduleIcons.github,
  presentation: "card", dockBefore: "daily-aihot", rootId: "card-github",
  settingsKeys: ["ghUser", "ghToken", "ghAiServiceConfigV1", "ghArchifyWebhookUrl"],
  capabilities: ["workspace:fullscreen", "view:retained", "github:repositories"],
  loadView: async () => {
    const [module] = await Promise.all([
      import("./GitHubWorkspaceCard.vue"),
      ensureGitHubWorkspaceStyles(),
    ]);
    return module.default;
  },
  lifecycle: {
    isVisible: () => fullscreenCardState.activeId === "card-github",
    open: () => openRegisteredCard("card-github"),
    hide: () => hideRegisteredCard("card-github"),
    // Existing card menus do not expose Quit/Reload. Do not introduce a destructive new path
    // until settings drafts and every child editor provide an aggregate unmount guard.
    canUnmount: () => false,
    unmountBlockedMessage: "GitHub 工作区保留原有隐藏保活设计；尚未开放独立退出/重载，以免丢失草稿。"
  }
} satisfies DockModuleDefinition;
