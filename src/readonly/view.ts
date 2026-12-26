import { methodDefinition, READONLY_VIEWS } from "./catalog";

export type ReadView = "summary" | "titles" | "status" | "full";
export const READ_VIEWS = READONLY_VIEWS as readonly ReadView[];

const controls = new Set([
  "ok", "error", "code", "message", "untrustedContent", "personalData", "complete", "hasMore", "nextPage", "nextCursor", "nextOffset",
  "pageLimitReached", "scope", "searchScope", "stopReason", "requestsUsed", "folderRequestsUsed", "videoRequestsUsed", "folderCacheHit", "maxRequests", "maxPages", "maxPagesPerFolder", "maxResults", "limit", "page", "offset",
  "includedTypes", "excludedTypes", "scannedCount", "filteredCount", "filterScope", "replyContentRead", "bodyCharacters",
  "totalCount", "totalResults", "totalMatches", "totalCharacters", "lineCount", "returnedResourceCount", "omittedResourceCount", "omittedFolderCount",
  "matchingFolderCount", "candidatesTruncated", "resultsTruncated", "resultTruncated", "pagesSearched", "pagesScanned", "retryAfterMs",
  "searchedFolderIds", "unsearchedFolderIds", "failedFolderIds", "status", "state", "completed", "unread", "marksRead", "hasAttachment",
  "contentComplete", "descriptionComplete", "bodyComplete", "nameComplete", "messageComplete", "labelsComplete", "partsComplete", "contentTruncated",
  "viewTruncated", "viewTruncatedFields", "starred", "stage", "pagesRead", "tabActive", "needsConfirmation", "aiSummaryFallback", "currentTime", "duration", "paused", "progressSeconds", "viewedAt", "publishedAt", "timestamp", "nativeApiAvailable", "connected", "enabled", "permission", "protocol", "hostVersion", "codeVersion", "methodsCompatible", "methodCount", "errorCode", "contractId", "outputComplete", "authRevision", "requiredScopes", "isFolder", "recursive", "selectionComplete", "subtitleReadAttempted", "budgetScope", "legacy", "linkOmitted", "queryOmitted", "titleComplete", "snippetComplete", "summaryComplete"
]);
const containers = new Set(["events", "reviews", "filters", "results", "channels", "articles", "context", "nextAction", "appliedBudget", "coverage", "resolvedScope", "selection", "params", "continuation", "item", "items", "task", "video", "transcript", "playback", "aiSummary", "aiSummaryError", "outline", "partSummaries", "videoError", "transcriptError", "commentsError", "playbackError", "repoError", "readmeError", "issueError", "prError", "fileError", "folder", "release", "subject", "repository", "repositories", "tasks", "projects", "sections", "labels", "comments", "videos", "replies", "releases", "commits", "notifications", "candidates", "folders", "cues", "parts"]);
const identity = new Set(["id", "bvid", "fullName", "name", "title", "origin", "folderId", "projectId", "sectionId", "parentId", "number", "rootId", "tagName", "shortSha", "path", "ref", "cursor", "filter", "lang", "url", "linkTarget", "action", "instruction", "maxItems", "maxChars", "timeoutMs", "revision", "source", "sources", "channelId", "categoryId", "bookmarkFolderId", "query", "searchIn", "includeExcerpt", "domain", "settingsPath", "settingsUrl", "settingsLabel", "reason", "method", "target", "format", "part", "language", "maxCues"]);
const summary = new Set(["url", "author", "language", "languageLabel", "availableLanguages", "durationSeconds", "priority", "due", "date", "datetime", "timezone", "deadline", "isRecurring", "hasDescription", "isInbox", "isArchived", "visibility", "privateRepository", "kind", "commentType", "path", "line", "originalLine", "side", "inReplyToId", "body", "description", "markdown", "text", "content", "subject", "message", "period", "sourceLabel", "snippet", "summary", "published", "reason", "index", "from", "to"]);

// 回复定位离不开作者、类型和时间；titles/status 只省正文，不省这些区分信息。
const githubIdentity = new Set(["kind", "author", "authorType", "commentType", "type", "createdAt", "updatedAt", "submittedAt", "line", "originalLine", "side", "inReplyToId", "reviewId", "subjectTypes", "excludeReasons", "since", "excludeBots", "excludeAuthor", "unreadOnly", "participating", "order"]);

/** 仅作结构化投影，不调用模型生成摘要；分页和安全/歧义标记不会被 view 吞掉。 */
export function projectReadResult(raw: any, method: string, view: ReadView = "summary", maxTextChars = 4000) {
  if (view === "full") return raw;
  const truncated: string[] = [];
  const outputDefinition = methodDefinition(method)?.output;
  const taskTitles = outputDefinition?.titleField === "content";
  const githubFeedback = ["github.getDiscussion", "github.listReviews", "github.listComments", "github.listReviewComments", "github.listNotifications"].includes(method);
  function visit(value: any, path: string): any {
    if (Array.isArray(value)) return value.map((item, index) => visit(item, `${path}/${index}`));
    if (!value || typeof value !== "object") return value;
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      const taskTitle = taskTitles && key === "content";
      if (item === null && !["nextCursor", "nextPage", "nextOffset", "totalMatches"].includes(key)) continue;
      if (view !== "summary" && key === "labels" && taskTitles) continue;
      if (view !== "summary" && path && item === true && /Complete$/.test(key)) continue;
      if (view !== "summary" && ["cues", "parts"].includes(key)) continue;
      if (view === "titles" && ["state", "completed", "unread"].includes(key) && !(githubFeedback && key !== "completed")) continue;
      if (view === "status" && ["title", "name", "content"].includes(key)) continue;
      if (!controls.has(key) && !containers.has(key) && !identity.has(key) && !taskTitle && !(githubFeedback && githubIdentity.has(key)) && !(view === "summary" && summary.has(key))) continue;
      const field = `${path}/${key}`;
      if (typeof item === "string" && ["body", "description", "markdown", "text", "content", "message", "snippet", "summary"].includes(key)) {
        const max = Math.min(maxTextChars, taskTitle ? 500 : (key === "text" || (key === "content" && method === "library.getItem")) ? 4000 : key === "markdown" ? 1500 : key === "description" || key === "summary" ? 800 : key === "snippet" ? 300 : 500);
        const normalized = view === "summary" && !taskTitle
          ? item.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n")
          : item;
        output[key] = normalized.slice(0, max);
        if (normalized.length > max && truncated.length < 50) truncated.push(field);
      } else output[key] = visit(item, field);
    }
    return output;
  }
  const result = visit(raw, "");
  if (view === "titles" && taskTitles && outputDefinition?.collection === "tasks" && Array.isArray(result.tasks) && result.tasks.length) {
    const context: Record<string, string> = {};
    for (const key of ["projectId", "sectionId"]) {
      const value = result.tasks[0][key];
      if (typeof value !== "string" || !result.tasks.every((task: any) => task[key] === value)) continue;
      if (result.resolvedScope?.[key] !== value) context[key] = value;
      for (const task of result.tasks) delete task[key];
    }
    if (Object.keys(context).length) result.context = context;
  }
  return { ...result, view, ...(truncated.length ? { viewTruncated: true, viewTruncatedFields: truncated } : {}) };
}
