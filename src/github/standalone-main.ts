import "../assets/tokens.css";
import "../styles/module-shell.css";
import { defineAsyncComponent } from "vue";
import NotificationHost from "../notifications/NotificationHost.vue";
import { notificationController } from "../notifications/store";
import MacDock from "../dock/MacDock.vue";
import { macDockController } from "../dock/store";
import { bootStandaloneShell } from "../core/standalone-shell";
import { ensureGitHubWorkspaceStyles } from "./styles";

if (typeof window !== "undefined") {
  (window as any).LogicWeaverNotifications = notificationController;
  (window as any).LogicWeaverMacDock = macDockController;
}

const GitHubWorkspaceCard = defineAsyncComponent(async () => {
  const [, view] = await Promise.all([
    ensureGitHubWorkspaceStyles(),
    import("./GitHubWorkspaceCard.vue"),
  ]);
  return view.default;
});

const StandaloneHost = defineAsyncComponent(() => import("../modules/StandaloneHost.vue"));

bootStandaloneShell("github", [
  { id: "github-workspace", rootId: "vue-github-workspace-root", component: GitHubWorkspaceCard },
  { id: "notifications", rootId: "vue-notification-root", component: NotificationHost },
  { id: "mac-dock", rootId: "mac-dock", component: MacDock, controller: macDockController },
  { id: "bili-companions", rootId: "vue-bili-companions-root", component: StandaloneHost },
]);
