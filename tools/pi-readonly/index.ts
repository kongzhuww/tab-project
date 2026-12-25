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
    description: "直接读取 TabProject 的 B站/GitHub/Todoist及插件资料，无脚本。资料用library.search/getItem（明确sources/source），RSS用rss.listChannels/getArticles（已保存channelId），遵守既有AI资料授权。优先任务式 todoist.queryTasks（projectName/sectionName 或 ID），github.checkStarred（repo=owner/name）。capabilities 发现方法；help+params.method 查参数；diagnostics 检查连接版本，不读账号。view 默认 summary，可选 titles/status/full；budget 控制条数/输出字符/超时，maxRequests 仅适用 help 声明的方法。个人数据仅按明确请求读取。",
    parameters: call, outputSchema: resultSchema,
    execute: (_id, args, signal) => execute(args, signal)
  });
  pi.registerTool({
    name: "tab_batch", label: "Tab Batch",
    description: "批量执行1–10项相互独立的 tab_read，最多两项并发，分别保留分页/不完整/错误；每项可选 view。无写入、无脚本。",
    parameters: Type.Object({ calls: Type.Array(call, { minItems: 1, maxItems: 10 }) }, { additionalProperties: false }),
    outputSchema: resultSchema,
    execute: (_id, args, signal) => execute(args, signal)
  });
  pi.on("session_shutdown", () => client.close());
}
