import "../assets/tokens.css";
import "../styles/options-shell.css";
import { homePrefsRuntime } from "../launcher/home-prefs.store";
import SettingsView from "./SettingsView.vue";
import NotificationHost from "../notifications/NotificationHost.vue";
import { notificationController } from "../notifications/store";
import { bootStandaloneShell } from "../core/standalone-shell";

if (typeof window !== "undefined") {
  (window as any).LogicWeaverNotifications = notificationController;
}

// 独立设置页也展示插件市场，但不应用首页的 body 样式。
homePrefsRuntime.start({ syncBody: false });
bootStandaloneShell("options", [
  { id: "settings-page", rootId: "vue-options-root", component: SettingsView },
  { id: "notifications", rootId: "vue-notification-root", component: NotificationHost },
]);
