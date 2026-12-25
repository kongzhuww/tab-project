const actions: Record<string, { action: string; instruction: string }> = {
  AI_AUTH_REQUIRED: { action: "review_ai_consent", instruction: "请用户在既有 AI 设置中核对跨模块资料及远程发送授权；本地 IPC 不代表仅本机模型，不要替用户开启。" },
  AI_SCOPE_REQUIRED: { action: "review_ai_scopes", instruction: "所需标题/摘要/正文未授权；请用户选择所需范围，不要改用 full 或其他来源绕过。" },
  NEED_PERMISSION: { action: "review_source_permission", instruction: "请用户在原插件设置检查书签或指定 RSS 站点权限；不要自动申请或扩大权限。" },
  STALE_READ: { action: "restart_explicit_scope", instruction: "资料或授权已变化，旧分页不可继续；仅在原先明确范围从第一页重新发起，不合并成完整旧快照。" },
  READ_LIMIT: { action: "narrow_source", instruction: "读取上限已到，请缩小来源/文件夹；正文与图片共存储键时可能需先整理资料，不要宣称完整或自动全库重试。" },
  SOURCE_INVALID: { action: "inspect_source", instruction: "来源格式或 ID 不唯一；请用户检查原资料，不自动修复、迁移或把错误当空结果。" },
  SOURCE_UNAVAILABLE: { action: "inspect_source", instruction: "本次来源不可用；检查权限与本地状态，不改读其他来源或陈旧镜像。" },
  BAD_INPUT: { action: "correct_input", instruction: "按 help 核对参数；游标续读保持账号、条件和 limit 不变，不改读全库。" },
  UNSUPPORTED_METHOD: { action: "discover_method", instruction: "查询 capabilities/help；若方法应已支持，核对插件、Host 与 Pi 版本。" },
  AMBIGUOUS_MATCH: { action: "choose_candidate", instruction: "请用户从候选中确认 ID；不要取第一项，也不要自动读取所有候选的内容。" },
  INCOMPLETE_SEARCH: { action: "narrow_scope", instruction: "定位范围未查完；指定更精确的 ID，或经用户同意增加请求预算，不能认定唯一或不存在。" },
  NEED_SETUP: { action: "configure_account", instruction: "在对应平台的插件设置中检查账号连接；不要把凭据发给 AI。" },
  NEED_LOGIN: { action: "verify_account", instruction: "由用户检查平台登录或插件 Token；不要切换账号或重试扩大范围。" },
  FORBIDDEN: { action: "check_access", instruction: "核对资源可见性与当前账号权限，不自动扩大授权。" },
  RATE_LIMITED: { action: "wait_manually", instruction: "停止自动重试；按 retryAfterMs 或平台提示等待后由用户重新发起。" },
  PLATFORM_BLOCKED: { action: "check_platform", instruction: "停止自动请求，由用户在官方页面核查访问状态。" },
  NOT_FOUND: { action: "check_target", instruction: "核对目标 ID 和当前账号可见性；目录查询也可能只覆盖已声明范围。" },
  TIMEOUT: { action: "retry_manually", instruction: "本次未完成；缩小范围后手动重读，不把超时当作空结果。" },
  CANCELLED: { action: "none", instruction: "本项已取消；不要自动重放。" },
  OUTPUT_LIMIT: { action: "reduce_output", instruction: "减小 limit/maxChars，或改用 titles/summary；需要全文时显式提高输出预算并分页。" },
  LIMIT_EXCEEDED: { action: "narrow_scope", instruction: "缩小本次读取范围；不要丢弃超限内容后声称完整。" },
  UPSTREAM_ERROR: { action: "retry_manually", instruction: "平台读取失败；检查网络或稍后手动重读，不改读其他账号或更大范围。" }
};

export function addReadGuidance(result: any) {
  if (!result || result.ok !== false || !result.error?.code || result.nextAction) return result;
  return { ...result, nextAction: actions[result.error.code] || { action: "inspect_error", instruction: "检查错误与连接状态；不要自动重放或扩大读取范围。" } };
}
