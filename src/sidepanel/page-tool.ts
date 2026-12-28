// Pi/ACP and the compatible BYOK path receive a text protocol, not native function definitions.
export type PageRead = "content" | "controls" | "locate";

export function routingPrompt(question: string): string {
  if (question.trim().startsWith("/compact")) return question.trim();
  return [
    "侧栏协议：直接处理末尾的用户问题。普通对话直接答；用户禁止读页时不请求网页。",
    '若需要眼前网页或选区才能回答，只输出 {"tool":"read_page","scope":"content"}，侧栏将返回资料，不要让用户粘贴。',
    '只指位置用 scope="locate"；明确要求操作网页用 scope="controls"。这是侧栏的文本协议，不需要终端工具。',
    "用户问题：",
    question
  ].join("\n");
}

export function requestedRead(reply: string): PageRead | undefined {
  const raw = reply.trim();
  if (raw.length > 180) return;
  const match = raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  try {
    const req = JSON.parse(match?.[1] ?? raw);
    if (req?.tool === "read_page" && Object.keys(req).length === 2 &&
        (req.scope === "content" || req.scope === "controls" || req.scope === "locate")) return req.scope;
  } catch { /* A normal answer is not a tool call. */ }
}

// Only explicit slash commands bypass the model. No inference from user wording.
export function explicitRead(text: string): PageRead | undefined {
  const command = text.trim().split(/\s+/, 1)[0].toLowerCase();
  if (command === "/定位" || command === "/locate") return "locate";
  if (command === "/读页") return "content";
}
