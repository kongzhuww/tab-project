import "../assets/tokens.css";
import "../styles/module-shell.css";
import { defineAsyncComponent } from "vue";
import "../services/bilibili-channel.service";
import NotificationHost from "../notifications/NotificationHost.vue";
import { notificationController } from "../notifications/store";
import MacDock from "../dock/MacDock.vue";
import { macDockController } from "../dock/store";
import { settingsController } from "../settings/store";
import { biliFavoritesController } from "./bili-favorites-store";
import { biliTheaterController } from "./theater-store";
import { radioTapeController } from "./radio-tape-store";
import { bootStandaloneShell } from "../core/standalone-shell";
import { ensureBilibiliWorkspaceStyles } from "./styles";

if (typeof window !== "undefined") {
  (window as any).LogicWeaverNotifications = notificationController;
  (window as any).LogicWeaverMacDock = macDockController;
  (window as any).LogicWeaverSettings = settingsController;
  (window as any).LogicWeaverBiliFavorites = biliFavoritesController;
  (window as any).LogicWeaverBiliTheater = biliTheaterController;
  (window as any).LogicWeaverBiliRadioTape = radioTapeController;
}

const withBiliStyles = <T extends { default: any }>(loader: () => Promise<T>) =>
  defineAsyncComponent(async () => {
    const [, view] = await Promise.all([ensureBilibiliWorkspaceStyles(), loader()]);
    return view.default;
  });

const BilibiliWorkspace = withBiliStyles(() => import("./BilibiliWorkspace.vue"));
const BiliTheaterDialog = withBiliStyles(() => import("./BiliTheaterDialog.vue"));
const BiliMiniPlayerHost = withBiliStyles(() => import("./BiliMiniPlayerHost.vue"));
const SettingsDialog = defineAsyncComponent(() => import("../settings/SettingsDialog.vue"));
const StandaloneHost = defineAsyncComponent(() => import("../modules/StandaloneHost.vue"));

bootStandaloneShell("bilibili", [
  { id: "bili-favorites", rootId: "vue-bili-favorites-root", component: BilibiliWorkspace, controller: biliFavoritesController },
  { id: "bili-theater-dialog", rootId: "vue-bili-theater-root", component: BiliTheaterDialog, controller: biliTheaterController },
  { id: "bili-mini-player", rootId: "vue-bili-mini-player-root", component: BiliMiniPlayerHost },
  { id: "settings-dialog", rootId: "vue-settings-dialog-root", component: SettingsDialog, controller: settingsController },
  { id: "notifications", rootId: "vue-notification-root", component: NotificationHost },
  { id: "mac-dock", rootId: "mac-dock", component: MacDock, controller: macDockController },
  { id: "bili-companions", rootId: "vue-bili-companions-root", component: StandaloneHost },
]);
