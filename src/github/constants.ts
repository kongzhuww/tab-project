import { GH_REMARKS_KEY } from "./remark-storage";
import type { GitHubSearchRule } from "./search-rule";

export const GH_USED_CATEGORY = "正在使用";
export const GH_REPO_REMARKS_KEY = GH_REMARKS_KEY;
export type { GitHubSearchRule };

export const GH_AI_CONFIG_KEY = "ghAiServiceConfigV1";
export const USER_GEMINI_MODEL = "gemini-3.6-flash";

export interface GitHubAiConfig {
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  customPrompt: string;
  useCustomPrompt: boolean;
}

export const DEFAULT_GH_AI_CONFIG: GitHubAiConfig = {
  provider: "gemini",
  apiKey: "",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  model: USER_GEMINI_MODEL,
  customPrompt: "",
  useCustomPrompt: false
};

export interface GitHubRawRepo {
  id: number | string;
  node_id?: string;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  topics?: string[];
  owner?: {
    login: string;
    avatar_url: string;
  };
}
