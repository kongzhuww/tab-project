export type GitHubSearchRule = "exact" | "fuzzy" | "topic" | "smart";

export const GH_SEARCH_SYNONYMS: Record<string, string[]> = {
  ai: ["llm", "gpt", "agent", "model", "intelligence", "artificial", "大模型", "智能"],
  大模型: ["llm", "ai", "gpt", "model", "agent"],
  前端: ["frontend", "web", "vue", "react", "html", "css", "ui"],
  web: ["frontend", "vue", "react", "html", "css", "网页"],
  后端: ["backend", "server", "api", "node", "go", "python", "java"],
  cli: ["command", "terminal", "tool", "命令行"],
  工具: ["tool", "utility", "cli", "helper", "toolkit"],
  视频: ["video", "bilibili", "bili", "youtube", "media", "player"],
  音乐: ["music", "audio", "player", "sound", "song"],
  知识库: ["obsidian", "note", "wiki", "knowledge", "markdown", "笔记"],
  笔记: ["note", "obsidian", "memo", "wiki", "markdown"],
  数据库: ["db", "database", "sql", "sqlite", "mysql", "redis", "postgres"],
  爬虫: ["scraper", "crawler", "spider", "scrape"]
};

const RULES: readonly GitHubSearchRule[] = ["exact", "fuzzy", "topic", "smart"];
let currentRule: GitHubSearchRule = "exact";
const listeners = new Set<(rule: GitHubSearchRule) => void>();

export function getGitHubSearchRule(): GitHubSearchRule {
  return currentRule;
}

export function setGitHubSearchRule(rule: GitHubSearchRule): void {
  currentRule = rule;
  for (const listener of listeners) {
    try { listener(rule); } catch {}
  }
}

export function cycleGitHubSearchRule(): GitHubSearchRule {
  const nextIdx = (RULES.indexOf(currentRule) + 1) % RULES.length;
  setGitHubSearchRule(RULES[nextIdx]);
  return currentRule;
}

export function onGitHubSearchRuleChange(listener: (rule: GitHubSearchRule) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
