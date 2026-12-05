import type { DigitalEmployee } from './employee-contract';

export interface DecisionVerdict {
  worth: boolean;
  score: number;
  category: string;
  reason: string;
  engine: 'deepseek' | 'pi' | 'heuristic';
}

export function passesDecisionGate(verdict: DecisionVerdict, employee: DigitalEmployee): boolean {
  if (!verdict.worth) return false;
  if (verdict.score < employee.decisionGate.minScore) return false;
  if (employee.decisionGate.skipCategories.includes(verdict.category)) return false;
  return true;
}
