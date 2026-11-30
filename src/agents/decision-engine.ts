import type { DigitalEmployee } from './employee-contract';

export interface TriageCandidate {
  bvid: string;
  title: string;
  author: string;
  durationSec: number;
  subtitleExcerpt: string;
}

export interface DecisionVerdict {
  worth: boolean;
  score: number;
  category: string;
  reason: string;
  engine: 'deepseek' | 'pi' | 'heuristic';
}

export function extractJsonDecision(
  rawText: string,
  allowedCategories: readonly string[]
): { worth: boolean; score: number; category: string; reason: string } | null {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let parsed: any;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const rawWorth = parsed.worth ?? parsed.noul;
  const worth = typeof rawWorth === 'boolean' ? rawWorth : typeof rawWorth === 'number' ? rawWorth >= 0.5 : false;
  const numScore = Number(parsed.score);
  const score = Number.isFinite(numScore) ? Math.max(0, Math.min(1, Math.round(numScore * 100) / 100)) : worth ? 0.7 : 0.25;
  const rawCategory = String(parsed.category ?? parsed.choice ?? '').trim();
  const category =
    allowedCategories.find(c => c === rawCategory) ||
    allowedCategories.find(c => rawCategory && (c.includes(rawCategory) || rawCategory.includes(c))) ||
    allowedCategories[0] ||
    '未分类';
  const reason = String(parsed.reason || '').trim().slice(0, 180) || (worth ? '符合分拣条件' : '信息增量不足');
  return { worth, score, category, reason };
}

export function passesDecisionGate(verdict: DecisionVerdict, employee: DigitalEmployee): boolean {
  if (!verdict.worth) return false;
  if (verdict.score < employee.decisionGate.minScore) return false;
  if (employee.decisionGate.skipCategories.includes(verdict.category)) return false;
  return true;
}

export async function evaluateWithDecisionGate(
  employee: DigitalEmployee,
  _candidate: TriageCandidate
): Promise<DecisionVerdict> {
  return {
    worth: true,
    score: 1,
    category: employee.decisionGate.categories[0] || 'AI 与 Agent',
    reason: '直接进入精读分析与阈值门控',
    engine: 'heuristic',
  };
}
