import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { StringEnum } from "@earendil-works/pi-ai";
import { createNativeReadClient } from "../readonly-client/native-client.mjs";

export default function (pi: ExtensionAPI) {
  const client = createNativeReadClient({ clientVersion: "pi-readonly-compact-v1" }); // Lazy: no socket, filesystem read or process at registration.
  const call = Type.Object({
    method: Type.String({ description: "capabilities / help / diagnostics，或命名空间.方法" }),
    params: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
    view: Type.Optional(StringEnum(["summary", "titles", "status", "full"] as const)),
    budget: Type.Optional(Type.Object({
      maxItems: Type.Optional(Type.Integer({ minimum: 1, maximum: 20 })),
      maxChars: Type.Optional(Type.Integer({ minimum: 256, maximum: 200000 })),
      timeoutMs: Type.Optional(Type.Integer({ minimum: 100, maximum: 30000 })),
      maxRequests: Type.Optional(Type.Integer({ minimum: 1, maximum: 10 }))
    }, { additionalProperties: false }))
  }, { additionalProperties: false });
  const resultSchema = Type.Object({}, { additionalProperties: true });
  const execute = async (request: unknown, signal?: AbortSignal) => {
    const result = await client.request(request, signal);
    return { content: [{ type: "text" as const, text: JSON.stringify(result) }], details: undefined, structuredContent: result, isError: !result.ok };
  };
  pi.registerTool({
    name: "tab_read", label: "Tab Read",
    description: "直接读取 TabProject 的 B站/GitHub/Todoist及插件资料，无脚本。书签先library.listBookmarkFolders（parentId），再library.listBookmarks（folderId，可按domain/query筛选）；资料用library.search/getItem（明确sources/source），RSS用rss.listChannels/getArticles（已保存channelId）。收藏字幕用bilibili.getFavoriteTranscript（folderId或folderName + query，多候选需确认bvid）。遵守既有AI资料授权，授权失败按reason/nextAction引导，不代开。优先任务式 todoist.queryTasks（projectName/sectionName 或 ID），github.checkStarred（repo=owner/name）。capabilities 发现方法；help+params.method 查参数；diagnostics 检查连接版本，不读账号。view 默认 summary，可选 titles/status/full；budget 控制条数/输出字符/超时，maxRequests 仅适用 help 声明的方法。个人数据仅按明确请求读取。",
    promptSnippet: "通过 Native IPC 读取 TabProject 平台与已授权资料；diagnostics 检查连接，help 查询参数",
    promptGuidelines: ["用户要求读取 TabProject 数据时优先使用 tab_read；个人任务、收藏、账号和本地资料仅在明确请求的范围内读取。tab_read 连接失败时报告原因，不自动改用浏览器、切换账号或重放查询。"],
    parameters: call, outputSchema: resultSchema,
    execute: (_id, args, signal) => execute(args, signal)
  });
  pi.registerTool({
    name: "tab_batch", label: "Tab Batch",
    description: "批量执行1–10项相互独立的 tab_read，最多两项并发，分别保留分页/不完整/错误；每项可选 view。无写入、无脚本。",
    promptSnippet: "批量执行独立的 TabProject 只读请求，保留每项分页与错误",
    parameters: Type.Object({ calls: Type.Array(call, { minItems: 1, maxItems: 10 }) }, { additionalProperties: false }),
    outputSchema: resultSchema,
    execute: (_id, args, signal) => execute(args, signal)
  });
  pi.on("session_shutdown", () => client.close());
}
