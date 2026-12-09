import type {
  DigitalEmployee,
  GitHubOrganizerActionType,
  GitHubOrganizerPlanStep,
  GitHubOrganizerSnapshot,
  GitHubOrganizerUndoReceipt,
} from './employee-contract';
import {
  UNGROUPED_SECTION_NAME,
  addLocalGroup,
  assignLocalGroup,
  changeLocalStarGroups,
  moveLocalGroup,
  normalizeGitHubSections,
  peekLocalStarGroups,
  projectLocalStarGroups,
  removeLocalGroup,
  renameLocalGroup,
  type LocalStarGroups,
} from '../github/local-star-groups';

declare const chrome: any;

const RESERVED_FOLDER_NAMES = new Set(['全部', '未分类', UNGROUPED_SECTION_NAME]);
const MAX_PROPOSAL_STEPS = 36;

export function cleanGitHubFolderName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, 100);
}

export function isReservedGitHubFolderName(name: string): boolean {
  return !name || RESERVED_FOLDER_NAMES.has(name);
}

export async function readGitHubOrganizerSnapshot(): Promise<GitHubOrganizerSnapshot> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    throw new Error('当前环境不支持读取扩展本地存储。');
  }
  const all = await chrome.storage.local.get(null);
  const ghUser = typeof all.ghUser === 'string' ? all.ghUser.trim() : '';
  const ghUserKey = ghUser ? `user:${ghUser.toLowerCase()}` : '';

  // Find actual cacheKey used by GitHubService (e.g. "github-id:123456" or "user:octocat")
  const poolEntries = Object.entries(all)
    .filter(([k, v]: [string, any]) => k.startsWith('ghStarRepoPoolV1:') && Array.isArray(v?.repos) && v.repos.length > 0)
    .map(([k, v]: [string, any]) => ({
      owner: String(v.owner || k.slice('ghStarRepoPoolV1:'.length)).trim(),
      repos: v.repos as any[],
      hasGroups: Boolean(all[`ghLocalStarGroupsV1:${String(v.owner || k.slice('ghStarRepoPoolV1:'.length)).trim()}`]),
    }));

  const legacyEntries = Object.entries(all)
    .filter(([k, v]: [string, any]) => k.startsWith('ghListsCache_') && Array.isArray(v?.cachedRepos) && v.cachedRepos.length > 0)
    .map(([k, v]: [string, any]) => ({
      owner: k.slice('ghListsCache_'.length).trim(),
      repos: v.cachedRepos as any[],
      hasGroups: Boolean(all[`ghLocalStarGroupsV1:${k.slice('ghListsCache_'.length).trim()}`]),
    }));

  const candidates = poolEntries.length ? poolEntries : legacyEntries;
  candidates.sort((a, b) => {
    // Prefer entry that has local groups, then matches ghUserKey, then largest repo pool
    if (a.hasGroups !== b.hasGroups) return a.hasGroups ? -1 : 1;
    if (ghUserKey) {
      const aMatch = a.owner.toLowerCase() === ghUserKey || a.owner.toLowerCase() === ghUser.toLowerCase();
      const bMatch = b.owner.toLowerCase() === ghUserKey || b.owner.toLowerCase() === ghUser.toLowerCase();
      if (aMatch !== bMatch) return aMatch ? -1 : 1;
    }
    return b.repos.length - a.repos.length;
  });

  const picked = candidates[0];
  if (!picked || !picked.owner) {
    throw new Error('暂未找到本地 GitHub Star 仓库缓存，请先打开 GitHub 面板加载一次 Star 列表。');
  }

  const owner = picked.owner;
  const rawRepos = picked.repos;
  const localGroups = await peekLocalStarGroups(owner);

  const projected = localGroups
    ? projectLocalStarGroups(localGroups)
    : {
        lists: [],
        repoListNames: new Map<string, string[]>(),
        sections: [UNGROUPED_SECTION_NAME, '默认'],
        activeSection: '默认',
      };

  const folders = projected.lists.map(list => ({
    id: list.id,
    name: list.name,
    section: list.section || '默认',
    pinned: Boolean(list.pinned),
    count: list.totalCount,
  }));

  const seenRepos = new Set<string>();
  const repos: GitHubOrganizerSnapshot['repos'] = [];
  for (const r of rawRepos) {
    const fullName = typeof r?.full_name === 'string' ? r.full_name.trim() : '';
    if (!fullName) continue;
    const key = fullName.toLowerCase();
    if (seenRepos.has(key)) continue;
    seenRepos.add(key);
    repos.push({
      fullName,
      description: typeof r.description === 'string' ? r.description.trim().slice(0, 180) : '',
      language: typeof r.language === 'string' ? r.language.trim().slice(0, 32) : '',
      topics: Array.isArray(r.topics)
        ? r.topics.filter((t: unknown): t is string => typeof t === 'string' && Boolean(t.trim())).slice(0, 6)
        : [],
      stars: Number(r.stargazers_count) || 0,
      folders: [...(projected.repoListNames.get(key) || [])],
    });
  }

  return {
    capturedAt: Date.now(),
    owner,
    sections: projected.sections,
    activeSection: projected.activeSection,
    folders,
    repos,
  };
}

export function buildGitHubOrganizerPrompt(employee: DigitalEmployee, snapshot: GitHubOrganizerSnapshot): string {
  const maxItems = Math.max(8, Math.min(60, employee.schedulePolicy?.maxFetchItems || 40));
  const userSections = snapshot.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  const defaultSection = userSections[0] || '默认';

  const uncategorized = snapshot.repos.filter(r => r.folders.length === 0);
  const categorized = snapshot.repos.filter(r => r.folders.length > 0);
  const uncatSample = uncategorized.slice(0, maxItems);
  const catSample = categorized.slice(0, Math.max(8, Math.min(20, maxItems - uncatSample.length + 10)));

  const compactRepo = (r: GitHubOrganizerSnapshot['repos'][number]) => ({
    fullName: r.fullName,
    lang: r.language || undefined,
    topics: r.topics.length ? r.topics : undefined,
    desc: r.description ? r.description.slice(0, 110) : undefined,
    folders: r.folders.length ? r.folders : undefined,
  });

  const payload = {
    owner: snapshot.owner,
    sections: userSections.length ? userSections : [defaultSection],
    existingFolders: snapshot.folders.map(f => ({
      name: f.name,
      section: f.section,
      count: f.count,
    })),
    stats: {
      totalRepos: snapshot.repos.length,
      uncategorizedTotal: uncategorized.length,
      uncategorizedSampled: uncatSample.length,
      categorizedTotal: categorized.length,
    },
    uncategorizedRepos: uncatSample.map(compactRepo),
    categorizedSample: catSample.map(compactRepo),
  };

  return [
    employee.prompt.systemPrompt,
    employee.customSkillInstructions ? `主人补充规则：\n${employee.customSkillInstructions}` : '',
    '',
    '请严格输出一段 JSON（不要输出解释性前缀或 Markdown 之外的多余正文），结构如下：',
    '{',
    '  "summary": "1~2 句中文总结本次分类方案",',
    '  "steps": [',
    '    {',
    '      "type": "create_folder | assign_repo | move_repo | rename_folder | remove_folder",',
    '      "title": "简短中文步骤标题",',
    '      "reason": "简短分类理由（不超过 40 字）",',
    '      "params": {',
    '        "folderName": "create_folder 时的文件夹名（支持 父夹/子夹，例如 AI/Agent）",',
    '        "section": "create_folder 时所属分区（必须是 sections 中的已有分区，省略则默认第一个）",',
    '        "repoFullName": "assign_repo / move_repo 时的完整仓库名（必须完全匹配样本中的 fullName）",',
    '        "sourceFolder": "move_repo / rename_folder / remove_folder 时的原文件夹名",',
    '        "targetFolder": "assign_repo / move_repo 时的目标文件夹名（必须是已有文件夹或前面步骤新建的文件夹）",',
    '        "newName": "rename_folder 时的新文件夹名"',
    '      }',
    '    }',
    '  ]',
    '}',
    '',
    '硬性约束：',
    '1. 只能操作样本中真实存在的 fullName，严禁编造仓库名。',
    '2. 优先把 uncategorizedRepos 归入最合适的 existingFolders；确实缺少合适分类时再先输出 create_folder，再输出 assign_repo。',
    '3. 文件夹名称不能为「全部」「未分类」「未分组」；尽量复用现有命名风格（如 `父级/子级`）。',
    `4. 总步骤数控制在 1~${MAX_PROPOSAL_STEPS} 条之间，按「先建夹 → 再归类/迁移 → 最后清理」排序。`,
    '',
    '当前本机 GitHub Star 快照：',
    JSON.stringify(payload),
  ]
    .filter(Boolean)
    .join('\n');
}

function extractJsonObject(raw: string): any {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function buildGitHubStepTitle(
  type: GitHubOrganizerActionType,
  params: GitHubOrganizerPlanStep['params']
): string {
  if (type === 'create_folder') {
    const sec = params.section ? `（${params.section}）` : '';
    return `新建文件夹「${params.folderName || ''}」${sec}`;
  }
  if (type === 'assign_repo') {
    return `归类 ${params.repoFullName || ''} → 「${params.targetFolder || ''}」`;
  }
  if (type === 'move_repo') {
    return `迁移 ${params.repoFullName || ''}：「${params.sourceFolder || ''}」→「${params.targetFolder || ''}」`;
  }
  if (type === 'rename_folder') {
    return `重命名文件夹：「${params.sourceFolder || ''}」→「${params.newName || ''}」`;
  }
  return `移除空/冗余文件夹「${params.sourceFolder || ''}」`;
}

export function parseGitHubOrganizerPlanResponse(
  rawText: string,
  snapshot: GitHubOrganizerSnapshot
): { summary: string; steps: GitHubOrganizerPlanStep[] } {
  const parsed = extractJsonObject(rawText);
  if (!parsed || typeof parsed !== 'object') {
    return { summary: '', steps: [] };
  }

  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 300) : '';
  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];

  const userSections = snapshot.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  const defaultSection = userSections[0] || '默认';

  const existingFolderNames = new Set(snapshot.folders.map(f => f.name));
  const plannedFolderStepId = new Map<string, string>();
  const repoByLower = new Map(snapshot.repos.map(r => [r.fullName.toLowerCase(), r]));
  const seenAssignKeys = new Set<string>();

  const steps: GitHubOrganizerPlanStep[] = [];

  for (const item of rawSteps) {
    if (steps.length >= MAX_PROPOSAL_STEPS) break;
    if (!item || typeof item !== 'object') continue;
    const type = item.type as GitHubOrganizerActionType;
    if (!['create_folder', 'assign_repo', 'move_repo', 'rename_folder', 'remove_folder'].includes(type)) continue;

    const p = (item.params && typeof item.params === 'object' ? item.params : {}) as Record<string, unknown>;
    const reason = typeof item.reason === 'string' ? item.reason.trim().slice(0, 120) : '';
    const stepId = `gh-step-${steps.length + 1}`;
    const dependsOn: string[] = [];

    if (type === 'create_folder') {
      const folderName = cleanGitHubFolderName(p.folderName || p.targetFolder || p.newName);
      if (isReservedGitHubFolderName(folderName)) continue;
      if (existingFolderNames.has(folderName) || plannedFolderStepId.has(folderName)) continue;
      const rawSec = cleanGitHubFolderName(p.section);
      const section = rawSec && userSections.includes(rawSec) ? rawSec : defaultSection;
      const params: GitHubOrganizerPlanStep['params'] = { folderName, section };
      plannedFolderStepId.set(folderName, stepId);
      steps.push({
        id: stepId,
        order: steps.length + 1,
        type,
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 90)
          : buildGitHubStepTitle(type, params),
        reason,
        status: 'pending',
        dependsOn,
        params,
      });
      continue;
    }

    if (type === 'assign_repo') {
      const rawRepo = typeof p.repoFullName === 'string' ? p.repoFullName.trim() : '';
      const repo = repoByLower.get(rawRepo.toLowerCase());
      const targetFolder = cleanGitHubFolderName(p.targetFolder || p.folderName);
      if (!repo || isReservedGitHubFolderName(targetFolder)) continue;
      if (!existingFolderNames.has(targetFolder) && !plannedFolderStepId.has(targetFolder)) continue;
      if (repo.folders.includes(targetFolder)) continue;
      const dedupeKey = `assign:${repo.fullName.toLowerCase()}:${targetFolder}`;
      if (seenAssignKeys.has(dedupeKey)) continue;
      seenAssignKeys.add(dedupeKey);
      const dep = plannedFolderStepId.get(targetFolder);
      if (dep) dependsOn.push(dep);
      const params: GitHubOrganizerPlanStep['params'] = {
        repoFullName: repo.fullName,
        repoDescription: repo.description.slice(0, 90),
        targetFolder,
      };
      steps.push({
        id: stepId,
        order: steps.length + 1,
        type,
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 90)
          : buildGitHubStepTitle(type, params),
        reason,
        status: 'pending',
        dependsOn,
        params,
      });
      continue;
    }

    if (type === 'move_repo') {
      const rawRepo = typeof p.repoFullName === 'string' ? p.repoFullName.trim() : '';
      const repo = repoByLower.get(rawRepo.toLowerCase());
      const sourceFolder = cleanGitHubFolderName(p.sourceFolder);
      const targetFolder = cleanGitHubFolderName(p.targetFolder || p.folderName);
      if (!repo || !sourceFolder || isReservedGitHubFolderName(targetFolder) || sourceFolder === targetFolder) continue;
      if (!repo.folders.includes(sourceFolder)) continue;
      if (!existingFolderNames.has(targetFolder) && !plannedFolderStepId.has(targetFolder)) continue;
      const dep = plannedFolderStepId.get(targetFolder);
      if (dep) dependsOn.push(dep);
      const params: GitHubOrganizerPlanStep['params'] = {
        repoFullName: repo.fullName,
        repoDescription: repo.description.slice(0, 90),
        sourceFolder,
        targetFolder,
      };
      steps.push({
        id: stepId,
        order: steps.length + 1,
        type,
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 90)
          : buildGitHubStepTitle(type, params),
        reason,
        status: 'pending',
        dependsOn,
        params,
      });
      continue;
    }

    if (type === 'rename_folder') {
      const sourceFolder = cleanGitHubFolderName(p.sourceFolder || p.folderName);
      const newName = cleanGitHubFolderName(p.newName || p.targetFolder);
      if (!sourceFolder || !existingFolderNames.has(sourceFolder)) continue;
      if (isReservedGitHubFolderName(newName) || sourceFolder === newName) continue;
      if (existingFolderNames.has(newName) || plannedFolderStepId.has(newName)) continue;
      const params: GitHubOrganizerPlanStep['params'] = { sourceFolder, newName };
      existingFolderNames.delete(sourceFolder);
      existingFolderNames.add(newName);
      steps.push({
        id: stepId,
        order: steps.length + 1,
        type,
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 90)
          : buildGitHubStepTitle(type, params),
        reason,
        status: 'pending',
        dependsOn,
        params,
      });
      continue;
    }

    if (type === 'remove_folder') {
      const sourceFolder = cleanGitHubFolderName(p.sourceFolder || p.folderName);
      if (!sourceFolder || !existingFolderNames.has(sourceFolder)) continue;
      const params: GitHubOrganizerPlanStep['params'] = { sourceFolder };
      existingFolderNames.delete(sourceFolder);
      steps.push({
        id: stepId,
        order: steps.length + 1,
        type,
        title: typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 90)
          : buildGitHubStepTitle(type, params),
        reason,
        status: 'pending',
        dependsOn,
        params,
      });
    }
  }

  return {
    summary: summary || (steps.length ? `已生成 ${steps.length} 条 GitHub Star 本地分类建议。` : '当前 GitHub Star 文件夹结构清晰，暂无需调整。'),
    steps,
  };
}

export function buildHeuristicGitHubOrganizerFallback(
  snapshot: GitHubOrganizerSnapshot
): { summary: string; steps: GitHubOrganizerPlanStep[] } {
  const uncategorized = snapshot.repos.filter(r => r.folders.length === 0).slice(0, 16);
  if (!uncategorized.length) {
    return {
      summary: '所有已缓存的 GitHub Star 仓库均已归类，暂无需调整。',
      steps: [],
    };
  }

  const userSections = snapshot.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  const defaultSection = userSections[0] || '默认';
  const existingNames = new Set(snapshot.folders.map(f => f.name));
  const plannedCreateStep = new Map<string, string>();
  const steps: GitHubOrganizerPlanStep[] = [];

  const pickFolderForRepo = (repo: GitHubOrganizerSnapshot['repos'][number]): string => {
    const haystack = `${repo.fullName} ${repo.description} ${repo.language} ${repo.topics.join(' ')}`.toLowerCase();
    for (const f of snapshot.folders) {
      const tokens = f.name.toLowerCase().split(/[/／\s_-]+/).filter(t => t.length >= 2);
      if (tokens.some(t => haystack.includes(t))) {
        return f.name;
      }
    }
    if (/\b(llm|agent|mcp|rag|gpt|claude|gemini|ai|diffusion|prompt)\b/.test(haystack)) return 'AI';
    if (/\b(vue|react|next|svelte|css|tailwind|vite|frontend|ui)\b/.test(haystack)) return '前端开发';
    if (repo.language) return repo.language;
    return '待整理工具';
  };

  for (const repo of uncategorized) {
    if (steps.length >= 24) break;
    const targetFolder = pickFolderForRepo(repo);
    if (isReservedGitHubFolderName(targetFolder)) continue;

    let dep: string | undefined;
    if (!existingNames.has(targetFolder) && !plannedCreateStep.has(targetFolder)) {
      const createId = `gh-step-${steps.length + 1}`;
      plannedCreateStep.set(targetFolder, createId);
      const params = { folderName: targetFolder, section: defaultSection };
      steps.push({
        id: createId,
        order: steps.length + 1,
        type: 'create_folder',
        title: buildGitHubStepTitle('create_folder', params),
        reason: '为未分组仓库建立对应主题文件夹',
        status: 'pending',
        dependsOn: [],
        params,
      });
    }
    dep = plannedCreateStep.get(targetFolder);

    const assignParams = {
      repoFullName: repo.fullName,
      repoDescription: repo.description.slice(0, 90),
      targetFolder,
    };
    steps.push({
      id: `gh-step-${steps.length + 1}`,
      order: steps.length + 1,
      type: 'assign_repo',
      title: buildGitHubStepTitle('assign_repo', assignParams),
      reason: existingNames.has(targetFolder)
        ? `匹配已有文件夹「${targetFolder}」主题`
        : `按语言/关键词归入「${targetFolder}」`,
      status: 'pending',
      dependsOn: dep ? [dep] : [],
      params: assignParams,
    });
  }

  return {
    summary: `本地规则兜底分析完成：为 ${uncategorized.length} 个未分组仓库生成 ${steps.length} 条待审批分类步骤。`,
    steps,
  };
}

export async function applyGitHubOrganizerStep(
  step: GitHubOrganizerPlanStep,
  owner: string,
  beforeWrite?: (undo: GitHubOrganizerUndoReceipt) => Promise<void>
): Promise<{ undo: GitHubOrganizerUndoReceipt; note: string }> {
  if (!owner) throw new Error('缺少 GitHub 账号标识，无法写入本地分组。');
  const current = await peekLocalStarGroups(owner);
  const currentSections = normalizeGitHubSections(current?.sections);
  const currentGroups = current?.groups || [];
  const currentMemberships = current?.memberships || {};

  // Validate and build the pre-write WAL receipt before mutating storage.
  let preUndo: GitHubOrganizerUndoReceipt | null = null;
  if (step.type === 'create_folder') {
    const folderName = cleanGitHubFolderName(step.params.folderName);
    if (isReservedGitHubFolderName(folderName)) {
      throw new Error('文件夹名称无效或为系统保留名。');
    }
    if (currentGroups.some(g => g.name === folderName)) {
      throw new Error(`本地文件夹「${folderName}」已存在。`);
    }
    const section = step.params.section && currentSections.includes(step.params.section)
      ? step.params.section
      : currentSections.find(s => s !== UNGROUPED_SECTION_NAME) || '默认';
    preUndo = { kind: 'gh-folder-create', owner, groupName: folderName, section };
  } else if (step.type === 'assign_repo') {
    const repoFullName = String(step.params.repoFullName || '').trim();
    const targetFolder = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
    const target = currentGroups.find(g => g.name === targetFolder);
    if (!repoFullName) throw new Error('缺少仓库名。');
    if (!target) throw new Error(`目标文件夹「${targetFolder}」尚不存在，请先执行对应的建夹步骤。`);
    preUndo = {
      kind: 'gh-repo-assign',
      owner,
      repoFullName,
      groupId: target.id,
      groupName: target.name,
      prevGroupIds: [...(currentMemberships[repoFullName.toLowerCase()] || [])],
    };
  } else if (step.type === 'move_repo') {
    const repoFullName = String(step.params.repoFullName || '').trim();
    const targetFolder = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
    const target = currentGroups.find(g => g.name === targetFolder);
    if (!repoFullName) throw new Error('缺少仓库名。');
    if (!target) throw new Error(`目标文件夹「${targetFolder}」不存在。`);
    preUndo = {
      kind: 'gh-repo-move',
      owner,
      repoFullName,
      groupId: target.id,
      groupName: target.name,
      prevGroupIds: [...(currentMemberships[repoFullName.toLowerCase()] || [])],
    };
  } else if (step.type === 'rename_folder') {
    const sourceFolder = cleanGitHubFolderName(step.params.sourceFolder);
    const source = currentGroups.find(g => g.name === sourceFolder);
    if (!source) throw new Error(`未找到文件夹「${sourceFolder}」。`);
    preUndo = { kind: 'gh-folder-rename', owner, groupId: source.id, groupName: sourceFolder };
  } else if (step.type === 'remove_folder') {
    const sourceFolder = cleanGitHubFolderName(step.params.sourceFolder);
    const source = currentGroups.find(g => g.name === sourceFolder);
    if (!source) throw new Error(`未找到文件夹「${sourceFolder}」。`);
    const prevMemberships: Record<string, string[]> = {};
    for (const [repoKey, ids] of Object.entries(currentMemberships)) {
      if (ids.includes(source.id)) prevMemberships[repoKey] = [...ids];
    }
    preUndo = {
      kind: 'gh-folder-remove',
      owner,
      groupId: source.id,
      groupName: source.name,
      section: source.section,
      pinned: source.pinned,
      prevMemberships,
    };
  }

  if (!preUndo) {
    throw new Error('未能记录撤销凭证，步骤未生效。');
  }
  if (beforeWrite) {
    await beforeWrite(preUndo);
  }

  let capturedUndo: GitHubOrganizerUndoReceipt | null = null;
  let note = '已生效。';

  await changeLocalStarGroups(owner, (data: LocalStarGroups) => {
    data.sections = normalizeGitHubSections(data.sections);

    if (step.type === 'create_folder') {
      const folderName = cleanGitHubFolderName(step.params.folderName);
      if (isReservedGitHubFolderName(folderName)) {
        throw new Error('文件夹名称无效或为系统保留名。');
      }
      if (data.groups.some(g => g.name === folderName)) {
        throw new Error(`本地文件夹「${folderName}」已存在。`);
      }
      const section = step.params.section && data.sections.includes(step.params.section)
        ? step.params.section
        : data.sections.find(s => s !== UNGROUPED_SECTION_NAME) || '默认';
      addLocalGroup(data, folderName, section);
      const created = data.groups.find(g => g.name === folderName);
      capturedUndo = {
        kind: 'gh-folder-create',
        owner,
        groupId: created?.id,
        groupName: folderName,
        section,
      };
      note = `已新建本地文件夹「${folderName}」。`;
      return;
    }

    if (step.type === 'assign_repo') {
      const repoFullName = String(step.params.repoFullName || '').trim();
      const targetFolder = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
      const target = data.groups.find(g => g.name === targetFolder);
      if (!repoFullName) throw new Error('缺少仓库名。');
      if (!target) throw new Error(`目标文件夹「${targetFolder}」尚不存在，请先执行对应的建夹步骤。`);
      const key = repoFullName.toLowerCase();
      const prevGroupIds = [...(data.memberships[key] || [])];
      assignLocalGroup(data, [repoFullName], target.id, 'add');
      capturedUndo = {
        kind: 'gh-repo-assign',
        owner,
        repoFullName,
        groupId: target.id,
        groupName: target.name,
        prevGroupIds,
      };
      note = `已将 ${repoFullName} 归类至「${target.name}」。`;
      return;
    }

    if (step.type === 'move_repo') {
      const repoFullName = String(step.params.repoFullName || '').trim();
      const sourceFolder = cleanGitHubFolderName(step.params.sourceFolder);
      const targetFolder = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
      const source = data.groups.find(g => g.name === sourceFolder);
      const target = data.groups.find(g => g.name === targetFolder);
      if (!repoFullName) throw new Error('缺少仓库名。');
      if (!target) throw new Error(`目标文件夹「${targetFolder}」不存在。`);
      const key = repoFullName.toLowerCase();
      const prevGroupIds = [...(data.memberships[key] || [])];
      moveLocalGroup(data, [repoFullName], source?.id || null, target.id);
      capturedUndo = {
        kind: 'gh-repo-move',
        owner,
        repoFullName,
        groupId: target.id,
        groupName: target.name,
        prevGroupIds,
      };
      note = `已将 ${repoFullName} 迁移至「${target.name}」。`;
      return;
    }

    if (step.type === 'rename_folder') {
      const sourceFolder = cleanGitHubFolderName(step.params.sourceFolder);
      const newName = cleanGitHubFolderName(step.params.newName || step.params.folderName);
      const source = data.groups.find(g => g.name === sourceFolder);
      if (!source) throw new Error(`未找到文件夹「${sourceFolder}」。`);
      renameLocalGroup(data, source.id, newName);
      capturedUndo = {
        kind: 'gh-folder-rename',
        owner,
        groupId: source.id,
        groupName: sourceFolder,
      };
      note = `已将「${sourceFolder}」重命名为「${newName}」。`;
      return;
    }

    if (step.type === 'remove_folder') {
      const sourceFolder = cleanGitHubFolderName(step.params.sourceFolder);
      const source = data.groups.find(g => g.name === sourceFolder);
      if (!source) throw new Error(`未找到文件夹「${sourceFolder}」。`);
      const prevMemberships: Record<string, string[]> = {};
      for (const [repoKey, ids] of Object.entries(data.memberships)) {
        if (ids.includes(source.id)) {
          prevMemberships[repoKey] = [...ids];
        }
      }
      capturedUndo = {
        kind: 'gh-folder-remove',
        owner,
        groupId: source.id,
        groupName: source.name,
        section: source.section,
        pinned: source.pinned,
        prevMemberships,
      };
      removeLocalGroup(data, source.id);
      note = `已移除本地文件夹「${sourceFolder}」。`;
    }
  });

  if (!capturedUndo) {
    throw new Error('未能记录撤销凭证，步骤未生效。');
  }
  return { undo: capturedUndo, note };
}

export async function undoGitHubOrganizerStep(
  step: GitHubOrganizerPlanStep,
  beforeUndo?: () => Promise<void>
): Promise<void> {
  const undo = step.undo;
  if (!undo || !undo.owner) {
    throw new Error('该步骤缺少撤销记录。');
  }
  if (beforeUndo) {
    await beforeUndo();
  }

  await changeLocalStarGroups(undo.owner, (data: LocalStarGroups) => {
    if (undo.kind === 'gh-folder-create') {
      const targetId = undo.groupId || data.groups.find(g => g.name === undo.groupName)?.id;
      if (targetId) removeLocalGroup(data, targetId);
      return;
    }
    if ((undo.kind === 'gh-repo-assign' || undo.kind === 'gh-repo-move') && undo.repoFullName) {
      const key = undo.repoFullName.toLowerCase();
      const validIds = new Set(data.groups.map(g => g.id));
      const restored = (undo.prevGroupIds || []).filter(id => validIds.has(id));
      if (restored.length) {
        data.memberships[key] = restored;
      } else {
        delete data.memberships[key];
      }
      return;
    }
    if (undo.kind === 'gh-folder-rename' && undo.groupId && undo.groupName) {
      if (data.groups.some(g => g.id === undo.groupId)) {
        renameLocalGroup(data, undo.groupId, undo.groupName);
      }
      return;
    }
    if (undo.kind === 'gh-folder-remove' && undo.groupId && undo.groupName) {
      if (!data.groups.some(g => g.id === undo.groupId || g.name === undo.groupName)) {
        data.groups.push({
          id: undo.groupId,
          name: undo.groupName,
          pinned: Boolean(undo.pinned),
          ...(undo.section ? { section: undo.section } : {}),
        });
      }
      const targetId = data.groups.find(g => g.id === undo.groupId || g.name === undo.groupName)?.id;
      if (targetId && undo.prevMemberships) {
        for (const repoKey of Object.keys(undo.prevMemberships)) {
          const cur = data.memberships[repoKey] || [];
          data.memberships[repoKey] = [...new Set([...cur, targetId])];
        }
      }
    }
  });
}

export interface GitHubPreviewState {
  folders: Array<{ name: string; section: string; count: number; isNew?: boolean; isRenamed?: boolean }>;
  uncategorizedCount: number;
  reposByFolder: Map<string, Array<{ fullName: string; description: string; language: string; addedByPlan?: boolean }>>;
  uncategorizedRepos: Array<{ fullName: string; description: string; language: string }>;
}

export function computeGitHubOrganizerPreview(
  snapshot: GitHubOrganizerSnapshot,
  steps: readonly GitHubOrganizerPlanStep[],
  mode: 'actual' | 'proposal'
): GitHubPreviewState {
  const userSections = snapshot.sections.filter(s => s !== UNGROUPED_SECTION_NAME);
  const defaultSection = userSections[0] || '默认';

  const folderMap = new Map<string, { name: string; section: string; isNew?: boolean; isRenamed?: boolean }>();
  for (const f of snapshot.folders) {
    folderMap.set(f.name, { name: f.name, section: f.section });
  }

  const repoFolders = new Map<string, Set<string>>();
  const repoAddedFolders = new Map<string, Set<string>>();
  const repoMeta = new Map<string, { fullName: string; description: string; language: string }>();

  for (const r of snapshot.repos) {
    const key = r.fullName.toLowerCase();
    repoMeta.set(key, { fullName: r.fullName, description: r.description, language: r.language });
    repoFolders.set(key, new Set(r.folders));
    repoAddedFolders.set(key, new Set());
  }

  const activeSteps = steps.filter(s =>
    mode === 'actual'
      ? s.status === 'applied'
      : s.status === 'applied' || s.status === 'pending'
  );

  for (const step of activeSteps) {
    if (step.type === 'create_folder') {
      const name = cleanGitHubFolderName(step.params.folderName);
      if (name && !folderMap.has(name)) {
        folderMap.set(name, {
          name,
          section: step.params.section || defaultSection,
          isNew: step.status !== 'applied',
        });
      }
    } else if (step.type === 'assign_repo') {
      const key = String(step.params.repoFullName || '').toLowerCase();
      const target = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
      if (repoFolders.has(key) && target && folderMap.has(target)) {
        repoFolders.get(key)!.add(target);
        if (step.status !== 'applied') repoAddedFolders.get(key)!.add(target);
      }
    } else if (step.type === 'move_repo') {
      const key = String(step.params.repoFullName || '').toLowerCase();
      const src = cleanGitHubFolderName(step.params.sourceFolder);
      const target = cleanGitHubFolderName(step.params.targetFolder || step.params.folderName);
      if (repoFolders.has(key) && target && folderMap.has(target)) {
        if (src) repoFolders.get(key)!.delete(src);
        repoFolders.get(key)!.add(target);
        if (step.status !== 'applied') repoAddedFolders.get(key)!.add(target);
      }
    } else if (step.type === 'rename_folder') {
      const src = cleanGitHubFolderName(step.params.sourceFolder);
      const next = cleanGitHubFolderName(step.params.newName || step.params.folderName);
      const existing = folderMap.get(src);
      if (existing && next && !folderMap.has(next)) {
        folderMap.delete(src);
        folderMap.set(next, { name: next, section: existing.section, isRenamed: step.status !== 'applied' });
        for (const set of repoFolders.values()) {
          if (set.has(src)) {
            set.delete(src);
            set.add(next);
          }
        }
      }
    } else if (step.type === 'remove_folder') {
      const src = cleanGitHubFolderName(step.params.sourceFolder);
      if (src && folderMap.has(src)) {
        folderMap.delete(src);
        for (const set of repoFolders.values()) {
          set.delete(src);
        }
      }
    }
  }

  const reposByFolder = new Map<string, Array<{ fullName: string; description: string; language: string; addedByPlan?: boolean }>>();
  for (const name of folderMap.keys()) {
    reposByFolder.set(name, []);
  }
  const uncategorizedRepos: Array<{ fullName: string; description: string; language: string }> = [];

  for (const [key, meta] of repoMeta.entries()) {
    const folders = repoFolders.get(key)!;
    if (folders.size === 0) {
      uncategorizedRepos.push(meta);
    } else {
      const added = repoAddedFolders.get(key)!;
      for (const fName of folders) {
        const list = reposByFolder.get(fName);
        if (list) {
          list.push({ ...meta, addedByPlan: added.has(fName) });
        }
      }
    }
  }

  const folders = [...folderMap.values()].map(f => ({
    ...f,
    count: reposByFolder.get(f.name)?.length || 0,
  }));

  return {
    folders,
    uncategorizedCount: uncategorizedRepos.length,
    reposByFolder,
    uncategorizedRepos,
  };
}
