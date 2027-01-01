import type { OrganizerPlanStep } from './employee-contract';

const forbidden = new Set(['__proto__', 'constructor', 'prototype']);

export function cleanOrganizerName(raw: unknown, limit = 80): string {
  const name = String(raw || '').trim().replace(/\s+/g, ' ');
  return name && name.length <= limit && !forbidden.has(name) ? name : '';
}

export function cleanHttpUrl(raw: unknown): string {
  try {
    const url = new URL(String(raw || ''));
    return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function resolveOrganizerParams(step: OrganizerPlanStep, steps: readonly OrganizerPlanStep[], executing = false): OrganizerPlanStep['params'] {
  const p = { ...step.params };
  for (const [kind, id] of Object.entries(step.refs || {})) {
    const source = steps.find(s => s.id === id);
    if (!source || (executing && source.status !== 'applied') || source.status === 'skipped' || source.status === 'undone') throw new Error(`前置步骤尚未生效，请先执行 #${source?.order || '?'}。`);
    const target = executing ? source.result?.bookmarkFolderId : source.result?.bookmarkFolderId || `new:${source.id}`;
    if (!target) throw new Error('找不到新建的书签目录。');
    if (kind === 'bookmarkParent') p.parentBookmarkId = target; else p.targetFolder = target;
  }
  if (executing) {
    const waiting = steps.find(s => step.dependsOn?.includes(s.id) && s.status !== 'applied');
    if (waiting) throw new Error(`请先执行 #${waiting.order}。`);
  }
  return p;
}
