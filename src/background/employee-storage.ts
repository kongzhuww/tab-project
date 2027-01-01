import {
  DIGITAL_EMPLOYEES_KEY,
  DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY,
  DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY,
  DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY,
  EMPLOYEE_LIVE_PEEK_KEY,
  EMPLOYEE_RUN_LOG_KEY,
  createDefaultBiliEmployee,
  createDefaultGitHubOrganizerEmployee,
  createDefaultOrganizerEmployee,
  createDefaultSiteFinderEmployee,
  safeEmployeesList,
  safeRunLogs,
  type DigitalEmployee,
  type EmployeePeekSnapshot,
  type EmployeeRunRecord,
} from '../agents/employee-contract';

const MAX_EMPLOYEES = 40;
const MAX_RUN_LOGS = 120;
const MAX_RUNS_WITH_PEEK_FRAMES = 8;
const LEGACY_EMPLOYEE_STORAGE_KEYS = [
  'digitalEmployeeVibeTutorSeededV1',
  'digital_employee_vibe_tutor_seeded_v1',
  'jevApiConfigV1',
];
const LEGACY_CONFIRMED_WRITE_ERROR_PREFIX = '写入后数据已变化，结果未确认；不会自动重试。';

interface StorageLocalApi {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove?(keys: string | string[]): Promise<void>;
}

/** 延迟解析 chrome.storage.local，确保运行时与隔离测试替身都能按当前全局对象生效。 */
function getStorageLocal(): StorageLocalApi {
  const host = (globalThis as { chrome?: { storage?: { local?: StorageLocalApi } } }).chrome;
  if (!host?.storage?.local) {
    throw new Error('chrome.storage.local 不可用');
  }
  return host.storage.local;
}

function hasLegacyEmployeeResidue(item: unknown): boolean {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as {
    ownerFeedback?: unknown;
    lastError?: unknown;
    skills?: unknown;
  };
  return (
    (Array.isArray(candidate.ownerFeedback) && candidate.ownerFeedback.length > 0)
    || (typeof candidate.lastError === 'string' && /\bjev\b/i.test(candidate.lastError))
    || (Array.isArray(candidate.skills) && candidate.skills.includes('jev.triage'))
  );
}

/**
 * 读取并按需初始化/迁移数字员工列表。
 * 不内置锁；调用方必须在串行队列（serial）内执行“读取-修改-写回”序列。
 */
export async function readEmployees(): Promise<DigitalEmployee[]> {
  const storage = getStorageLocal();
  const stored = await storage.get([
    DIGITAL_EMPLOYEES_KEY,
    DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY,
    DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY,
    DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY,
  ]);
  if (stored[DIGITAL_EMPLOYEES_KEY] === undefined) {
    const initial = [
      createDefaultBiliEmployee(),
      createDefaultOrganizerEmployee(),
      createDefaultGitHubOrganizerEmployee(),
      createDefaultSiteFinderEmployee(),
    ];
    await storage.set({
      [DIGITAL_EMPLOYEES_KEY]: initial,
      [DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY]: true,
      [DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY]: true,
      [DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY]: true,
    });
    return initial;
  }

  const rawList = stored[DIGITAL_EMPLOYEES_KEY];
  const list = safeEmployeesList(rawList);
  const needsMigrationWrite = Array.isArray(rawList) && (
    list.length < rawList.slice(0, MAX_EMPLOYEES).length
    || rawList.some(hasLegacyEmployeeResidue)
  );
  if (needsMigrationWrite) {
    await writeEmployees(list);
    if (storage.remove) {
      await Promise.resolve(storage.remove(LEGACY_EMPLOYEE_STORAGE_KEYS)).catch(() => {});
    }
  }
  if (!stored[DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY]) {
    if (list.length < MAX_EMPLOYEES && !list.some(e => e.source.kind === 'workspace-organizer')) {
      list.unshift(createDefaultOrganizerEmployee());
      await writeEmployees(list);
    }
    await storage.set({ [DIGITAL_EMPLOYEE_ORGANIZER_SEEDED_KEY]: true });
  }
  if (!stored[DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY]) {
    if (list.length < MAX_EMPLOYEES && !list.some(e => e.source.kind === 'site-finder')) {
      list.push(createDefaultSiteFinderEmployee());
      await writeEmployees(list);
    }
    await storage.set({ [DIGITAL_EMPLOYEE_SITE_FINDER_SEEDED_KEY]: true });
  }
  if (!stored[DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY]) {
    if (list.length < MAX_EMPLOYEES && !list.some(e => e.source.kind === 'github-organizer')) {
      const ghEmp = createDefaultGitHubOrganizerEmployee();
      const peer = list.find(e => e.source.kind === 'workspace-organizer') || list[0];
      if (peer?.runtime?.analyzer) {
        ghEmp.runtime.analyzer = peer.runtime.analyzer;
        ghEmp.runtime.model = peer.runtime.model;
        ghEmp.runtime.piModel = peer.runtime.piModel;
        ghEmp.runtime.piThinking = peer.runtime.piThinking;
      }
      list.splice(Math.min(1, list.length), 0, ghEmp);
      await writeEmployees(list);
    }
    await storage.set({ [DIGITAL_EMPLOYEE_GITHUB_ORGANIZER_SEEDED_KEY]: true });
  }
  return list;
}

export async function writeEmployees(items: DigitalEmployee[]): Promise<void> {
  await getStorageLocal().set({ [DIGITAL_EMPLOYEES_KEY]: items });
}

/**
 * 读取并按需裁剪数字员工运行记录。
 * 不内置锁；调用方必须在串行队列（serial）内执行“读取-修改-写回”序列。
 */
export async function readRuns(): Promise<EmployeeRunRecord[]> {
  const raw = (await getStorageLocal().get(EMPLOYEE_RUN_LOG_KEY))[EMPLOYEE_RUN_LOG_KEY];
  const list = safeRunLogs(raw);
  if (Array.isArray(raw) && list.length < raw.slice(0, MAX_RUN_LOGS).length) {
    await writeRuns(list);
  }
  return list;
}

/**
 * 持久化运行记录：保留最近 120 条，仅前 8 条保留回放帧以控制本地存储体积，
 * 并递增整理提案的 organizerRevision 以便审批视图检测状态变化。
 */
export async function writeRuns(runs: EmployeeRunRecord[]): Promise<void> {
  for (const run of runs) {
    if (run.kind === 'organizer') {
      run.organizerRevision = (run.organizerRevision || 0) + 1;
    }
  }
  const pruned = runs.slice(0, MAX_RUN_LOGS).map((item, idx) =>
    idx < MAX_RUNS_WITH_PEEK_FRAMES ? item : { ...item, peekFrames: undefined }
  );
  await getStorageLocal().set({ [EMPLOYEE_RUN_LOG_KEY]: pruned });
}

/** 修正早期版本在 Chrome 已确认写入后误标为 applying 的整理步骤。 */
export function repairLegacyOrganizerRuns(runs: EmployeeRunRecord[]): boolean {
  let corrected = false;
  for (const run of runs) {
    if (run.kind !== 'organizer') continue;
    for (const step of run.planSteps || []) {
      if (
        step.status !== 'applying'
        || !step.undo
        || !step.errorMessage?.startsWith(LEGACY_CONFIRMED_WRITE_ERROR_PREFIX)
      ) {
        continue;
      }
      step.status = 'applied';
      step.errorMessage = undefined;
      corrected = true;
    }
  }
  return corrected;
}

export async function publishLivePeek(snapshot: EmployeePeekSnapshot): Promise<void> {
  try {
    await getStorageLocal().set({ [EMPLOYEE_LIVE_PEEK_KEY]: snapshot });
  } catch {}
}

/** 仅当当前实时预览仍归属于指定员工（且可选地处于活动状态）时才更新预览快照。 */
export async function updateEmployeeLivePeek(
  employeeId: string,
  patch: Partial<EmployeePeekSnapshot>,
  options?: { onlyWhenActive?: boolean }
): Promise<void> {
  try {
    const prev = await getStorageLocal().get(EMPLOYEE_LIVE_PEEK_KEY);
    const cur = prev?.[EMPLOYEE_LIVE_PEEK_KEY] as EmployeePeekSnapshot | undefined;
    if (!cur || cur.employeeId !== employeeId) return;
    if (options?.onlyWhenActive && !cur.active) return;
    await publishLivePeek({
      ...cur,
      ...patch,
      updatedAt: Date.now(),
    });
  } catch {}
}
