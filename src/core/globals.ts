declare const chrome: any;

import { introController } from "../intro/controller";
import { notificationController } from "../notifications/store";
import { safeTarget, biliVideoTargetFromUrl, biliVideoTargetFromText } from "../notifications/history-contract";
import { weatherController } from "../weather/store";
import { clockController } from "../clock/store";
import { searchController } from "../search/store";
import { homeMusicController } from "../music/store";
import { profileMenuController } from "../profile/store";
import { workspaceLaunchersController } from "../workspaces/store";
import { macDockController } from "../dock/store";
import { todoistTaskListController } from "../todoist/task-list-store";
import { wallpaperLibraryController } from "../wallpaper/store";
import { notificationHistoryController } from "../notifications/history-store";
import { bookmarkMenuController } from "../bookmarks/menu-store";
import { settingsController } from "../settings/store";
import { clockSettingsController } from "../clock/settings-store";
import { biliTheaterController } from "../bilibili/theater-store";
import { bilibiliService } from "../services/bilibili.service";
import { biliMiniPlayerController } from "../bilibili/mini-player-store";
import { radioTapeController } from "../bilibili/radio-tape-store";
import { todoistMainWorkspaceController } from "../todoist/main-workspace-store";
import { profileService } from "../services/profile.service";
import { bookmarksService, BookmarksService } from "../services/bookmarks.service";
import { biliFavoritesController } from "../bilibili/bili-favorites-store";
import { biliOrganizerDialogController } from "../bilibili/organizer-dialog-store";
import { biliUpGroupManagerController } from "../bilibili/up-group-manager-store";
import { biliUpPreviewController } from "../bilibili/up-preview-store";
import { getDiagnosticsMachines, registerMachineForDiagnostics } from "./state-machine";
import { aihotFeedController } from "../aihot/aihot-feed-store";
import { shortcutService } from "../services/shortcut.service";
import { kineticDragEngine } from "../utils/kinetic-drag";
import { windowManagerController, LogicWeaverDomFreezer } from "./window-manager.store";
import { fullscreenCardsController } from "./fullscreen-cards.store";
import { WallpaperService, backgroundDbClear } from "../services/wallpaper.service";
import type { CommandRegistry } from "./commands";
import type { FeatureRegistry } from "./features";

declare global {
  var chrome: any;
  interface Window {
    LogicWeaverAiHotService?: any;
    LogicWeaverNotifications?: typeof notificationController;
    LogicWeaverWindowManager?: typeof windowManagerController;
    LogicWeaverWindowTabs?: typeof windowManagerController;
    LogicWeaverDomFreezer?: typeof LogicWeaverDomFreezer;
    LogicWeaverWeather?: typeof weatherController;
    LogicWeaverClock?: typeof clockController;
    LogicWeaverSearch?: typeof searchController;
    LogicWeaverHomeMusic?: typeof homeMusicController;
    LogicWeaverProfileMenu?: typeof profileMenuController;
    LogicWeaverWorkspaceLaunchers?: typeof workspaceLaunchersController;
    LogicWeaverMacDock?: typeof macDockController;
    LogicWeaverBackgroundLibrary?: typeof wallpaperLibraryController;
    LogicWeaverNotificationCenter?: typeof notificationHistoryController;
    LogicWeaverBookmarkMenu?: typeof bookmarkMenuController;
    LogicWeaverSettings?: typeof settingsController;
    LogicWeaverClockSettings?: typeof clockSettingsController;
    LogicWeaverBiliTheater?: typeof biliTheaterController;
    LogicWeaverTodoistTaskList?: typeof todoistTaskListController;
    LogicWeaverBiliFavorites?: typeof biliFavoritesController;
    LogicWeaverBiliRadioTape?: typeof radioTapeController;
    LogicWeaverBiliOrganizerDialogs?: typeof biliOrganizerDialogController;
    LogicWeaverBiliUpGroupManager?: typeof biliUpGroupManagerController;
    LogicWeaverBiliUpPreview?: typeof biliUpPreviewController;
    LogicWeaverAihotFeed?: typeof aihotFeedController;
    LogicWeaverTodoistMainWorkspace?: typeof todoistMainWorkspaceController;
    LogicWeaverBookmarksService?: BookmarksService;
  }
}

export function installGlobalControllers(_commands: CommandRegistry, _features: FeatureRegistry): void {
  (window as any).LogicWeaverStartupIntro = introController;
  window.LogicWeaverNotifications = notificationController;
  window.LogicWeaverWindowManager = windowManagerController;
  window.LogicWeaverWindowTabs = windowManagerController as unknown as typeof window.LogicWeaverWindowTabs;
  window.LogicWeaverDomFreezer = LogicWeaverDomFreezer as unknown as typeof window.LogicWeaverDomFreezer;
  try { profileService.init(); } catch (err) { console.error("[ProfileService] init failed:", err); }
  window.LogicWeaverBookmarksService = bookmarksService;
  window.LogicWeaverWeather = weatherController;
  window.LogicWeaverClock = clockController;
  window.LogicWeaverSearch = searchController;
  Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: true,
    get: () => {
      void import("../services/aihot.service").then(({ aiHotService }) => {
        Object.defineProperty(window, "LogicWeaverAiHotService", {
          value: aiHotService,
          writable: true,
          configurable: true,
        });
      });
      return undefined;
    }
  });
  window.LogicWeaverHomeMusic = homeMusicController;
  window.LogicWeaverProfileMenu = profileMenuController;
  window.LogicWeaverWorkspaceLaunchers = workspaceLaunchersController;
  window.LogicWeaverMacDock = macDockController;
  (window as any).enterFullscreenCard = (id: string) => fullscreenCardsController.enter(id);
  (window as any).exitFullscreenCard = () => fullscreenCardsController.exit();
  window.LogicWeaverBackgroundLibrary = wallpaperLibraryController;
  window.LogicWeaverNotificationCenter = notificationHistoryController;
  window.LogicWeaverBookmarkMenu = bookmarkMenuController;
  window.LogicWeaverSettings = settingsController;
  window.LogicWeaverClockSettings = clockSettingsController;
  window.LogicWeaverBiliTheater = biliTheaterController;
  (window as any).getBiliJct = () => bilibiliService.getBiliJct();
  (window as any).triggerToolShortcut = (id: string) => shortcutService.triggerToolShortcut(id);
  window.LogicWeaverTodoistTaskList = todoistTaskListController;
  window.LogicWeaverBiliFavorites = biliFavoritesController;
  window.LogicWeaverBiliRadioTape = radioTapeController;
  window.LogicWeaverBiliOrganizerDialogs = biliOrganizerDialogController;
  window.LogicWeaverBiliUpGroupManager = biliUpGroupManagerController;
  window.LogicWeaverBiliUpPreview = biliUpPreviewController;
  window.LogicWeaverAihotFeed = aihotFeedController;
  window.LogicWeaverTodoistMainWorkspace = todoistMainWorkspaceController;

  // 1. 全局 Windows 10/11 亚克力浮窗通知门面
  (window as any).showWindowsToast = (opts: any) => {
    if (!opts) return null;
    const target = safeTarget(opts.target) || biliVideoTargetFromUrl(opts.url) ||
      (opts.appType === "bili" ? biliVideoTargetFromText([opts.title, opts.subtitle, opts.message].filter(value => typeof value === "string").join(" ")) : undefined);
    return notificationController.show({
      ...opts,
      target,
      onClick: () => {
        if (typeof opts?.onClick === "function") return opts.onClick();
        if (target) return notificationHistoryController.openTarget(target);
        if (opts?.url) {
          window.open(opts.url, "_blank");
          return;
        }
      }
    });
  };

  // 2. 快捷系统通用 Toast
  (window as any).showToast = (text: string, isError = false, duration = 3200) => {
    return (window as any).showWindowsToast({
      appName: "系统提醒",
      icon: isError ? "assets/error.svg" : "assets/logo.png",
      title: isError ? "操作提醒" : "系统提醒",
      subtitle: text,
      duration
    });
  };

  // 3. 全局统一 B站专属 Toast
  (window as any).showBiliToast = (text: string, durationOrOptions: number | Record<string, any> = 3200, extraOptions: any = {}) => {
    const opts = typeof durationOrOptions === "object" && durationOrOptions ? durationOrOptions : extraOptions;
    const duration = typeof durationOrOptions === "number" ? durationOrOptions : 3200;
    const isError = opts.isError || /失败|错误|异常|未获取|未找到/i.test(text);
    const title = opts.title || (isError ? "B站操作未完成" : "哔哩哔哩");
    const subtitle = opts.subtitle || (text.length > 36 ? "" : text);
    const message = opts.message || (opts.subtitle ? text : (text.length > 36 ? text : ""));
    const toastData = {
      id: opts.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title,
      subtitle: subtitle || text,
      message: message && message !== subtitle ? message : "",
      showActions: Boolean(opts.showActions || opts.actionLabel),
      actionLabel: opts.actionLabel || "",
      onClick: opts.onClick || null,
      target: safeTarget(opts.target) || biliVideoTargetFromUrl(opts.url) || safeTarget({ type: "bili-video", bvid: opts.bvid, aid: opts.aid ? String(opts.aid) : undefined }),
      url: opts.url,
      duration: Math.max(3000, duration)
    };
    return (window as any).showWindowsToast(toastData);
  };

  // 4. 抓取与资讯 Toast
  (window as any).showFetchToast = (appName: string, title: string, subtitle = "", icon = "assets/logo.png", duration = 3200) => {
    return (window as any).showWindowsToast({
      appName,
      title,
      subtitle,
      icon: icon || "assets/logo.png",
      duration,
      showActions: false,
      actionLabel: "",
      appType: "fetch"
    });
  };
  (window as any).LogicWeaverKineticDrag = kineticDragEngine;
  (window as any).setLauncherBackground = (val: any) => WallpaperService.setWallpaper(val);
  (window as any).backgroundDbClear = (key?: string) => backgroundDbClear(key);
  (window as any).openBackgroundHistory = () => wallpaperLibraryController.openDialog();

  // 5. 显式状态机运行时诊断注册桥 (AX / DevTools)
  registerMachineForDiagnostics("biliMiniPlayer", biliMiniPlayerController.machine);
  registerMachineForDiagnostics("neteaseAuth", homeMusicController.authMachine);
  (window as any).__TAB_MACHINES__ = getDiagnosticsMachines();
}
