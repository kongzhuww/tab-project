import "../assets/tokens.css";
import "../styles/options-shell.css";
import SettingsView from "./SettingsView.vue";
import NotificationHost from "../notifications/NotificationHost.vue";
import { notificationController } from "../notifications/store";
import { bootStandaloneShell } from "../core/standalone-shell";

if (typeof window !== "undefined") {
  (window as any).LogicWeaverNotifications = notificationController;
}

bootStandaloneShell("options", [
  { id: "settings-page", rootId: "vue-options-root", component: SettingsView },
  { id: "notifications", rootId: "vue-notification-root", component: NotificationHost },
]);
