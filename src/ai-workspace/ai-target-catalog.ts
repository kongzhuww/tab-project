/**
 * Shared AI Target Catalog & Context-Window Resolver.
 * Used by both AI Workspace and Sidepanel AI Chat so target serialization,
 * model-pool formatting, and context-window inference stay in one source of truth.
 */

import {
  findOpenAiCompatPreset,
  type ByokConfig,
  type ModelPoolEntry,
} from '../services/byok.service';
import { inferModelCapabilities } from '../services/model-capabilities';
import type {
  AcpProfile,
  DiscoveredLocalAgent,
  PiModelInfo,
} from '../services/native-bridge.service';
import { parseContextWindowSize } from './token-hud';

export interface AiTargetOption {
  value: string;
  label: string;
}

export type ParsedAiTarget =
  | { kind: 'pi'; modelId: string }
  | { kind: 'native'; agentId: string }
  | { kind: 'pool'; providerId: string; modelId: string }
  | { kind: 'api'; modelId: string }
  | { kind: 'unknown'; raw: string };

export function parseAiTarget(raw: string): ParsedAiTarget {
  const value = String(raw || '').trim();
  if (value.startsWith('pi::')) {
    return { kind: 'pi', modelId: value.slice(4) };
  }
  if (value.startsWith('native::')) {
    return { kind: 'native', agentId: value.slice(8) };
  }
  if (value.startsWith('pool::')) {
    const rest = value.slice(6);
    const sep = rest.indexOf('::');
    return {
      kind: 'pool',
      providerId: sep >= 0 ? rest.slice(0, sep) : '',
      modelId: sep >= 0 ? rest.slice(sep + 2) : rest,
    };
  }
  if (value.startsWith('api::')) {
    return { kind: 'api', modelId: value.slice(5) };
  }
  return { kind: 'unknown', raw: value };
}

export function isApiTarget(raw: string): boolean {
  const parsed = parseAiTarget(raw);
  return parsed.kind === 'api' || parsed.kind === 'pool';
}

export function buildNativeTargetOptions(params: {
  connected: boolean;
  piAvailable: boolean;
  piModels: readonly PiModelInfo[];
  agents: readonly DiscoveredLocalAgent[];
  acpProfiles: readonly AcpProfile[];
}): AiTargetOption[] {
  if (!params.connected) return [];
  const opts: AiTargetOption[] = [];
  if (params.piAvailable) {
    opts.push({ value: 'pi::', label: 'Pi · 默认模型' });
    for (const m of params.piModels) {
      const id = m.provider && !m.id.includes('/') ? `${m.provider}/${m.id}` : m.id;
      const shortName = m.model || (id.includes('/') ? id.split('/').slice(1).join('/') : id);
      opts.push({ value: `pi::${id}`, label: `Pi · ${shortName}` });
    }
  }
  for (const agent of params.agents) {
    if (!agent.installed || agent.id === 'pi') continue;
    opts.push({ value: `native::${agent.id}`, label: agent.name || agent.id });
  }
  for (const prof of params.acpProfiles) {
    opts.push({ value: `native::acp:${prof.id}`, label: `ACP · ${prof.name}` });
  }
  return opts;
}

export function buildApiTargetOptions(params: {
  modelPool: readonly ModelPoolEntry[];
  byokConfig: ByokConfig | null;
  availableApiModels: readonly string[];
}): AiTargetOption[] {
  if (params.modelPool.length) {
    return params.modelPool.map((entry) => ({
      value: `pool::${entry.providerId}::${entry.model.id}`,
      label: `${entry.providerName} · ${entry.model.id}`,
    }));
  }
  const cfg = params.byokConfig;
  if (!cfg?.configured) return [];
  const prefix = cfg.label || 'API';
  const set = new Set<string>();
  if (cfg.model) set.add(cfg.model);
  for (const m of params.availableApiModels) {
    if (m) set.add(m);
  }
  if (cfg.models) {
    for (const m of cfg.models) {
      if (m) set.add(m);
    }
  }
  if (cfg.presetId) {
    const preset = findOpenAiCompatPreset(cfg.presetId);
    if (preset.defaultModel) set.add(preset.defaultModel);
  }
  return Array.from(set).map((m) => ({
    value: `api::${m}`,
    label: `${prefix} · ${m}`,
  }));
}

export function resolveTargetDisplayModel(raw: string, fallbackModel = 'AI'): string {
  const parsed = parseAiTarget(raw);
  switch (parsed.kind) {
    case 'pi':
      return parsed.modelId || 'Pi';
    case 'pool':
      return parsed.modelId || fallbackModel;
    case 'api':
      return parsed.modelId || fallbackModel;
    case 'native':
      return parsed.agentId || 'Agent';
    default:
      return fallbackModel;
  }
}

export function resolveTargetProviderLabel(
  raw: string,
  modelPool: readonly ModelPoolEntry[],
  byokConfig: ByokConfig | null
): string {
  const parsed = parseAiTarget(raw);
  if (parsed.kind === 'pool') {
    const found = modelPool.find((e) => e.providerId === parsed.providerId);
    if (found?.providerName) return found.providerName;
  }
  if (parsed.kind === 'api' || parsed.kind === 'pool') {
    return byokConfig?.label || 'API 模型';
  }
  if (parsed.kind === 'pi') return '本机 Pi';
  if (parsed.kind === 'native') return '本机 Agent';
  return byokConfig?.label || 'AI';
}

export function resolveTargetContextWindow(
  raw: string,
  piModels: readonly PiModelInfo[],
  fallbackModel = ''
): number {
  const parsed = parseAiTarget(raw);
  if (parsed.kind === 'pi' && parsed.modelId) {
    const wanted = parsed.modelId.toLowerCase();
    const matched = piModels.find((m) => {
      const full = m.provider && !m.id.includes('/') ? `${m.provider}/${m.id}` : m.id;
      return full.toLowerCase() === wanted || m.id.toLowerCase() === wanted;
    });
    const parsedWin = parseContextWindowSize(matched?.context);
    if (parsedWin > 0) return parsedWin;
  }
  const label = resolveTargetDisplayModel(raw, fallbackModel);
  if (label) {
    const cap = inferModelCapabilities(label);
    if (cap.contextWindow > 0) return cap.contextWindow;
  }
  return 200_000;
}
