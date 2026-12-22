<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
import { useRetainedMount } from "../core/useRetainedMount";
import { imageViewerState } from "../viewers/image-viewer-store";
import { documentViewerState } from "../viewers/document-viewer-store";
import { ensureDocumentViewerBridges } from "../viewers/document-bridges";
import { onImeEnter } from "../core/ime-keyboard";
import { todoistService } from "../services/todoist.service";
import { pluginMarketController } from '../modules/market-store';
import { availableSidePanelViews, resolveEnabledSidePanelView } from './module-availability';
import type { TodoistColumnItem, TodoistTaskItem } from "../todoist/task-list-store";
import {
  getActiveWebTab, isWebTab, loadLauncherPages,
  saveQuickLink, tabHost, type PopupTab
} from "../services/quick-links-export.service";
import { t } from "../i18n";
import { normalizeSystemTheme } from "../theme/system-theme";
import { initFocusColorRuntime } from "../theme/focus-color";
import AppIcon from "../components/AppIcon.vue";
import { EmptyState, WindowControls } from "../sdk/ui";
import { sideDrawerState } from "./drawer-store";
import type { SubtitleCueItem } from "../bilibili/BiliSubtitleCuesView.vue";
import { bilibiliService } from "../services/bilibili.service";
import { toHttpsUrl } from "../core/url-utils";
import { hasExtensionLocalStorage, readExtensionStorage, watchLocalStorageKeys } from "../core/storage-repo";
import {
  isSidePanelViewTab,
  persistSidePanelViewTab,
  readCachedSidePanelViewTab,
  restorePersistedSidePanelViewTab,
  SIDEPANEL_ACTIVE_TAB_KEY,
  stepSidePanelViewTab,
  type SidePanelViewTab
} from "./view-state";

const props = withDefaults(defineProps<{ inDrawer?: boolean }>(), { inDrawer: false });
const emit = defineEmits<{ (e: "close"): void }>();
const isEmbeddedIframe = typeof window !== "undefined" && window.parent !== window;
const isPanelVisible = computed(() => !props.inDrawer || isEmbeddedIframe || sideDrawerState.isOpen);

// ============================================================================
// 0. 全网标签页智能聚合中心 (取代就地汉化)
// ============================================================================
// 底部视图分段切换: "tabs" (打开的标签页，默认)、"todoist" (Todoist 挂载板块)、"music" (影音中控) 或 "ai" (侧边栏 AI 助手)
const enabledViewTabs = computed(() => availableSidePanelViews(id => pluginMarketController.isInstalled(id)));
const aiEnabled = computed(() => pluginMarketController.isInstalled('multica'));
const todoistEnabled = computed(() => pluginMarketController.isInstalled('todoist'));
const musicEnabled = computed(() => enabledViewTabs.value.includes('music'));
const initialViewTab = resolveEnabledSidePanelView(readCachedSidePanelViewTab(), enabledViewTabs.value);
const activeViewTab = ref<SidePanelViewTab>(initialViewTab);
const musicTabMounted = ref(initialViewTab === "music");
const aiTabMounted = ref(initialViewTab === "ai");
const viewTransitionDir = ref<"prev" | "next" | "">("");
let viewTransitionTimer: ReturnType<typeof setTimeout> | null = null;
// Subtitle rendering is only needed after expanding a video's subtitle panel.
const BiliSubtitleCuesView = defineResilientAsyncComponent(() => import("../bilibili/BiliSubtitleCuesView.vue"));
const SidePanelMusicControl = defineResilientAsyncComponent(() => import("./SidePanelMusicControl.vue"));
const SidePanelAiChat = defineResilientAsyncComponent(() => import("./SidePanelAiChat.vue"));
const FloatingImageViewer = defineAsyncComponent(() => import("../viewers/FloatingImageViewer.vue"));
const FloatingDocumentViewer = defineAsyncComponent(() => import("../viewers/FloatingDocumentViewer.vue"));
if (!props.inDrawer) ensureDocumentViewerBridges();
const mountStandaloneImageViewer = useRetainedMount(() => !props.inDrawer && imageViewerState.isOpen);
const mountStandaloneDocumentViewer = useRetainedMount(() => !props.inDrawer && documentViewerState.isOpen);

function getViewTabLabel(tab: SidePanelViewTab): string {
  if (tab === "todoist") return t("sidepanel.viewTodoist");
  if (tab === "music") return t("sidepanel.viewMusic");
  if (tab === "ai") return t("sidepanel.viewAi");
  return t("sidepanel.viewTabs");
}

const currentViewLabel = computed(() => getViewTabLabel(activeViewTab.value));
const prevViewTab = computed(() => stepSidePanelViewTab(activeViewTab.value, -1, enabledViewTabs.value));
const nextViewTab = computed(() => stepSidePanelViewTab(activeViewTab.value, 1, enabledViewTabs.value));
const prevViewTip = computed(() => t("sidepanel.switchPrevViewTip", { view: getViewTabLabel(prevViewTab.value) }));
const nextViewTip = computed(() => t("sidepanel.switchNextViewTip", { view: getViewTabLabel(nextViewTab.value) }));

function applyViewTab(tab: SidePanelViewTab, options?: { persist?: boolean; direction?: "prev" | "next" | "" }) {
  tab = resolveEnabledSidePanelView(tab, enabledViewTabs.value);
  if (tab === "music") musicTabMounted.value = true;
  if (tab === "ai") aiTabMounted.value = true;
  if (activeViewTab.value !== tab) {
    sectionPickerOpen.value = false;
    pagePickerOpen.value = false;
  }
  activeViewTab.value = tab;

  if (viewTransitionTimer) {
    clearTimeout(viewTransitionTimer);
    viewTransitionTimer = null;
  }
  const dir = options?.direction ?? "";
  viewTransitionDir.value = dir;
  if (dir) {
    viewTransitionTimer = setTimeout(() => {
      viewTransitionDir.value = "";
      viewTransitionTimer = null;
    }, 200);
  }

  if (options?.persist !== false) {
    persistSidePanelViewTab(tab);
  }
}

function stepViewTab(delta: -1 | 1) {
  const next = stepSidePanelViewTab(activeViewTab.value, delta, enabledViewTabs.value);
  applyViewTab(next, { persist: true, direction: delta < 0 ? "prev" : "next" });
}
const tabLoading = ref(false);
const flatTabs = ref<any[]>([]);
const collapsedDomains = ref<Set<string>>(new Set());

function isDomainCollapsed(domain: string): boolean {
  return collapsedDomains.value.has(domain);
}

function toggleDomainCollapse(domain: string) {
  if (collapsedDomains.value.has(domain)) {
    collapsedDomains.value.delete(domain);
  } else {
    collapsedDomains.value.add(domain);
  }
}

interface DomainGroup {
  domain: string;
  domainTitle: string;
  favIconUrl: string;
  tabs: any[];
}

const KNOWN_SECOND_LEVEL_TLDS = new Set([
  "com.cn", "org.cn", "net.cn", "gov.cn", "edu.cn",
  "co.uk", "org.uk", "gov.uk", "ac.uk",
  "co.jp", "ne.jp", "ac.jp", "go.jp",
  "com.hk", "org.hk", "edu.hk",
  "com.tw", "org.tw", "club.tw"
]);

function parseDomain(urlStr: string, firstTabTitle = ""): { domain: string; title: string; favIcon?: string } {
  try {
    const u = new URL(urlStr);
    const hostStr = u.hostname.toLowerCase();
    const protocol = u.protocol;

    if (protocol.includes("extension")) {
      return {
        domain: "tab-project",
        title: "tab-project",
        favIcon: "assets/bilibili.svg"
      };
    }

    if (hostStr === "localhost" || hostStr === "127.0.0.1" || /^192\.168\./.test(hostStr) || /^10\./.test(hostStr) || /^172\.(1[6-9]|2\d|3[01])\./.test(hostStr)) {
      return { domain: hostStr, title: t('sidepanel.localService', { host: hostStr }) };
    }

    const parts = hostStr.split(".");
    let rootDomain = hostStr;
    if (parts.length >= 3) {
      const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
      if (KNOWN_SECOND_LEVEL_TLDS.has(lastTwo)) {
        rootDomain = `${parts[parts.length - 3]}.${lastTwo}`;
      } else {
        rootDomain = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
      }
    } else {
      rootDomain = hostStr;
    }

    let brandTitle = "";
    if (rootDomain === "bilibili.com") brandTitle = "哔哩哔哩 (Bilibili)";
    else if (rootDomain === "github.com") brandTitle = "GitHub 开发者";
    else if (rootDomain === "youtube.com" || rootDomain === "youtu.be") brandTitle = "YouTube 视界";
    else if (rootDomain === "google.com") brandTitle = "Google 搜索与云";
    else if (rootDomain === "zhihu.com") brandTitle = "知乎";
    else if (rootDomain === "v2ex.com") brandTitle = "V2EX 社区";
    else if (rootDomain === "chaoxing.com") brandTitle = "学习通 (超星)";
    else if (rootDomain.includes("extensions")) brandTitle = "浏览器扩展管理";
    else {
      if (firstTabTitle) {
        const splitMatches = firstTabTitle.split(/[\-_|_—|•]/);
        if (splitMatches.length > 1) {
          const suffix = splitMatches[splitMatches.length - 1].trim();
          if (suffix.length >= 2 && suffix.length <= 15) {
            brandTitle = suffix;
          }
        }
      }
      if (!brandTitle) {
        const mainPart = rootDomain.split(".")[0];
        brandTitle = mainPart.charAt(0).toUpperCase() + mainPart.slice(1);
      }
    }

    return { domain: rootDomain, title: brandTitle };
  } catch {
    return { domain: "other", title: t('sidepanel.otherWeb') };
  }
}

const domainGroups = computed<DomainGroup[]>(() => {
  const tabs = flatTabs.value;
  const grpMap = new Map<string, DomainGroup>();

  for (const t of tabs) {
    const { domain, title, favIcon } = parseDomain(t.url || "", t.title || "");
    if (!grpMap.has(domain)) {
      grpMap.set(domain, {
        domain,
        domainTitle: title,
        favIconUrl: favIcon || t.favIconUrl || "",
        tabs: []
      });
    }
    grpMap.get(domain)!.tabs.push(t);
  }

  return Array.from(grpMap.values()).sort((a, b) => b.tabs.length - a.tabs.length);
});

async function loadOpenTabs() {
  if (typeof chrome === "undefined" || !chrome.tabs?.query) {
    flatTabs.value = [
      { id: 1, title: "哔哩哔哩 (゜-゜)つロ 干杯~-bilibili", url: "https://www.bilibili.com", favIconUrl: "https://www.bilibili.com/favicon.ico", active: false },
      { id: 2, title: "Rewrite-番剧-全集-高清独家在线观看-bilibili", url: "https://www.bilibili.com/bangumi/play/ep...", favIconUrl: "https://www.bilibili.com/favicon.ico", active: true }
    ];
    return;
  }
  tabLoading.value = true;
  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    flatTabs.value = tabs || [];
  } catch {
    flatTabs.value = [];
  } finally {
    tabLoading.value = false;
  }
}

function handleSwitchTab(tab: any) {
  if (typeof chrome !== "undefined" && chrome.tabs?.update && tab?.id) {
    Promise.resolve(chrome.tabs.update(tab.id, { active: true })).catch(() => {});
    if (tab.windowId && chrome.windows?.update) {
      Promise.resolve(chrome.windows.update(tab.windowId, { focused: true })).catch(() => {});
    }
  }
}

function handleCloseTab(tabId: number) {
  if (typeof chrome !== "undefined" && chrome.tabs?.remove && tabId) {
    Promise.resolve(chrome.tabs.remove(tabId))
      .then(() => {
        flatTabs.value = flatTabs.value.filter((t) => t.id !== tabId);
      })
      .catch(() => {});
  } else {
    flatTabs.value = flatTabs.value.filter((t) => t.id !== tabId);
  }
}

declare const chrome: any;

// ============================================================================
// 1. Todoist 挂载板块状态（随手记、查看、划去、切换板块）
// ============================================================================
interface SectionOption {
  key: string; // "view:sectionId" 或 "projects:projId:sectionId"
  view: "inbox" | "today" | "projects";
  projectId?: string;
  sectionId?: string;
  label: string;
}

const todoistMountOpen = ref(true);
const availableSections = ref<SectionOption[]>([]);
const currentMountKey = ref<string>("inbox:"); // 默认板块
const currentMountedColumn = ref<TodoistColumnItem | null>(null);
const sectionPickerOpen = ref(false);
const newTodoText = ref("");
const todoLoading = ref(false);

const MOUNT_STORAGE_KEY = "lw_sidepanel_todoist_mount_key";
let todoistReadController: AbortController | null = null;
function cancelTodoistReads(): void {
  todoistReadController?.abort();
  todoistReadController = null;
  todoLoading.value = false;
}
function beginTodoistRead(): AbortController {
  cancelTodoistReads();
  return (todoistReadController = new AbortController());
}
function isTodoistReadCurrent(controller: AbortController): boolean {
  return todoistReadController === controller && !controller.signal.aborted && todoistEnabled.value && activeViewTab.value === 'todoist';
}

async function loadTodoistMountData(): Promise<void> {
  if (!todoistEnabled.value || activeViewTab.value !== 'todoist') return;
  const controller = beginTodoistRead();
  todoLoading.value = true;
  try {
    const savedKey = localStorage.getItem(MOUNT_STORAGE_KEY) || "inbox:";
    currentMountKey.value = savedKey;

    // 1. 读取 Inbox 与 Today 的基础列
    const [inboxData, todayData] = await Promise.all([
      todoistService.loadWorkspaceData("inbox", undefined, false, controller.signal).catch(() => null),
      todoistService.loadWorkspaceData("today", undefined, false, controller.signal).catch(() => null)
    ]);
    if (!isTodoistReadCurrent(controller)) return;

    const sections: SectionOption[] = [];

    // 收件箱板块
    if (inboxData?.columns) {
      for (const col of inboxData.columns) {
        sections.push({
          key: `inbox:${col.sectionId || ""}`,
          view: "inbox",
          sectionId: col.sectionId,
          label: `📥 收件箱 · ${col.title}`
        });
      }
    }

    // 今天与逾期
    if (todayData?.columns) {
      for (const col of todayData.columns) {
        sections.push({
          key: `today:${col.sectionId}`,
          view: "today",
          sectionId: col.sectionId,
          label: `📅 ${col.title}`
        });
      }
    }

    // 项目列表板块
    if (inboxData?.projects) {
      for (const p of inboxData.projects) {
        sections.push({
          key: `projects:${p.id}:`,
          view: "projects",
          projectId: String(p.id),
          sectionId: "",
          label: `📁 ${p.name} · 默认板块`
        });
      }
    }

    availableSections.value = sections;
    await applyMountedColumn(savedKey, controller);
  } catch (err) {
    if (isTodoistReadCurrent(controller)) console.warn("[SidePanel] Load Todoist mount data failed:", err);
  } finally {
    if (todoistReadController === controller) todoLoading.value = false;
  }
}

async function applyMountedColumn(key: string, controller?: AbortController): Promise<void> {
  if (!todoistEnabled.value || activeViewTab.value !== 'todoist') return;
  controller ??= beginTodoistRead();
  if (!isTodoistReadCurrent(controller)) return;
  currentMountKey.value = key;
  try { localStorage.setItem(MOUNT_STORAGE_KEY, key); } catch {}

  const [view, arg1, arg2] = key.split(":");
  let data: any = null;
  if (view === "inbox") {
    data = await todoistService.loadWorkspaceData("inbox", undefined, false, controller.signal).catch(() => null);
    if (!isTodoistReadCurrent(controller)) return;
    const secId = arg1 || "";
    currentMountedColumn.value = data?.columns?.find((c: any) => (c.sectionId || "") === secId) || data?.columns?.[0] || null;
  } else if (view === "today") {
    data = await todoistService.loadWorkspaceData("today", undefined, false, controller.signal).catch(() => null);
    if (!isTodoistReadCurrent(controller)) return;
    const secId = arg1 || "today";
    currentMountedColumn.value = data?.columns?.find((c: any) => c.sectionId === secId) || data?.columns?.[0] || null;
  } else if (view === "projects") {
    const projId = arg1;
    const secId = arg2 || "";
    data = await todoistService.loadWorkspaceData("projects", projId, false, controller.signal).catch(() => null);
    if (!isTodoistReadCurrent(controller)) return;
    currentMountedColumn.value = data?.columns?.find((c: any) => (c.sectionId || "") === secId) || data?.columns?.[0] || null;
  }
}

function selectMountSection(s: SectionOption): void {
  if (!todoistEnabled.value || activeViewTab.value !== 'todoist') return;
  sectionPickerOpen.value = false;
  void applyMountedColumn(s.key);
  showNotice(`已挂载 Todoist 板块「${s.label}」`);
}

async function onToggleTodoCheck(task: TodoistTaskItem): Promise<void> {
  if (!todoistEnabled.value || activeViewTab.value !== 'todoist') return;
  const next = !task.completed;
  task.completed = next;
  try {
    await todoistService.toggleTaskCompletion(task.id, next);
    showNotice(next ? `✓ 已完成「${task.content}」` : `已恢复「${task.content}」`);
    // 若完成，350ms 后从局部列表中划去并移除
    if (next && currentMountedColumn.value) {
      setTimeout(() => {
        if (currentMountedColumn.value) {
          currentMountedColumn.value.tasks = currentMountedColumn.value.tasks.filter((t: TodoistTaskItem) => t.id !== task.id);
        }
      }, 400);
    }
  } catch (err: any) {
    task.completed = !next;
    showNotice(err?.message || "操作失败", true);
  }
}

async function submitQuickTodo(): Promise<void> {
  if (!todoistEnabled.value || activeViewTab.value !== 'todoist') return;
  const text = newTodoText.value.trim();
  if (!text) return;
  newTodoText.value = "";
  showNotice("正在创建任务…");

  const [view, arg1, arg2] = currentMountKey.value.split(":");
  const payload: any = { content: text };
  if (view === "today") {
    payload.due_string = "today";
  } else if (view === "projects") {
    payload.project_id = arg1;
    if (arg2) payload.section_id = arg2;
  } else if (view === "inbox" && arg1) {
    payload.section_id = arg1;
  }

  try {
    const created = await todoistService.createTask(payload);
    showNotice(`✓ 任务「${text}」创建成功！`);
    if (currentMountedColumn.value && created) {
      currentMountedColumn.value.tasks.unshift({
        id: String(created.id),
        content: created.content,
        completed: false,
        priority: created.priority || 1,
        dueDate: created.due?.date || "",
        dueText: created.due?.string || ""
      } as any);
    }
  } catch (err: any) {
    showNotice(err?.message || "创建失败，请检查网络或 Token", true);
  }
}

// ============================================================================
// 1. 侧边栏基础状态与通知
// ============================================================================
const launcherPages = ref<string[]>(["1"]);
const launcherPageLabels = ref<Record<string, string>>({ "1": "书签栏" });
const targetPage = ref<string>("1");
function getPageDisplayName(pageId: string): string {
  return launcherPageLabels.value[pageId] || (pageId === "1" ? "书签栏" : pageId);
}
function getPageIconName(pageId: string) {
  if (pageId === "1") return "star" as const;
  const label = getPageDisplayName(pageId);
  if (label.includes("游戏")) return "flame" as const;
  if (label.includes("办公")) return "file-text" as const;
  if (label.includes("实验")) return "zap" as const;
  if (label.includes("就业")) return "trophy" as const;
  if (label.includes("工具")) return "wrench" as const;
  return "folder" as const;
}
const pagePickerOpen = ref(false);
const notice = ref("");
const noticeBad = ref(false);
let noticeTimer = 0;

function showNotice(text: string, bad = false): void {
  notice.value = text;
  noticeBad.value = bad;
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => { notice.value = ""; }, 3200);
}

// ============================================================================
// 2. 网页快捷工具箱状态（当前网页收藏、汉化）
// ============================================================================
const currentWebTab = ref<PopupTab | null>(null);
const webIconVisible = ref(false);
const manualOpen = ref(false);
const busy = ref(false);
const manualUrl = ref("");
const manualTitle = ref("");
const manualUrlInput = ref<HTMLInputElement | null>(null);
const currentHost = computed(() => tabHost(currentWebTab.value));

async function refreshActiveTabInfo(): Promise<void> {
  try {
    currentWebTab.value = await getActiveWebTab();
    const url = currentWebTab.value?.favIconUrl || "";
    webIconVisible.value = /^https?:|^data:/i.test(url);
  } catch {
    // 忽略非普通网页读取错误
  }
}

function selectTargetPage(page: string): void {
  targetPage.value = page;
  pagePickerOpen.value = false;
  try { localStorage.setItem("lw_target_bookmark_page", page); } catch {}
  showNotice(`已选择目标分区「${getPageDisplayName(page)}」`);
}

async function saveCurrentPage(): Promise<void> {
  if (!isWebTab(currentWebTab.value)) {
    manualOpen.value = !manualOpen.value;
    if (manualOpen.value) {
      await nextTick();
      manualUrlInput.value?.focus();
    }
    return;
  }
  busy.value = true;
  showNotice("正在保存…");
  try {
    const result = await saveQuickLink(currentWebTab.value!, targetPage.value);
    const destName = getPageDisplayName(targetPage.value);
    showNotice(
      result.ok ? (result.existed ? `该网页已在「${destName}」中 ✓` : `已成功保存到「${destName}」 ✓`) : (result.error || "保存失败"),
      !result.ok
    );
  } catch (error: any) {
    showNotice(error?.message || "保存失败", true);
  } finally {
    busy.value = false;
  }
}

async function submitManualLink(): Promise<void> {
  const raw = manualUrl.value.trim();
  if (!raw) {
    showNotice("请输入网址", true);
    manualUrlInput.value?.focus();
    return;
  }
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: string;
  try {
    const parsed = new URL(withScheme);
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) throw new Error("协议不受支持");
    url = parsed.href;
  } catch {
    showNotice("网址格式不正确", true);
    manualUrlInput.value?.focus();
    return;
  }
  busy.value = true;
  showNotice("正在添加…");
  try {
    const result = await saveQuickLink({
      url,
      title: manualTitle.value.trim() || new URL(url).hostname
    }, targetPage.value);
    const destName = getPageDisplayName(targetPage.value);
    showNotice(
      result.ok ? (result.existed ? `该网址已在「${destName}」中 ✓` : `已成功添加到「${destName}」 ✓`) : (result.error || "添加失败"),
      !result.ok
    );
    if (result.ok) {
      manualUrl.value = "";
      manualTitle.value = "";
      manualOpen.value = false;
    }
  } catch (error: any) {
    showNotice(error?.message || "添加失败", true);
  } finally {
    busy.value = false;
  }
}

function openDashboard(): void {
  if (props.inDrawer) {
    emit("close");
    return;
  }
  void chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html"), active: true });
}

function syncTheme(): void {
  try {
    initFocusColorRuntime();
    const t = normalizeSystemTheme(localStorage.getItem("theme"));
    document.documentElement.dataset.theme = t;
    if (hasExtensionLocalStorage()) {
      void readExtensionStorage("theme")
        .then((data: any) => {
          if (data?.theme) document.documentElement.dataset.theme = normalizeSystemTheme(data.theme);
        })
        .catch(() => {});
    }
  } catch {}
}

// 监听浏览器标签页切换与更新事件，侧边栏保持防抖跟随
let tabsDebounceTimer: any = null;
function debouncedOnTabsChanged(): void {
  clearTimeout(tabsDebounceTimer);
  tabsDebounceTimer = setTimeout(() => {
    void refreshActiveTabInfo();
    void loadOpenTabs();
  }, 120);
}

let pagesTimer: ReturnType<typeof setTimeout> | undefined;
function schedulePagesRefresh() {
  clearTimeout(pagesTimer);
  pagesTimer = setTimeout(refreshPages, 180);
}
const refreshPages = () => {
  loadLauncherPages().then(({ pages, labels }) => {
    if (pages && pages.length) launcherPages.value = pages;
    launcherPageLabels.value = labels || {};
    let saved: string | null = null;
    try { saved = localStorage.getItem("lw_target_bookmark_page"); } catch {}
    if (saved && launcherPages.value.includes(saved)) targetPage.value = saved;
    else if (!launcherPages.value.includes(targetPage.value)) targetPage.value = launcherPages.value[0] || "1";
  });
};

const sidebarReady = ref(false);
watch(enabledViewTabs, available => {
  if (!aiEnabled.value) aiTabMounted.value = false;
  if (!musicEnabled.value) musicTabMounted.value = false;
  const next = resolveEnabledSidePanelView(activeViewTab.value, available);
  if (next !== activeViewTab.value) applyViewTab(next, { persist: true });
});
watch(() => sidebarReady.value && todoistEnabled.value && activeViewTab.value === 'todoist', active => {
  cancelTodoistReads();
  if (active) void loadTodoistMountData();
  if (!todoistEnabled.value) {
    currentMountedColumn.value = null;
    availableSections.value = [];
    sectionPickerOpen.value = false;
  }
});

let bootTimer: ReturnType<typeof setTimeout> | null = null;
let unwatchSidePanelStorage: (() => void) | undefined;

function onWindowStorageChanged(event: StorageEvent) {
  if (event.key !== SIDEPANEL_ACTIVE_TAB_KEY) return;
  if (isSidePanelViewTab(event.newValue) && event.newValue !== activeViewTab.value) {
    applyViewTab(event.newValue, { persist: false });
  }
}

onMounted(() => {
  window.addEventListener("pointerdown", closeBiliTabMenu);
  window.addEventListener("keydown", onBiliMenuKeydown);
  syncTheme();
  void refreshActiveTabInfo();
  void restorePersistedSidePanelViewTab().then((savedTab) => {
    if (savedTab && savedTab !== activeViewTab.value) {
      applyViewTab(savedTab, { persist: false });
    }
  });

  // 保证浏览器侧边栏滑出展开动画（~150ms）跑满 60fps：让出主线程，在首帧绘制完成后再装载重型标签页树与待办列表
  requestAnimationFrame(() => {
    bootTimer = setTimeout(() => {
      bootTimer = null;
      void loadOpenTabs();
      sidebarReady.value = true;
      refreshPages();
    }, 100);
  });

  if (typeof chrome !== "undefined" && chrome?.tabs) {
    chrome.tabs.onActivated?.addListener(debouncedOnTabsChanged);
    chrome.tabs.onUpdated?.addListener(debouncedOnTabsChanged);
    chrome.tabs.onCreated?.addListener(debouncedOnTabsChanged);
    chrome.tabs.onRemoved?.addListener(debouncedOnTabsChanged);
  }
  if (typeof chrome !== "undefined" && chrome?.bookmarks) {
    chrome.bookmarks.onCreated?.addListener(schedulePagesRefresh);
    chrome.bookmarks.onRemoved?.addListener(schedulePagesRefresh);
    chrome.bookmarks.onChanged?.addListener(schedulePagesRefresh);
    chrome.bookmarks.onMoved?.addListener(schedulePagesRefresh);
  }
  unwatchSidePanelStorage = watchLocalStorageKeys(["theme", SIDEPANEL_ACTIVE_TAB_KEY], (changes) => {
    if (changes?.theme?.newValue) {
      document.documentElement.dataset.theme = normalizeSystemTheme(changes.theme.newValue);
    }
    const nextTab = changes?.[SIDEPANEL_ACTIVE_TAB_KEY]?.newValue;
    if (isSidePanelViewTab(nextTab) && nextTab !== activeViewTab.value) {
      applyViewTab(nextTab, { persist: false });
    }
  });
  window.addEventListener("storage", onWindowStorageChanged);
});

// 侧边栏 B 站视频标签页：悬停预览卡、右键菜单与向下展开的 7 行内联字幕
interface SpBiliPreviewMeta {
  title: string;
  cover: string;
  author: string;
  duration: number;
}
interface SpBiliSubState {
  loading: boolean;
  error: string;
  cues: SubtitleCueItem[];
}
const biliPreviewCache = new Map<string, SpBiliPreviewMeta>();
const biliSubCache = new Map<string, SpBiliSubState>();
const hoveredBiliTab = ref<{ tab: PopupTab; bvid: string; meta: SpBiliPreviewMeta | null; top: number; left: number; width: number } | null>(null);
const biliTabMenu = ref<{ tab: PopupTab; kind: "bili" | "github"; bvid?: string; repo?: string; x: number; y: number } | null>(null);
const expandedBiliSub = ref<{ tabId: number; bvid: string; title: string; loading: boolean; error: string; cues: SubtitleCueItem[]; currentTime: number } | null>(null);
let biliPreviewShowTimer: ReturnType<typeof setTimeout> | null = null;
let biliPreviewHideTimer: ReturnType<typeof setTimeout> | null = null;
let biliSubPollTimer: ReturnType<typeof setInterval> | null = null;

function stopBiliSubPoll(): void {
  if (biliSubPollTimer) {
    clearInterval(biliSubPollTimer);
    biliSubPollTimer = null;
  }
}

async function pollBiliSubTime(tabId: number): Promise<void> {
  if (!chrome?.scripting?.executeScript) return;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const video = document.querySelector("video") as HTMLVideoElement | null;
        return video && Number.isFinite(video.currentTime) ? video.currentTime : null;
      },
    });
    const t = results?.[0]?.result;
    if (typeof t === "number" && expandedBiliSub.value?.tabId === tabId) {
      expandedBiliSub.value.currentTime = t;
    }
  } catch {
    // 目标标签页不可访问或已关闭时静默忽略
  }
}

function startBiliSubPoll(tabId: number): void {
  stopBiliSubPoll();
  void pollBiliSubTime(tabId);
  biliSubPollTimer = setInterval(() => {
    if (!expandedBiliSub.value || expandedBiliSub.value.tabId !== tabId) {
      stopBiliSubPoll();
      return;
    }
    void pollBiliSubTime(tabId);
  }, 450);
}

async function seekExpandedBiliSub(seconds: number): Promise<void> {
  const cur = expandedBiliSub.value;
  if (!cur || !chrome?.scripting?.executeScript) return;
  cur.currentTime = seconds;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: cur.tabId },
      args: [Math.max(0, seconds - 0.1)],
      func: (targetTime: number) => {
        const video = document.querySelector("video") as HTMLVideoElement | null;
        if (video) {
          video.currentTime = targetTime;
          void video.play().catch(() => {});
        }
      },
    });
  } catch {
    // 忽略无权或已关闭的页面
  }
}

function extractBiliBvid(url?: string): string {
  const m = String(url || "").match(/bilibili\.com\/video\/(BV[0-9A-Za-z]+)/i);
  return m ? m[1] : "";
}

function formatSpDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

function scheduleBiliPreview(tab: PopupTab, event: MouseEvent): void {
  const bvid = extractBiliBvid(tab.url);
  if (!bvid) return;
  if (biliPreviewHideTimer) { clearTimeout(biliPreviewHideTimer); biliPreviewHideTimer = null; }
  if (biliPreviewShowTimer) { clearTimeout(biliPreviewShowTimer); biliPreviewShowTimer = null; }
  const anchor = event.currentTarget as HTMLElement | null;
  if (!anchor) return;
  const rect = anchor.getBoundingClientRect();
  biliPreviewShowTimer = setTimeout(() => {
    const width = Math.min(280, Math.max(200, window.innerWidth - 20));
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow > 210 ? rect.bottom + 6 : Math.max(8, rect.top - 204);
    const cached = biliPreviewCache.get(bvid) || null;
    hoveredBiliTab.value = { tab, bvid, meta: cached, top, left, width };
    if (!cached) {
      void bilibiliService.getVideoView(bvid).then((data) => {
        if (!data) return;
        const meta: SpBiliPreviewMeta = {
          title: String(data.title || tab.title || bvid),
          cover: String(data.pic || ""),
          author: String(data.owner?.name || ""),
          duration: Number(data.duration) || 0,
        };
        biliPreviewCache.set(bvid, meta);
        if (hoveredBiliTab.value?.bvid === bvid) {
          hoveredBiliTab.value = { ...hoveredBiliTab.value, meta };
        }
      }).catch(() => {});
    }
  }, 150);
}

function cancelBiliPreviewHide(): void {
  if (biliPreviewHideTimer) { clearTimeout(biliPreviewHideTimer); biliPreviewHideTimer = null; }
}

function clearBiliPreview(): void {
  if (biliPreviewShowTimer) { clearTimeout(biliPreviewShowTimer); biliPreviewShowTimer = null; }
  if (biliPreviewHideTimer) clearTimeout(biliPreviewHideTimer);
  biliPreviewHideTimer = setTimeout(() => {
    hoveredBiliTab.value = null;
  }, 120);
}

const GITHUB_RESERVED_SEGMENTS = new Set([
  "settings", "notifications", "explore", "trending", "topics", "search",
  "marketplace", "sponsors", "login", "signup", "features", "pricing",
  "orgs", "users", "issues", "pulls", "codespaces", "discussions",
]);

function extractGitHubRepo(url?: string): string {
  const m = String(url || "").match(/^https?:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9_.-]{1,100})(?:[/?#]|$)/i);
  if (!m) return "";
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, "");
  if (GITHUB_RESERVED_SEGMENTS.has(owner.toLowerCase()) || repo === "." || repo === "..") return "";
  return `${owner}/${repo}`;
}

function openBiliTabMenu(tab: PopupTab, event: MouseEvent): void {
  const bvid = extractBiliBvid(tab.url);
  if (bvid) {
    event.preventDefault();
    event.stopPropagation();
    hoveredBiliTab.value = null;
    biliTabMenu.value = {
      tab,
      kind: "bili",
      bvid,
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - 136)),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - 52)),
    };
    return;
  }
  const repo = extractGitHubRepo(tab.url);
  if (repo) {
    event.preventDefault();
    event.stopPropagation();
    hoveredBiliTab.value = null;
    biliTabMenu.value = {
      tab,
      kind: "github",
      repo,
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - 136)),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - 52)),
    };
  }
}

async function locateGitHubRepoFromMenu(): Promise<void> {
  const ctx = biliTabMenu.value;
  if (!ctx || ctx.kind !== "github" || !ctx.repo) return;
  closeBiliTabMenu();
  const target = ctx.repo.toLowerCase();
  try {
    const data = await readExtensionStorage(["ghStarredCache"]);
    const raw = data?.ghStarredCache as any;
    const list: any[] = [];
    if (raw?.pages && typeof raw.pages === "object") {
      for (const items of Object.values(raw.pages)) {
        if (Array.isArray(items)) list.push(...items);
      }
    } else if (Array.isArray(raw)) {
      list.push(...raw);
    } else if (Array.isArray(raw?.repos)) {
      list.push(...raw.repos);
    } else if (Array.isArray(raw?.items)) {
      list.push(...raw.items);
    }
    const found = list.some((r) => String(r?.full_name || r?.fullName || "").toLowerCase() === target);
    if (!found) {
      showNotice("未收藏该仓库", true);
      return;
    }
    const newtabUrl = chrome.runtime.getURL("newtab.html");
    const existingTabs = await chrome.tabs.query({ url: `${newtabUrl}*` });
    const homeTab = existingTabs.find((t: any) => Number.isInteger(t?.id));
    if (homeTab?.id !== undefined) {
      if (Number.isInteger(homeTab.windowId)) {
        await chrome.windows.update(homeTab.windowId, { focused: true }).catch(() => {});
      }
      await chrome.tabs.update(homeTab.id, { active: true });
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("tab-project-locate-star");
        ch.postMessage({ repo: target });
        ch.close();
      }
      return;
    }
    const url = new URL(newtabUrl);
    url.searchParams.set("locateStar", target);
    await chrome.tabs.create({ url: url.href, active: true });
  } catch {
    showNotice("读取星标列表失败", true);
  }
}

function closeBiliTabMenu(): void {
  biliTabMenu.value = null;
}

function onBiliMenuKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && biliTabMenu.value) {
    event.preventDefault();
    event.stopPropagation();
    closeBiliTabMenu();
  }
}

async function openBiliSubFromMenu(): Promise<void> {
  const ctx = biliTabMenu.value;
  if (!ctx || ctx.kind !== "bili" || !ctx.bvid || ctx.tab.id === undefined) return;
  const bvid = ctx.bvid;
  closeBiliTabMenu();
  const tabId = ctx.tab.id;
  if (expandedBiliSub.value?.tabId === tabId) {
    closeExpandedBiliSub();
    return;
  }
  const cached = biliSubCache.get(bvid);
  expandedBiliSub.value = {
    tabId,
    bvid,
    title: ctx.tab.title || bvid,
    loading: !cached,
    error: cached?.error || "",
    cues: cached?.cues || [],
    currentTime: 0,
  };
  startBiliSubPoll(tabId);
  if (cached) return;
  try {
    const res = await bilibiliService.fetchVideoSubtitleDetails(bvid);
    const next: SpBiliSubState = res.ok && res.cues.length
      ? { loading: false, error: "", cues: res.cues }
      : { loading: false, error: res.reason || "该视频暂无可用字幕轨道", cues: [] };
    biliSubCache.set(bvid, next);
    if (expandedBiliSub.value?.tabId === ctx.tab.id) {
      expandedBiliSub.value = {
        ...expandedBiliSub.value,
        loading: false,
        error: next.error,
        cues: next.cues,
      };
    }
  } catch (err: any) {
    if (expandedBiliSub.value?.tabId === ctx.tab.id) {
      expandedBiliSub.value = {
        ...expandedBiliSub.value,
        loading: false,
        error: err?.message || "字幕加载失败",
      };
    }
  }
}

function closeExpandedBiliSub(): void {
  stopBiliSubPoll();
  expandedBiliSub.value = null;
}

onUnmounted(() => {
  stopBiliSubPoll();
  window.removeEventListener("pointerdown", closeBiliTabMenu);
  window.removeEventListener("keydown", onBiliMenuKeydown);
  if (biliPreviewShowTimer) clearTimeout(biliPreviewShowTimer);
  if (biliPreviewHideTimer) clearTimeout(biliPreviewHideTimer);
  cancelTodoistReads();
  clearTimeout(noticeTimer);
  clearTimeout(tabsDebounceTimer);
  if (viewTransitionTimer) {
    clearTimeout(viewTransitionTimer);
    viewTransitionTimer = null;
  }
  if (bootTimer) {
    clearTimeout(bootTimer);
    bootTimer = null;
  }
  window.removeEventListener("storage", onWindowStorageChanged);
  unwatchSidePanelStorage?.();
  unwatchSidePanelStorage = undefined;
  if (typeof chrome !== "undefined" && chrome?.bookmarks) {
    clearTimeout(pagesTimer);
    chrome.bookmarks.onCreated?.removeListener(schedulePagesRefresh);
    chrome.bookmarks.onRemoved?.removeListener(schedulePagesRefresh);
    chrome.bookmarks.onChanged?.removeListener(schedulePagesRefresh);
    chrome.bookmarks.onMoved?.removeListener(schedulePagesRefresh);
  }
  if (typeof chrome !== "undefined" && chrome?.tabs) {
    chrome.tabs.onActivated?.removeListener(debouncedOnTabsChanged);
    chrome.tabs.onUpdated?.removeListener(debouncedOnTabsChanged);
    chrome.tabs.onCreated?.removeListener(debouncedOnTabsChanged);
    chrome.tabs.onRemoved?.removeListener(debouncedOnTabsChanged);
  }
});
</script>

<template>
  <div class="sp-app-root">
    <!-- 顶栏：网页快捷工具箱与直通主页 -->
    <header class="sp-global-nav">
      <div class="sp-nav-title">
        <span class="sp-nav-title-icon">⚡</span>
        <span class="sp-nav-title-text">{{ t('sidepanel.title') }}</span>
      </div>
      <div class="sp-nav-actions">
        <div class="sp-nav-view-indicator" aria-live="polite">
          <span class="sp-nav-view-label">{{ currentViewLabel }}</span>
          <span class="sp-nav-view-dots" aria-hidden="true">
            <span
              v-for="tab in enabledViewTabs"
              :key="tab"
              class="sp-nav-view-dot"
              :class="{ active: activeViewTab === tab }"
            />
          </span>
        </div>
        <WindowControls
          v-if="props.inDrawer"
          :show-close="true"
          :close-title="t('sidepanel.closeDrawerTip')"
          @close="openDashboard"
        />
        <button
          v-else
          type="button"
          class="sp-nav-icon-btn"
          :title="t('sidepanel.openDashboardTip')"
          @click="openDashboard"
        >
          ⌂
        </button>
      </div>
    </header>

    <!-- 核心视图：图片收集箱与网页工具合为一体 -->
    <main class="sp-viewport sp-view-tools">
      <!-- 1. 当前网页指示卡片（集成收藏与保存分区切换） -->
      <div class="sp-page-card">
        <div class="sp-page-ico">
          <img v-if="webIconVisible && currentWebTab?.favIconUrl" :src="currentWebTab.favIconUrl" alt="" />
          <span v-else>🌐</span>
        </div>
        <div class="sp-page-meta">
          <small>{{ t('sidepanel.activeTab') }}</small>
          <strong :title="currentWebTab?.title">{{ currentWebTab?.title || t('sidepanel.readingPage') }}</strong>
          <span>{{ currentHost || t('sidepanel.internalPage') }}</span>
        </div>
        <div class="sp-page-actions">
          <button
            class="sp-collect-btn"
            type="button"
            :disabled="busy"
            :title="isWebTab(currentWebTab) ? t('sidepanel.collectTipWeb', { page: targetPage }) : t('sidepanel.collectTipManual', { page: targetPage })"
            @click="saveCurrentPage"
          >
            {{ t('sidepanel.collectBtn') }}
          </button>
          <button
            class="sp-target-picker-btn"
            type="button"
            :class="{ active: pagePickerOpen }"
            :title="t('sidepanel.switchTargetPartitionTip', { page: getPageDisplayName(targetPage) })"
            @click="pagePickerOpen = !pagePickerOpen"
          >
            <span class="picker-label">{{ getPageDisplayName(targetPage) }}</span>
            <span class="picker-arrow">{{ pagePickerOpen ? '▲' : '▼' }}</span>
          </button>
        </div>
      </div>

      <!-- 分区快速切换气泡菜单 -->
      <div v-show="pagePickerOpen" class="sp-page-picker-dropdown">
        <div class="dropdown-header">
          <span>{{ t('sidepanel.switchTargetPartition') }}</span>
          <button type="button" :title="t('common.close')" @click="pagePickerOpen = false"><AppIcon name="close" :size="13" /></button>
        </div>
        <div class="dropdown-list">
          <button
            v-for="p in launcherPages"
            :key="p"
            type="button"
            class="dropdown-item"
            :class="{ selected: p === targetPage }"
            @click="selectTargetPage(p)"
          >
            <span class="item-icon"><AppIcon :name="getPageIconName(p)" :size="13" /></span>
            <span class="item-text">{{ getPageDisplayName(p) }}</span>
            <span v-if="p === targetPage" class="item-check">✓</span>
          </button>
        </div>
      </div>

      <!-- 手动添加面板 -->
      <div v-show="manualOpen" class="sp-manual-panel">
        <div class="manual-head">
          <span>{{ t('sidepanel.manualInputTitle') }}</span>
          <button type="button" @click="manualOpen = false"><AppIcon name="close" :size="13" /></button>
        </div>
        <input
          ref="manualUrlInput"
          v-model="manualUrl"
          type="text"
          :placeholder="t('sidepanel.manualUrlPlaceholder')"
          @keydown="onImeEnter($event, submitManualLink)"
        />
        <input
          v-model="manualTitle"
          type="text"
          :placeholder="t('sidepanel.manualTitlePlaceholder')"
          @keydown="onImeEnter($event, submitManualLink)"
        />
        <button class="manual-submit-btn" type="button" :disabled="busy" @click="submitManualLink">
          {{ t('sidepanel.manualConfirmBtn') }}
        </button>
      </div>

      <!-- 3. 下半区切换：打开的标签页、Todoist 待办 与 AI 助手 -->
      <div class="sp-tab-switcher-card">
        <!-- 视图 A：打开的标签页（默认激活） -->
        <div
          v-show="activeViewTab === 'tabs'"
          class="sp-switcher-view-content"
          :class="{ 'sp-enter-prev': viewTransitionDir === 'prev', 'sp-enter-next': viewTransitionDir === 'next' }"
        >
          <div class="sp-view-subheader">
            <span class="subheader-title">{{ t('sidepanel.aggregation', { count: domainGroups.length }) }}</span>
            <button
              type="button"
              class="sp-tab-refresh-btn"
              :title="t('sidepanel.refreshTabsTip')"
              @click.stop="loadOpenTabs"
            >
              {{ t('sidepanel.refreshTabs') }}
            </button>
          </div>

          <div v-if="tabLoading" class="tab-status-box muted small">
            <span>{{ t('sidepanel.loadingTabs') }}</span>
          </div>
          <div v-else-if="flatTabs.length === 0" class="tab-status-box muted small">
            <span>{{ t('sidepanel.noTabs') }}</span>
          </div>
          <div v-else class="tab-group-container">
            <div v-for="grp in domainGroups" :key="grp.domain" class="tab-group-block">
              <div class="tab-group-header" @click="toggleDomainCollapse(grp.domain)">
                <span class="grp-toggle-arrow">{{ isDomainCollapsed(grp.domain) ? '▶' : '▼' }}</span>
                <img
                  v-if="grp.favIconUrl && !grp.favIconUrl.startsWith('chrome://')"
                  :src="grp.favIconUrl"
                  class="grp-favicon"
                  alt=""
                  loading="lazy"
                  @error="($event.target as HTMLElement).style.display = 'none'"
                />
                <span v-else class="grp-favicon-fallback">🌐</span>
                <strong class="grp-domain-title">{{ grp.domainTitle }}</strong>
                <small class="grp-domain-sub" v-if="grp.domain !== 'tab-project' && grp.domain !== grp.domainTitle && !grp.domainTitle.includes(grp.domain)">
                  ({{ grp.domain }})
                </small>
                <span class="grp-count-badge">{{ grp.tabs.length }}</span>
              </div>

              <div v-if="!isDomainCollapsed(grp.domain)" class="tab-group-items">
                <template v-for="tab in grp.tabs" :key="tab.id">
                  <div
                    class="tab-tree-row"
                    :class="{ 'is-active-tab': tab.active, 'is-bili-sub-open': expandedBiliSub?.tabId === tab.id }"
                    :title="extractBiliBvid(tab.url) ? '' : `${tab.title}\n${tab.url}`"
                    @click="handleSwitchTab(tab)"
                    @mouseenter="scheduleBiliPreview(tab, $event)"
                    @mouseleave="clearBiliPreview"
                    @contextmenu="openBiliTabMenu(tab, $event)"
                  >
                    <img
                      v-if="tab.favIconUrl && !tab.favIconUrl.startsWith('chrome://')"
                      :src="tab.favIconUrl"
                      class="tab-favicon"
                      alt=""
                      loading="lazy"
                      @error="($event.target as HTMLElement).style.display = 'none'"
                    />
                    <span v-else class="tab-favicon-fallback">🌐</span>
                    <span class="tab-title-text">{{ tab.title || t('sidepanel.unnamedPage') }}</span>
                    <span v-if="tab.active" class="tab-current-pill">{{ t('sidepanel.currentTabPill') }}</span>
                    <button
                      type="button"
                      class="tab-close-btn"
                      :title="t('sidepanel.closeTabTip')"
                      @click.stop="handleCloseTab(tab.id)"
                    >
                      <AppIcon name="close" :size="11" />
                    </button>
                  </div>
                  <div v-if="expandedBiliSub && expandedBiliSub.tabId === tab.id" class="sp-bili-sub-drawer" @click.stop>
                    <div class="sp-bili-sub-head">
                      <span class="sp-bili-sub-title">字幕 · {{ expandedBiliSub.bvid }}</span>
                      <button type="button" class="sp-bili-sub-close" title="关闭字幕" aria-label="关闭字幕" @click.stop="closeExpandedBiliSub">
                        <AppIcon name="close" :size="12" />
                      </button>
                    </div>
                    <div class="sp-bili-sub-body">
                      <BiliSubtitleCuesView
                        :cues="expandedBiliSub.cues"
                        :current-time="expandedBiliSub.currentTime"
                        :loading="expandedBiliSub.loading"
                        :error="expandedBiliSub.error"
                        :auto-follow="true"
                        @seek="seekExpandedBiliSub"
                      />
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>

        <!-- 视图 B：Todoist 待办看板 -->
        <div
          v-if="todoistEnabled"
          v-show="activeViewTab === 'todoist'"
          class="sp-switcher-view-content todoist-view-body"
          :class="{ 'sp-enter-prev': viewTransitionDir === 'prev', 'sp-enter-next': viewTransitionDir === 'next' }"
        >
          <div class="sp-view-subheader">
            <span class="subheader-title">{{ currentMountedColumn ? currentMountedColumn.title : t('common.loading') }}</span>
            <button
              type="button"
              class="todoist-switch-btn"
              :title="t('sidepanel.todoistSwitchTip')"
              @click.stop="sectionPickerOpen = !sectionPickerOpen"
            >
              {{ t('sidepanel.todoistSwitchBtn') }}
            </button>
          </div>

          <!-- 切换板块下拉面板 -->
          <div v-show="sectionPickerOpen" class="sp-page-picker-dropdown todoist-section-dropdown">
            <div class="dropdown-header">
              <span>{{ t('sidepanel.todoistSectionHeader') }}</span>
              <button type="button" :title="t('common.close')" @click="sectionPickerOpen = false"><AppIcon name="close" :size="13" /></button>
            </div>
            <div class="dropdown-list">
              <button
                v-for="s in availableSections"
                :key="s.key"
                type="button"
                class="dropdown-item"
                :class="{ selected: s.key === currentMountKey }"
                @click="selectMountSection(s)"
              >
                <span class="item-text">{{ s.label }}</span>
                <span v-if="s.key === currentMountKey" class="item-check">✓</span>
              </button>
            </div>
          </div>

          <!-- 随手记极速添加行 -->
          <div class="todoist-quick-add-row">
            <input
              v-model="newTodoText"
              type="text"
              :placeholder="t('sidepanel.todoistQuickInput')"
              class="todoist-quick-input"
              @keydown="onImeEnter($event, submitQuickTodo)"
            />
            <button
              type="button"
              class="todoist-quick-submit"
              :disabled="!newTodoText.trim()"
              @click="submitQuickTodo"
            >
              {{ t('sidepanel.todoistAddBtn') }}
            </button>
          </div>

          <!-- 板块内任务列表 (勾选即划去并完成) -->
          <div v-if="currentMountedColumn && currentMountedColumn.tasks.length" class="todoist-tasks-scroll">
            <div
              v-for="task in currentMountedColumn.tasks"
              :key="task.id"
              class="todoist-task-item"
              :class="{ completed: task.completed }"
            >
              <button
                type="button"
                class="todoist-checkbox"
                :class="{ checked: task.completed }"
                :title="task.completed ? t('sidepanel.todoistCheckDone') : t('sidepanel.todoistCheckTip')"
                @click="onToggleTodoCheck(task)"
              >
                <span v-if="task.completed">✓</span>
              </button>
              <div class="todoist-task-content" :title="task.content">
                <span class="todoist-task-title">{{ task.content }}</span>
                <span v-if="task.dueText" class="todoist-task-due">📅 {{ task.dueText }}</span>
              </div>
            </div>
          </div>
          <EmptyState
            v-else-if="todoLoading"
            compact
            variant="loading"
            :description="t('sidepanel.todoistLoading')"
          />
          <EmptyState
            v-else
            compact
            icon-name="check"
            :description="t('sidepanel.todoistEmpty')"
          />
        </div>

        <!-- 视图 C：新标签页影音控制（网易云 / 莱茵唱片 / B站电台 / B站视频） -->
        <div
          v-if="musicEnabled && musicTabMounted"
          v-show="activeViewTab === 'music'"
          class="sp-switcher-view-content sp-music-view-wrap"
          :class="{ 'sp-enter-prev': viewTransitionDir === 'prev', 'sp-enter-next': viewTransitionDir === 'next' }"
        >
          <SidePanelMusicControl :active="activeViewTab === 'music' && isPanelVisible" :in-drawer="props.inDrawer" @notify="showNotice" />
        </div>

        <!-- 视图 D：侧边栏 AI 助手 -->
        <div
          v-if="aiEnabled && aiTabMounted"
          v-show="activeViewTab === 'ai'"
          class="sp-switcher-view-content sp-ai-view-wrap"
          :class="{ 'sp-enter-prev': viewTransitionDir === 'prev', 'sp-enter-next': viewTransitionDir === 'next' }"
        >
          <SidePanelAiChat :active="activeViewTab === 'ai' && isPanelVisible" @notify="showNotice" />
        </div>
      </div>
    </main>

    <!-- 左右边缘悬浮点击切换按钮（循环切换 网页 / 清单 / AI 视图） -->
    <button
      type="button"
      v-if="enabledViewTabs.length > 1"
      class="sp-edge-switch-btn is-prev"
      :title="prevViewTip"
      :aria-label="prevViewTip"
      @click="stepViewTab(-1)"
    >
      <AppIcon name="chevron-left" :size="14" />
    </button>
    <button
      type="button"
      v-if="enabledViewTabs.length > 1"
      class="sp-edge-switch-btn is-next"
      :title="nextViewTip"
      :aria-label="nextViewTip"
      @click="stepViewTab(1)"
    >
      <AppIcon name="chevron-right" :size="14" />
    </button>

    <!-- 底部拟物通知气泡 -->
    <div v-show="notice" class="sp-toast" :class="{ bad: noticeBad }">
      {{ notice }}
    </div>

    <!-- 侧边栏 B 站视频悬停预览卡 -->
    <Teleport to="body">
      <div
        v-if="hoveredBiliTab"
        class="sp-bili-preview-card"
        :style="{ top: `${hoveredBiliTab.top}px`, left: `${hoveredBiliTab.left}px`, width: `${hoveredBiliTab.width}px` }"
        role="tooltip"
        @mouseenter="cancelBiliPreviewHide"
        @mouseleave="clearBiliPreview"
        @click="handleSwitchTab(hoveredBiliTab.tab); hoveredBiliTab = null"
      >
        <div class="sp-bili-preview-thumb">
          <img
            v-if="hoveredBiliTab.meta?.cover"
            :src="toHttpsUrl(hoveredBiliTab.meta.cover)"
            :alt="hoveredBiliTab.meta.title || hoveredBiliTab.tab.title"
            referrerpolicy="no-referrer"
          />
          <div v-else class="sp-bili-preview-fallback">B站视频</div>
          <span v-if="hoveredBiliTab.meta?.duration" class="sp-bili-preview-duration">
            {{ formatSpDuration(hoveredBiliTab.meta.duration) }}
          </span>
        </div>
        <div class="sp-bili-preview-info">
          <div class="sp-bili-preview-title">{{ hoveredBiliTab.meta?.title || hoveredBiliTab.tab.title }}</div>
          <div class="sp-bili-preview-meta">
            <span>{{ hoveredBiliTab.meta?.author || 'B站视频' }}</span>
            <span>右键查看字幕</span>
          </div>
        </div>
      </div>

      <div
        v-if="biliTabMenu"
        class="sp-bili-ctx-menu"
        role="menu"
        :style="{ left: `${biliTabMenu.x}px`, top: `${biliTabMenu.y}px` }"
        @pointerdown.stop
        @contextmenu.prevent.stop
      >
        <button
          v-if="biliTabMenu.kind === 'bili'"
          type="button"
          class="sp-bili-ctx-item"
          role="menuitem"
          @click="openBiliSubFromMenu"
        >
          字幕
        </button>
        <button
          v-else-if="biliTabMenu.kind === 'github'"
          type="button"
          class="sp-bili-ctx-item"
          role="menuitem"
          @click="locateGitHubRepoFromMenu"
        >
          定位到
        </button>
      </div>
    </Teleport>

    <!-- 独立侧栏模式下挂载统一看图与记事本查看器（内嵌抽屉复用主页面 AppOverlays） -->
    <FloatingImageViewer v-if="mountStandaloneImageViewer" />
    <FloatingDocumentViewer v-if="mountStandaloneDocumentViewer" />
  </div>
</template>

<style scoped src="./side-panel.css"></style>
