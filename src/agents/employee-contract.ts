import type { PiThinkingLevel } from '../services/native-bridge.service';

export const DIGITAL_EMPLOYEES_KEY = 'digitalEmployeesV1';
export const DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY = 'digitalEmployeeOrganizerSeededV1';
export const DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY = 'digitalEmployeeSiteFinderSeededV1';
export const DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY = 'digitalEmployeeGitHubOrganizerSeededV1';
export const EMPLOYEE_RUN_LOG_KEY = 'digitalEmployeeRunsV1';
export const EMPLOYEE_LIVE_PEEK_KEY = 'digitalEmployeeLivePeekV1';
export const EMPLOYEE_SHARE_FORMAT = 'tab-project-employee-v1';
export const EMPLOYEE_WORKER_STAMP = 'github-organizer-v8';

export type EmployeeSourceKind =
  | 'bili-toview'
  | 'bili-fav'
  | 'bili-history'
  | 'workspace-organizer'
  | 'github-organizer'
  | 'site-finder';
export type EmployeeAnalyzer = 'native-pi' | 'deepseek';
export type EmployeeDecisionMode = 'llm-fast';
export type EmployeeSkillId =
  | 'bili.source'
  | 'bili.info'
  | 'bili.comments'
  | 'bili.subtitle'
  | 'library.save'
  | 'notify.high_value'
  | 'bookmarks.read'
  | 'launcher.read'
  | 'organizer.plan'
  | 'github.stars.read'
  | 'github.folders.plan'
  | 'site.recall';

export interface EmployeeSkillDescriptor {
  id: EmployeeSkillId;
  name: string;
  description: string;
}

export const AVAILABLE_EMPLOYEE_SKILLS: readonly EmployeeSkillDescriptor[] = [
  { id: 'bili.source', name: 'B站数据源读取', description: '读取稍后再看、指定收藏夹或播放历史视频列表' },
  { id: 'bili.info', name: '视频简介与分P工具', description: '允许员工自主调用工具查看完整简介、分区、播放点赞与分P列表' },
  { id: 'bili.comments', name: '评论区置顶/热评工具', description: '允许员工自主调用工具查看置顶课代表总结、热评口碑与勘误' },
  { id: 'bili.subtitle', name: '字幕分段按需读取工具', description: '允许员工自主按分 P 和页码按需抓取消化字幕全文' },
  { id: 'library.save', name: '沉淀至资料库', description: '将通过阈值的高价值拆解按分类写入「资料库 → 文章」' },
  { id: 'notify.high_value', name: '高价值静默通知', description: '生成深度笔记后向工作区通知中心追加提醒' },
  { id: 'bookmarks.read', name: '浏览器书签树读取', description: '只读读取 Chrome 书签栏与其他书签目录树用于分类盘点' },
  { id: 'launcher.read', name: '桌面分类与书签读取', description: '只读读取新标签页分区、大/小文件夹、嵌套层级与书签卡片' },
  { id: 'organizer.plan', name: '整理提案（审批后生效）', description: '输出分步桌面/书签整理提案，每一步需用户点击审核后才写入' },
  { id: 'github.stars.read', name: 'GitHub Star 与分组只读盘点', description: '只读读取本地缓存的 GitHub Star 仓库、简介、语言、Topic 与已有本地文件夹结构' },
  { id: 'github.folders.plan', name: 'GitHub 仓库分类提案（审批后生效）', description: '输出分步新建文件夹、归类/移动仓库或重命名文件夹提案，每一步确认后才写入本地分组' },
  { id: 'site.recall', name: '记忆找站与推荐', description: '根据模糊记忆描述在书签与桌面分类中召回匹配项，未找到时推荐外部入口' },
];

export interface EmployeeFeedbackExample {
  id: string;
  title: string;
  verdict: 'keep' | 'skip';
  category: string;
  note?: string;
  createdAt: number;
}

export interface DigitalEmployee {
  id: string;
  name: string;
  role: string;
  description: string;
  accentColor: string;
  enabled: boolean;
  source: {
    kind: EmployeeSourceKind;
    folderId?: string;
    folderTitle?: string;
  };
  runtime: {
    analyzer: EmployeeAnalyzer;
    model?: string;
    piModel?: string;
    piThinking?: PiThinkingLevel;
    decisionMode: EmployeeDecisionMode;
    jevEndpoint?: string;
  };
  prompt: {
    systemPrompt: string;
    reportTemplate: string;
  };
  skills: EmployeeSkillId[];
  customSkillInstructions: string;
  decisionGate: {
    worthQuestion: string;
    minScore: number;
    categories: string[];
    skipCategories: string[];
    skipWithoutSubtitle: boolean;
    retryOnSkip: boolean;
  };
  schedulePolicy: {
    intervalMinutes: number;
    dailyLimit: number;
    maxFetchItems: number;
  };
  ownerFeedback: EmployeeFeedbackExample[];
  createdAt: number;
  updatedAt: number;
  lastRunAt?: number;
  lastError?: string;
  nextEligibleAt?: number;
}

export type EmployeeRunStatus = 'analyzed' | 'skipped-gate' | 'skipped-no-sub' | 'error';

export interface EmployeeToolTraceStep {
  tool: string;
  summary: string;
  ok: boolean;
}

export type PeekCursorTarget =
  | 'folder'
  | 'video-card'
  | 'tab-info'
  | 'info-desc'
  | 'tab-comments'
  | 'comments-list'
  | 'tab-subtitle'
  | 'subtitle-lines'
  | 'decision-badge'
  | 'library-save'
  | 'org-partitions'
  | 'org-folders'
  | 'org-links'
  | 'org-bookmarks'
  | 'org-approval';

export type PeekPhase = 'source' | 'info' | 'comments' | 'subtitle' | 'analyzing' | 'done' | 'skipped' | 'error';

export type OrganizerActionType =
  | 'create_bookmark_folder'
  | 'move_bookmark'
  | 'rename_folder'
  | 'rename_link'
  | 'remove_folder'
  | 'merge_folders';

export type OrganizerFolderSize = 'small' | 'medium' | 'large';
export type OrganizerStepStatus = 'pending' | 'applying' | 'applied' | 'skipped' | 'error' | 'undoing' | 'undone';

export interface OrganizerUndoReceipt {
  kind: 'bookmark-move' | 'bookmark-folder' | 'bookmark-rename';
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  bookmarkId?: string;
  parentId?: string;
  index?: number;
  title?: string;
}


export interface OrganizerPlanStep {
  id: string;
  order: number;
  type: OrganizerActionType;
  title: string;
  reason?: string;
  status: OrganizerStepStatus;
  appliedAt?: number;
  errorMessage?: string;
  dependsOn?: string[];
  refs?: Partial<Record<'bookmarkParent' | 'bookmarkTarget', string>>;
  result?: { bookmarkFolderId?: string };
  undo?: OrganizerUndoReceipt;
  expected?: { url: string; title: string; parentId?: string };
  params: {
    scope?: 'bookmarks';
    sourceFolder?: string;
    sourceLabel?: string;
    newName?: string;
    folderName?: string;
    parentBookmarkId?: string;
    parentBookmarkPath?: string;
    targetBookmarkPath?: string;
    bookmarkId?: string;
    bookmarkTitle?: string;
    bookmarkUrl?: string;
    targetFolder?: string;
  };
}

export interface OrganizerWorkspaceSnapshot {
  capturedAt: number;
  bookmarkFolders: Array<{ id: string; title: string; parentId?: string; path: string; childCount: number }>;
  bookmarks: Array<{ id: string; title: string; url: string; parentId?: string; folderPath: string }>;
}

export type GitHubOrganizerActionType =
  | 'create_folder'
  | 'assign_repo'
  | 'move_repo'
  | 'rename_folder'
  | 'remove_folder';

export interface GitHubOrganizerUndoReceipt {
  kind: 'gh-folder-create' | 'gh-repo-assign' | 'gh-repo-move' | 'gh-folder-rename' | 'gh-folder-remove';
  owner: string;
  groupId?: string;
  groupName?: string;
  section?: string;
  pinned?: boolean;
  repoFullName?: string;
  prevGroupIds?: string[];
  prevMemberships?: Record<string, string[]>;
}

export interface GitHubOrganizerPlanStep {
  id: string;
  order: number;
  type: GitHubOrganizerActionType;
  title: string;
  reason?: string;
  status: OrganizerStepStatus;
  appliedAt?: number;
  errorMessage?: string;
  dependsOn?: string[];
  undo?: GitHubOrganizerUndoReceipt;
  params: {
    folderName?: string;
    section?: string;
    newName?: string;
    sourceFolder?: string;
    targetFolder?: string;
    repoFullName?: string;
    repoDescription?: string;
  };
}

export interface GitHubOrganizerSnapshot {
  capturedAt: number;
  owner: string;
  sections: string[];
  activeSection: string;
  folders: Array<{ id: string; name: string; section: string; pinned?: boolean; count: number }>;
  repos: Array<{
    fullName: string;
    description: string;
    language: string;
    topics: string[];
    stars: number;
    folders: string[];
  }>;
}

export interface EmployeePeekVideoItem {
  bvid: string;
  title: string;
  author: string;
  cover: string;
  duration: number;
}

export interface EmployeePeekCommentItem {
  isTop?: boolean;
  author: string;
  likes: number;
  message: string;
}

export interface EmployeePeekSnapshot {
  employeeId: string;
  employeeName: string;
  mode?: 'bili' | 'organizer';
  bvid: string;
  active: boolean;
  phase: PeekPhase;
  cursorTarget: PeekCursorTarget;
  cursorLabel: string;
  sourceKind: EmployeeSourceKind;
  sourceTitle: string;
  sourceVideos: EmployeePeekVideoItem[];
  activeVideo?: {
    bvid: string;
    title: string;
    author: string;
    cover: string;
    desc?: string;
    descStatus?: 'loading' | 'loaded' | 'unavailable';
    tname?: string;
    pages?: Array<{ page: number; part: string; durationSec: number }>;
    stat?: { view: number; like: number; coin: number; favorite: number };
  };
  comments?: EmployeePeekCommentItem[];
  subtitleLines?: string[];
  verdict?: { worth: boolean; score: number; category: string; reason: string };
  toolHistory: EmployeeToolTraceStep[];
  timelineSteps?: string[];
  organizerSnapshot?: OrganizerWorkspaceSnapshot;
  organizerSteps?: OrganizerPlanStep[];
  updatedAt: number;
}

export interface SiteFinderMatch {
  id: string;
  source: 'launcher' | 'bookmark';
  title: string;
  url: string;
  location: string;
  confidence: 'high' | 'medium';
  reason: string;
}

export interface SiteFinderRecommendation {
  title: string;
  url: string;
  description: string;
  reason: string;
}

export interface SiteFinderResult {
  query: string;
  summary: string;
  foundInLibrary: boolean;
  searchedCount: number;
  shortlistCount: number;
  matches: SiteFinderMatch[];
  recommendations: SiteFinderRecommendation[];
}

export interface EmployeeRunRecord {
  id: string;
  employeeId: string;
  kind?: 'bili' | 'organizer' | 'github-organizer' | 'site-finder';
  organizerRevision?: number;
  bvid: string;
  title: string;
  author: string;
  url: string;
  status: EmployeeRunStatus;
  engine: 'deepseek' | 'pi' | 'heuristic' | 'none';
  worth: boolean;
  score: number;
  category: string;
  reason: string;
  planSummary?: string;
  planSteps?: OrganizerPlanStep[];
  organizerSnapshot?: OrganizerWorkspaceSnapshot;
  githubPlanSteps?: GitHubOrganizerPlanStep[];
  githubSnapshot?: GitHubOrganizerSnapshot;
  siteFinderQuery?: string;
  siteFinderResult?: SiteFinderResult;
  toolTrace?: EmployeeToolTraceStep[];
  peekFrames?: EmployeePeekSnapshot[];
  articleId?: string;
  errorMessage?: string;
  durationMs: number;
  createdAt: number;
}

export interface EmployeeSharePackage {
  format: typeof EMPLOYEE_SHARE_FORMAT;
  exportedAt: number;
  blueprint: Omit<DigitalEmployee, 'id' | 'enabled' | 'ownerFeedback' | 'createdAt' | 'updatedAt' | 'lastRunAt' | 'lastError' | 'nextEligibleAt'> & {
    ownerFeedback?: EmployeeFeedbackExample[];
  };
}

export function createDefaultBiliEmployee(now = Date.now()): DigitalEmployee {
  return {
    id: 'emp-bili-curator-default',
    name: 'B站分拣研究员',
    role: '后台静默分拣 · 精读沉淀',
    description: '空闲时自动巡检 B 站待看与收藏视频：先过决策漏斗过滤水视频，高价值内容再交由大模型拆解并按分类存进资料库。',
    accentColor: '#0284c7',
    enabled: false,
    source: {
      kind: 'bili-toview',
      folderId: '',
      folderTitle: '稍后再看',
    },
    runtime: {
      analyzer: 'deepseek',
      piThinking: 'medium',
      decisionMode: 'llm-fast',
      jevEndpoint: '',
    },
    prompt: {
      systemPrompt:
        '你是主人的私人视频情报研究员。你可以根据需要自主决定调用哪些工具查看视频简介、分P、评论区（尤其是置顶课代表总结与热评勘误）或字幕原文；过滤情绪煽动与流水账，重点保留原理、架构、实操步骤和关键数据。如果结合简介、评论和字幕判断这个视频水、不值得精读，也可在最终 JSON 中标记 worth=false 跳过沉淀。',
      reportTemplate:
        '## 一句话结论\n\n## 核心要点\n- ...\n\n## 评论区与补充勘误\n\n## 适合进一步行动的建议',
    },
    skills: ['bili.source', 'bili.info', 'bili.comments', 'bili.subtitle', 'library.save', 'notify.high_value'],
    customSkillInstructions: '',
    decisionGate: {
      worthQuestion: '这个视频是否具有清晰的信息增量、方法论或工程实践价值（而非纯情绪吐槽/水时长/标题党）？',
      minScore: 0.65,
      categories: ['AI 与 Agent', '工程与效率', '行业洞察', '娱乐/低信息跳过'],
      skipCategories: ['娱乐/低信息跳过'],
      skipWithoutSubtitle: false,
      retryOnSkip: true,
    },
    schedulePolicy: {
      intervalMinutes: 20,
      dailyLimit: 8,
      maxFetchItems: 15,
    },
    ownerFeedback: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultOrganizerEmployee(now = Date.now()): DigitalEmployee {
  return {
    id: 'emp-workspace-organizer-default',
    name: '桌面与书签整理专员',
    role: '盘点书签与本地网站 · 提案逐条审批',
    description: '只读盘点桌面分类、大文件夹/小文件夹、嵌套层级与浏览器书签；每一步在右侧点击确认后才生效，不自动修改。',
    accentColor: '#0ea5e9',
    enabled: false,
    source: {
      kind: 'workspace-organizer',
      folderId: '',
      folderTitle: '浏览器书签',
    },
    runtime: {
      analyzer: 'deepseek',
      piThinking: 'medium',
      decisionMode: 'llm-fast',
      jevEndpoint: '',
    },
    prompt: {
      systemPrompt: [
        '你是主人的「浏览器书签整理专员」，负责整理浏览器原生书签（Chrome Bookmarks）：',
        '1. 一级目录（书签栏直接子目录）相当于首页的板块分区，子文件夹用于细化主题分类（在首页可展开或调整为大文件夹）。',
        '2. 优先利用已有书签目录；只有缺少合适目录时才建议通过 create_bookmark_folder 新建目录，并通过 move_bookmark 将散落书签归类。',
        '3. 允许对已有非系统根目录的书签目录改名（rename_folder）、移除冗余层级（remove_folder）、合并目录（merge_folders）以及规范书签名称（rename_link），同时保留所有书签与子目录。',
      ].join('\n'),
      reportTemplate: '先说明整体规划思路，再输出有序 JSON 步骤供主人在右侧待办清单逐一点击确认。',
    },
    skills: ['bookmarks.read', 'organizer.plan'],
    customSkillInstructions: '',
    decisionGate: {
      worthQuestion: '哪些散落书签和冗余目录需要归类、重命名或合并到清晰的书签目录结构？',
      minScore: 0.5,
      categories: ['书签目录', '书签归档', '目录合并'],
      skipCategories: [],
      skipWithoutSubtitle: false,
      retryOnSkip: false,
    },
    schedulePolicy: {
      intervalMinutes: 1440,
      dailyLimit: 10,
      maxFetchItems: 40,
    },
    ownerFeedback: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultGitHubOrganizerEmployee(now = Date.now()): DigitalEmployee {
  return {
    id: 'emp-github-organizer-default',
    name: 'GitHub 仓库分类专员',
    role: '盘点 Star 仓库与本地文件夹 · 提案逐条审批',
    description: '只读盘点本地缓存的 GitHub Star 仓库与文件夹层级，直接由大模型生成归类、建夹与迁移提案；每一步确认后才写入本地分组，不改动 GitHub 远端。',
    accentColor: '#10b981',
    enabled: false,
    source: {
      kind: 'github-organizer',
      folderId: '',
      folderTitle: 'GitHub Star 本地分组',
    },
    runtime: {
      analyzer: 'deepseek',
      piThinking: 'medium',
      decisionMode: 'llm-fast',
      jevEndpoint: '',
    },
    prompt: {
      systemPrompt: [
        '你是主人的「GitHub 仓库分类专员」，负责整理本机 GitHub Star 仓库的本地文件夹分类（仅本地归类，不改动远端 Star）：',
        '1. 优先复用已有的本地文件夹（支持 `父文件夹/子文件夹` 层级命名，如 `AI/Agent`、`工具/效率`）；只有缺少合适文件夹时才通过 create_folder 建议新建。',
        '2. 重点将「未分组」的 Star 仓库按领域、技术栈与用途通过 assign_repo 归类到最贴切的文件夹；若已有仓库放错了分类，可用 move_repo 迁移。',
        '3. 如发现命名含糊或重复的本地文件夹，可建议 rename_folder 或 remove_folder（仅限空夹或已迁移完成的冗余夹），确保每个步骤清晰简洁、理由充分。',
      ].join('\n'),
      reportTemplate: '先用 1~2 句话说明整体分类思路，再输出严格 JSON 步骤供主人在右侧待办清单逐条确认。',
    },
    skills: ['github.stars.read', 'github.folders.plan'],
    customSkillInstructions: '',
    decisionGate: {
      worthQuestion: '哪些未分组或错放的 GitHub Star 仓库应归入哪个本地文件夹？',
      minScore: 0.5,
      categories: ['新建文件夹', '仓库归类', '跨夹迁移'],
      skipCategories: [],
      skipWithoutSubtitle: false,
      retryOnSkip: false,
    },
    schedulePolicy: {
      intervalMinutes: 1440,
      dailyLimit: 10,
      maxFetchItems: 40,
    },
    ownerFeedback: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultSiteFinderEmployee(now = Date.now()): DigitalEmployee {
  return {
    id: 'emp-site-finder-default',
    name: '记忆找站专员',
    role: '模糊描述找站 · 未果智能推荐',
    description: '根据你的零碎记忆描述，先用本地多路召回漏斗从浏览器书签中快速筛出候选，再由大模型精准推理匹配；若未找到，主动推荐可靠的外部网站入口。',
    accentColor: '#8b5cf6',
    enabled: false,
    source: {
      kind: 'site-finder',
      folderId: '',
      folderTitle: '浏览器书签',
    },
    runtime: {
      analyzer: 'deepseek',
      piThinking: 'medium',
      decisionMode: 'llm-fast',
      jevEndpoint: '',
    },
    prompt: {
      systemPrompt: [
        '你是主人的「记忆找站专员」。主人经常只记得一个网站的大致用途、外观特征、领域或零碎英文关键词，需要你帮他从已收藏的浏览器书签里找回来。',
        '工作方式：',
        '1. 系统会先通过本地关键词多路召回漏斗初筛出最相关的候选清单；请你结合语义、域名联想和所在文件夹分类，找出 1~5 个最可能的站内命中（matches），说明匹配依据。',
        '2. 绝对不要编造站内原本不存在的 id 或链接。',
        '3. 如果站内候选都不太符合（foundInLibrary = false），或需要补充更顺手的替代工具，请在 recommendations 中推荐 2~4 个真实可靠的知名官方网站/工具入口（必须是明确可访问的 https 网址）。',
      ].join('\n'),
      reportTemplate: '输出严格 JSON，包含 summary、foundInLibrary、matches 与 recommendations。',
    },
    skills: ['bookmarks.read', 'site.recall'],
    customSkillInstructions: '',
    decisionGate: {
      worthQuestion: '哪些书签最符合主人的模糊记忆描述？若没有，推荐哪些外部入口？',
      minScore: 0.45,
      categories: ['站内精准找回', '站内近似候选', '外部推荐入口'],
      skipCategories: [],
      skipWithoutSubtitle: false,
      retryOnSkip: false,
    },
    schedulePolicy: {
      intervalMinutes: 1440,
      dailyLimit: 50,
      maxFetchItems: 45,
    },
    ownerFeedback: [],
    createdAt: now,
    updatedAt: now,
  };
}

const VALID_SKILL_IDS = new Set<EmployeeSkillId>([
  'bili.source',
  'bili.info',
  'bili.comments',
  'bili.subtitle',
  'library.save',
  'notify.high_value',
  'bookmarks.read',
  'launcher.read',
  'organizer.plan',
  'github.stars.read',
  'github.folders.plan',
  'site.recall',
]);

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function cleanHttpUrl(value: unknown): string {
  const raw = cleanString(value, 300);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function resolveEmployeeModel(runtime?: DigitalEmployee['runtime'] | null): string {
  if (!runtime) return '';
  const explicit = cleanString(runtime.model, 120);
  if (explicit) return explicit;
  return runtime.analyzer === 'native-pi' ? cleanString(runtime.piModel, 120) : '';
}

export function normalizeEmployee(input: unknown, now = Date.now()): DigitalEmployee {
  if (!input || typeof input !== 'object') {
    throw new Error('员工配置格式无效。');
  }
  const raw = input as Record<string, any>;
  const defaults = raw.source?.kind === 'workspace-organizer'
    ? createDefaultOrganizerEmployee(now)
    : raw.source?.kind === 'github-organizer'
      ? createDefaultGitHubOrganizerEmployee(now)
      : raw.source?.kind === 'site-finder'
        ? createDefaultSiteFinderEmployee(now)
        : createDefaultBiliEmployee(now);
  const name = cleanString(raw.name, 48);
  if (!name) throw new Error('请输入员工名称。');

  const sourceRaw = (raw.source && typeof raw.source === 'object' ? raw.source : {}) as Record<string, any>;
  const sourceKind: EmployeeSourceKind =
    sourceRaw.kind === 'bili-fav'
    || sourceRaw.kind === 'bili-history'
    || sourceRaw.kind === 'workspace-organizer'
    || sourceRaw.kind === 'github-organizer'
    || sourceRaw.kind === 'site-finder'
      ? sourceRaw.kind
      : 'bili-toview';

  const runtimeRaw = (raw.runtime && typeof raw.runtime === 'object' ? raw.runtime : {}) as Record<string, any>;
  const analyzer: EmployeeAnalyzer = runtimeRaw.analyzer === 'native-pi' ? 'native-pi' : 'deepseek';
  const rawPiModel = cleanString(runtimeRaw.piModel, 120);
  const resolvedModel = cleanString(runtimeRaw.model, 120) || (analyzer === 'native-pi' ? rawPiModel : '');
  const decisionMode: EmployeeDecisionMode = 'llm-fast';
  const jevEndpoint = '';

  const promptRaw = (raw.prompt && typeof raw.prompt === 'object' ? raw.prompt : {}) as Record<string, any>;
  const systemPrompt = cleanString(promptRaw.systemPrompt, 4000, defaults.prompt.systemPrompt);
  const reportTemplate = cleanString(promptRaw.reportTemplate, 2500, defaults.prompt.reportTemplate);

  const rawSkills = Array.isArray(raw.skills) ? raw.skills : defaults.skills;
  const skills = Array.from(new Set(rawSkills.filter((s: unknown): s is EmployeeSkillId => VALID_SKILL_IDS.has(s as EmployeeSkillId))));
  if (!skills.length) {
    if (sourceKind === 'workspace-organizer' || sourceKind === 'github-organizer' || sourceKind === 'site-finder') {
      skills.push(...defaults.skills);
    } else {
      skills.push('bili.source', 'bili.subtitle');
    }
  }

  const gateRaw = (raw.decisionGate && typeof raw.decisionGate === 'object' ? raw.decisionGate : {}) as Record<string, any>;
  const categories = Array.isArray(gateRaw.categories)
    ? gateRaw.categories.map((c: unknown) => cleanString(c, 32)).filter(Boolean).slice(0, 12)
    : [];
  const finalCategories = categories.length ? Array.from(new Set(categories)) : [...defaults.decisionGate.categories];
  const skipCategories = Array.isArray(gateRaw.skipCategories)
    ? gateRaw.skipCategories.map((c: unknown) => cleanString(c, 32)).filter((c: string) => finalCategories.includes(c))
    : defaults.decisionGate.skipCategories.filter(c => finalCategories.includes(c));

  const policyRaw = (raw.schedulePolicy && typeof raw.schedulePolicy === 'object' ? raw.schedulePolicy : {}) as Record<string, any>;

  const ownerFeedback: EmployeeFeedbackExample[] = [];

  const id = cleanString(raw.id, 64) || `emp-${now}-${Math.random().toString(36).slice(2, 7)}`;

  const rawLastError = cleanString(raw.lastError, 240);
  const hadLegacyJevError = /\bjev\b/i.test(rawLastError);

  return {
    id,
    name,
    role: cleanString(raw.role, 64, '后台智能助手'),
    description: cleanString(raw.description, 240),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(raw.accentColor || '')) ? String(raw.accentColor) : '#0284c7',
    enabled: Boolean(raw.enabled),
    source: {
      kind: sourceKind,
      folderId: sourceKind === 'bili-fav' ? cleanString(sourceRaw.folderId, 64) : '',
      folderTitle: sourceKind === 'bili-fav'
        ? cleanString(sourceRaw.folderTitle, 64)
        : sourceKind === 'bili-history'
          ? '播放历史'
          : sourceKind === 'workspace-organizer'
            ? '本地书签分类 + 浏览器书签'
            : sourceKind === 'github-organizer'
              ? 'GitHub Star 本地分组'
              : sourceKind === 'site-finder'
                ? '记忆找站'
                : '稍后再看',
    },
    runtime: {
      analyzer,
      model: resolvedModel,
      piModel: analyzer === 'native-pi' ? resolvedModel : '',
      piThinking: ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'].includes(runtimeRaw.piThinking)
        ? runtimeRaw.piThinking
        : 'medium',
      decisionMode,
      jevEndpoint,
    },
    prompt: {
      systemPrompt,
      reportTemplate,
    },
    skills,
    customSkillInstructions: cleanString(raw.customSkillInstructions, 4000),
    decisionGate: {
      worthQuestion: cleanString(gateRaw.worthQuestion, 400, defaults.decisionGate.worthQuestion),
      minScore: Math.round(clampNumber(gateRaw.minScore, 0, 1, defaults.decisionGate.minScore) * 100) / 100,
      categories: finalCategories,
      skipCategories,
      skipWithoutSubtitle: Boolean(gateRaw.skipWithoutSubtitle),
      retryOnSkip: gateRaw.retryOnSkip !== undefined ? Boolean(gateRaw.retryOnSkip) : true,
    },
    schedulePolicy: {
      intervalMinutes: Math.round(clampNumber(policyRaw.intervalMinutes, 5, 1440, 20)),
      dailyLimit: Math.round(clampNumber(policyRaw.dailyLimit, 1, 50, 8)),
      maxFetchItems: Math.round(clampNumber(policyRaw.maxFetchItems, 1, 60, 15)),
    },
    ownerFeedback,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : now,
    updatedAt: now,
    lastRunAt: Number.isFinite(raw.lastRunAt) ? raw.lastRunAt : undefined,
    lastError: (hadLegacyJevError ? '' : rawLastError) || undefined,
    nextEligibleAt: hadLegacyJevError ? undefined : (Number.isFinite(raw.nextEligibleAt) ? raw.nextEligibleAt : undefined),
  };
}

/** Export a sanitized blueprint for sharing: strips personal folder IDs, owner memory, and runtime state. */
export function exportEmployeeBlueprint(
  employee: DigitalEmployee,
  options: { now?: number } = {}
): EmployeeSharePackage {
  return {
    format: EMPLOYEE_SHARE_FORMAT,
    exportedAt: options.now ?? Date.now(),
    blueprint: {
      name: employee.name,
      role: employee.role,
      description: employee.description,
      accentColor: employee.accentColor,
      source: {
        kind: employee.source.kind === 'workspace-organizer'
          ? 'workspace-organizer'
          : employee.source.kind === 'github-organizer'
            ? 'github-organizer'
            : employee.source.kind === 'bili-history'
              ? 'bili-history'
              : employee.source.kind === 'site-finder'
                ? 'site-finder'
                : 'bili-toview',
        folderId: '',
        folderTitle: employee.source.kind === 'workspace-organizer'
          ? '本地书签分类 + 浏览器书签'
          : employee.source.kind === 'github-organizer'
            ? 'GitHub Star 本地分组'
            : employee.source.kind === 'bili-history'
              ? '播放历史'
              : employee.source.kind === 'site-finder'
                ? '记忆找站'
                : '稍后再看',
      },
      runtime: {
        analyzer: employee.runtime.analyzer,
        model: '',
        piModel: '',
        piThinking: employee.runtime.piThinking || 'medium',
        decisionMode: employee.runtime.decisionMode,
        jevEndpoint: '',
      },
      prompt: { ...employee.prompt },
      skills: [...employee.skills],
      customSkillInstructions: employee.customSkillInstructions,
      decisionGate: {
        ...employee.decisionGate,
        categories: [...employee.decisionGate.categories],
        skipCategories: [...employee.decisionGate.skipCategories],
      },
      schedulePolicy: { ...employee.schedulePolicy },
    },
  };
}

export function parseEmployeeImport(rawText: string, now = Date.now()): DigitalEmployee {
  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('员工包文件不是有效的 JSON。');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('员工包内容格式无效。');
  }
  const sourceObj = parsed.format === EMPLOYEE_SHARE_FORMAT && parsed.blueprint ? parsed.blueprint : parsed;
  const normalized = normalizeEmployee(
    {
      ...sourceObj,
      id: `emp-${now}-${Math.random().toString(36).slice(2, 7)}`,
      enabled: false,
      lastRunAt: undefined,
      lastError: undefined,
      nextEligibleAt: undefined,
    },
    now
  );
  // Ensure imported package keeps empty private source folderId and enables safe manual inspection first.
  if (normalized.source.kind === 'bili-fav' && !normalized.source.folderId) {
    normalized.source.kind = 'bili-toview';
    normalized.source.folderTitle = '稍后再看';
  }
  return normalized;
}

export function isRemovedVibeTutorEmployee(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, any>;
  const id = typeof obj.id === 'string' ? obj.id : '';
  const sourceKind = typeof obj.source?.kind === 'string' ? obj.source.kind : '';
  const name = typeof obj.name === 'string' ? obj.name : '';
  const role = typeof obj.role === 'string' ? obj.role : '';
  return (
    sourceKind === 'vibe-tutor'
    || id === 'emp-vibe-tutor'
    || id.startsWith('emp-vibe-tutor-')
    || id.startsWith('emp-vt-')
    || (name === '图解学习导师' && role.includes('黑板图'))
  );
}

export function safeEmployeesList(value: unknown): DigitalEmployee[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error('数字员工配置格式异常，未覆盖原数据。');
  return value
    .slice(0, 40)
    .filter(item => !isRemovedVibeTutorEmployee(item))
    .map(item => normalizeEmployee(item, Number((item as any)?.updatedAt) || Date.now()));
}

export function safeRunLogs(value: unknown): EmployeeRunRecord[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return [];
  return value
    .filter((item: any): item is EmployeeRunRecord => Boolean(
      item
      && typeof item.id === 'string'
      && typeof item.employeeId === 'string'
      && typeof item.bvid === 'string'
      && item.kind !== 'vibe-tutor'
    ))
    .slice(0, 120);
}

export function localDayKey(ts = Date.now()): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatShortTime(ts?: number): string {
  if (!ts) return '尚未运行';
  return new Date(ts).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
