/**
 * Lightweight open-registry style model capability inference (inspired by Models.dev & LobeChat).
 * Keeps UI badges, context-window telemetry, and reasoning-effort routing accurate without
 * maintaining a bloated hardcoded table of hundreds of model IDs.
 */

export interface ModelCapabilities {
  reasoning: boolean;
  tools: boolean;
  vision: boolean;
  contextWindow: number;
}

export interface ModelMetadata {
  id: string;
  displayName?: string;
  enabled: boolean;
  capabilities: ModelCapabilities;
  source?: 'discovered' | 'preset' | 'manual';
}

interface CapabilityRule {
  pattern: RegExp;
  reasoning?: boolean;
  tools?: boolean;
  vision?: boolean;
  contextWindow?: number;
}

const CAPABILITY_RULES: readonly CapabilityRule[] = [
  // DeepSeek
  { pattern: /deepseek[-_/]?r1|deepseek[-_/]?reasoner/i, reasoning: true, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /deepseek[-_/]?(flash|v4)/i, reasoning: true, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /deepseek[-_/]?(v3|chat)/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },

  // OpenAI
  { pattern: /(^|\/)(o1|o3|o4)([-._]|$)/i, reasoning: true, tools: true, vision: true, contextWindow: 200_000 },
  { pattern: /gpt-5/i, reasoning: true, tools: true, vision: true, contextWindow: 400_000 },
  { pattern: /gpt-4\.1/i, reasoning: false, tools: true, vision: true, contextWindow: 1_000_000 },
  { pattern: /gpt-4o/i, reasoning: false, tools: true, vision: true, contextWindow: 128_000 },
  { pattern: /gpt-4/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },

  // Anthropic Claude
  { pattern: /claude[-._]?(3\.7|4|sonnet-4|opus-4|haiku-4)/i, reasoning: true, tools: true, vision: true, contextWindow: 200_000 },
  { pattern: /claude[-._]?3\.5/i, reasoning: false, tools: true, vision: true, contextWindow: 200_000 },
  { pattern: /claude/i, reasoning: false, tools: true, vision: true, contextWindow: 200_000 },

  // Google Gemini
  { pattern: /gemini[-._]?(2\.5|3|4)/i, reasoning: true, tools: true, vision: true, contextWindow: 1_000_000 },
  { pattern: /gemini[-._]?2\.0/i, reasoning: false, tools: true, vision: true, contextWindow: 1_000_000 },
  { pattern: /gemini/i, reasoning: false, tools: true, vision: true, contextWindow: 1_000_000 },

  // Qwen / QwQ
  { pattern: /qwq|qwen3/i, reasoning: true, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /qwen[-._]?2\.5[-._]?vl|qwen[-._]?vl/i, reasoning: false, tools: true, vision: true, contextWindow: 128_000 },
  { pattern: /qwen/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },

  // Zhipu GLM
  { pattern: /glm[-._]?z1|glm[-._]?4\.5|glm[-._]?5/i, reasoning: true, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /glm[-._]?4v/i, reasoning: false, tools: true, vision: true, contextWindow: 128_000 },
  { pattern: /glm/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },

  // Moonshot / Kimi
  { pattern: /kimi[-._]?(k2|thinking|latest)/i, reasoning: true, tools: true, vision: true, contextWindow: 128_000 },
  { pattern: /moonshot[-._]?v1[-._]?128k/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /moonshot[-._]?v1[-._]?32k/i, reasoning: false, tools: true, vision: false, contextWindow: 32_000 },
  { pattern: /moonshot[-._]?v1[-._]?8k/i, reasoning: false, tools: true, vision: false, contextWindow: 8_000 },

  // Open-weight local families
  { pattern: /llama[-._]?3\.[23]|llama[-._]?4/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },
  { pattern: /llava|minicpm-v|pixtral|internvl/i, reasoning: false, tools: false, vision: true, contextWindow: 32_000 },
  { pattern: /mistral|mixtral|codestral/i, reasoning: false, tools: true, vision: false, contextWindow: 128_000 },
];

export function inferModelCapabilities(modelId: string): ModelCapabilities {
  const id = String(modelId || '').trim();
  const base: ModelCapabilities = {
    reasoning: false,
    tools: true,
    vision: false,
    contextWindow: 128_000,
  };
  if (!id) return base;

  for (const rule of CAPABILITY_RULES) {
    if (rule.pattern.test(id)) {
      return {
        reasoning: rule.reasoning ?? base.reasoning,
        tools: rule.tools ?? base.tools,
        vision: rule.vision ?? base.vision,
        contextWindow: rule.contextWindow ?? base.contextWindow,
      };
    }
  }

  // Generic keyword heuristics for unknown / fine-tuned / local Ollama tags
  const lower = id.toLowerCase();
  if (/(reason|think|(^|[-_/:.])(r1|cot|o1|o3|o4)($|[-_/:.]))/.test(lower)) base.reasoning = true;
  if (/(vision|vl\b|-vl|multimodal|4v)/.test(lower)) base.vision = true;
  if (/(embed|rerank|whisper|tts|dall-e|flux|sdxl)/.test(lower)) base.tools = false;
  return base;
}

export function buildModelMetadata(
  id: string,
  overrides: Partial<Omit<ModelMetadata, 'id' | 'capabilities'>> & {
    capabilities?: Partial<ModelCapabilities>;
  } = {}
): ModelMetadata {
  const cleanId = String(id || '').trim();
  const inferred = inferModelCapabilities(cleanId);
  return {
    id: cleanId,
    ...(overrides.displayName ? { displayName: overrides.displayName } : {}),
    enabled: overrides.enabled ?? true,
    capabilities: {
      reasoning: overrides.capabilities?.reasoning ?? inferred.reasoning,
      tools: overrides.capabilities?.tools ?? inferred.tools,
      vision: overrides.capabilities?.vision ?? inferred.vision,
      contextWindow: overrides.capabilities?.contextWindow ?? inferred.contextWindow,
    },
    ...(overrides.source ? { source: overrides.source } : {}),
  };
}

export function formatContextBadge(contextWindow?: number): string {
  if (!contextWindow || !Number.isFinite(contextWindow) || contextWindow <= 0) return '';
  if (contextWindow >= 1_000_000) {
    const m = contextWindow / 1_000_000;
    return Number.isInteger(m) ? `${m}M` : `${m.toFixed(1)}M`;
  }
  return `${Math.round(contextWindow / 1000)}K`;
}

/**
 * Check if a model ID looks like a chat/completion model vs an embedding/audio/image utility model.
 * Used when selecting smart defaults after fetching `/v1/models`.
 */
export function isChatLikeModelId(modelId: string): boolean {
  const lower = String(modelId || '').toLowerCase();
  if (!lower) return false;
  return !/(embedding|rerank|whisper|tts|speech|audio|dall-e|imagen|moderation|bge-|m3e-|text-embedding)/.test(lower);
}
