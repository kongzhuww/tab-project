declare const chrome: any;

import { introController } from "../intro/controller";
import { notificationController } from "../notifications/store";
import { weatherController } from "../weather/store";
import { clockController } from "../clock/store";
import { searchController } from "../search/store";
import { homeMusicController } from "../music/store";
import { profileMenuController } from "../profile/store";
import { workspaceLaunchersController } from "../workspaces/store";
import { macDockController } from "../dock/store";
import { notificationHistoryController } from "../notifications/history-store";
import { bookmarkMenuController } from "../bookmarks/menu-store";
import { settingsController } from "../settings/store";
import { clockSettingsController } from "../clock/settings-store";
import { biliMiniPlayerController } from "../bilibili/mini-player-store";
import { radioTapeController } from "../bilibili/radio-tape-store";
import { getDiagnosticsMachines, registerMachineForDiagnostics } from "./state-machine";
import { shortcutService } from "../services/shortcut.service";
import { kineticDragEngine } from "../utils/kinetic-drag";
import { windowManagerController, LogicWeaverDomFreezer } from "./window-manager.store";
import { fullscreenCardsController } from "./fullscreen-cards.store";
import type { todoistTaskListController } from "../todoist/task-list-store";
import type { wallpaperLibraryController } from "../wallpaper/store";
import type { biliTheaterController } from "../bilibili/theater-store";
import type { todoistMainWorkspaceController } from "../todoist/main-workspace-store";
import type { BookmarksService } from "../services/bookmarks.service";
import type { biliFavoritesController } from "../bilibili/bili-favorites-store";
import type { biliOrganizerDialogController } from "../bilibili/organizer-dialog-store";
import type { biliUpGroupManagerController } from "../bilibili/up-group-manager-store";
import type { biliUpPreviewController } from "../bilibili/up-preview-store";
import type { aihotFeedController } from "../aihot/aihot-feed-store";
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
  setTimeout(() => {
    void import("../services/profile.service")
      .then(({ profileService }) => { profileService.init(); })
      .catch((err) => console.error("[ProfileService] init failed:", err));
  }, 0);
  Object.defineProperty(window, "LogicWeaverBookmarksService", {
    configurable: true,
    get: () => {
      void import("../services/bookmarks.service").then(({ bookmarksService }) => {
        Object.defineProperty(window, "LogicWeaverBookmarksService", {
          value: bookmarksService,
          writable: true,
          configurable: true,
        });
      });
      return undefined;
    }
  });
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
  window.LogicWeaverBackgroundLibrary ??= {
    openDialog: () => { void import("../wallpaper/store").then((m) => m.wallpaperLibraryController.openDialog()); },
    closeDialog: () => { void import("../wallpaper/store").then((m) => m.wallpaperLibraryController.closeDialog()); },
    resetDefault: () => import("../wallpaper/store").then((m) => m.wallpaperLibraryController.resetDefault()),
  } as typeof wallpaperLibraryController;
  window.LogicWeaverNotificationCenter = notificationHistoryController;
  window.LogicWeaverBookmarkMenu = bookmarkMenuController;
  window.LogicWeaverSettings = settingsController;
  window.LogicWeaverClockSettings = clockSettingsController;
  window.LogicWeaverBiliTheater ??= {
    open: (...args: any[]) => import("../bilibili/theater-store").then((m) => (m.biliTheaterController.open as any)(...args)),
    close: () => { void import("../bilibili/theater-store").then((m) => m.biliTheaterController.close()); },
  } as unknown as typeof biliTheaterController;
  (window as any).getBiliJct = () => import("../services/bilibili.service").then(({ bilibiliService }) => bilibiliService.getBiliJct());
  (window as any).triggerToolShortcut = (id: string) => shortcutService.triggerToolShortcut(id);
  window.LogicWeaverBiliFavorites ??= {
    loadOrganizer: (...args: any[]) => import("../bilibili/bili-favorites-store").then((m) => (m.biliFavoritesController.loadOrganizer as any)(...args)),
  } as unknown as typeof biliFavoritesController;
  window.LogicWeaverBiliRadioTape = radioTapeController;
  window.LogicWeaverTodoistMainWorkspace ??= {
    open: () => { void import("../todoist/main-workspace-store").then((m) => m.todoistMainWorkspaceController.open()); },
    close: () => import("../todoist/main-workspace-store").then((m) => m.todoistMainWorkspaceController.close()),
    minimize: () => { void import("../todoist/main-workspace-store").then((m) => m.todoistMainWorkspaceController.minimize()); },
    refresh: () => { void import("../todoist/main-workspace-store").then((m) => m.todoistMainWorkspaceController.refresh()); },
    updateState: (partial: any) => { void import("../todoist/main-workspace-store").then((m) => m.todoistMainWorkspaceController.updateState(partial)); },
  } as unknown as typeof todoistMainWorkspaceController;

  (window as any).LogicWeaverKineticDrag = kineticDragEngine;
  (window as any).setLauncherBackground = (val: any) => import("../services/wallpaper.service").then(({ WallpaperService }) => WallpaperService.setWallpaper(val));
  (window as any).backgroundDbClear = (key?: string) => import("../services/wallpaper.service").then(({ backgroundDbClear }) => backgroundDbClear(key));
  (window as any).openBackgroundHistory = () => window.LogicWeaverBackgroundLibrary?.openDialog();

  // 5. 显式状态机运行时诊断注册桥 (AX / DevTools)
  registerMachineForDiagnostics("biliMiniPlayer", biliMiniPlayerController.machine);
  registerMachineForDiagnostics("neteaseAuth", homeMusicController.authMachine);
  (window as any).__TAB_MACHINES__ = getDiagnosticsMachines();
}
