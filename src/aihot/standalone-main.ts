import "../assets/tokens.css";
import "../styles/module-shell.css";
import { defineAsyncComponent } from "vue";
import NotificationHost from "../notifications/NotificationHost.vue";
import { notificationController } from "../notifications/store";
import MacDock from "../dock/MacDock.vue";
import { macDockController } from "../dock/store";
import { aihotViewerController } from "../viewers/store";
import { bootStandaloneShell } from "../core/standalone-shell";

if (typeof window !== "undefined") {
  (window as any).LogicWeaverNotifications = notificationController;
  (window as any).LogicWeaverMacDock = macDockController;
}

const AihotFeed = defineAsyncComponent(async () => {
  const [{ ensureAihotFeedStyles }, view] = await Promise.all([
    import("../styles/lazy-loaders"),
    import("./AihotFeed.vue"),
  ]);
  await ensureAihotFeedStyles();
  return view.default;
});

const FloatingDocumentViewer = defineAsyncComponent(async () => {
  const [{ ensureDocumentViewerBridges }, view] = await Promise.all([
    import("../viewers/document-bridges"),
    import("../viewers/FloatingDocumentViewer.vue"),
  ]);
  ensureDocumentViewerBridges();
  return view.default;
});

const StandaloneHost = defineAsyncComponent(() => import("../modules/StandaloneHost.vue"));

bootStandaloneShell("aihot", [
  { id: "aihot-feed", rootId: "vue-aihot-root", component: AihotFeed },
  { id: "aihot-viewer", rootId: "vue-aihot-viewer-root", component: FloatingDocumentViewer, controller: aihotViewerController as any },
  { id: "notifications", rootId: "vue-notification-root", component: NotificationHost },
  { id: "mac-dock", rootId: "mac-dock", component: MacDock, controller: macDockController },
  { id: "bili-companions", rootId: "vue-bili-companions-root", component: StandaloneHost },
]);
