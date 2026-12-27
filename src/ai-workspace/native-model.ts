// 与 Host 各 CLI 的 --model 参数边界一致；ACP 只能使用当前会话实际声明的 ID。
export function isValidCliModel(agent: string, id: string): boolean {
  return agent === 'opencode'
    ? /^[a-zA-Z0-9._:/-]{1,120}$/.test(id)
    : /^[a-zA-Z0-9._:-]{1,120}$/.test(id);
}
