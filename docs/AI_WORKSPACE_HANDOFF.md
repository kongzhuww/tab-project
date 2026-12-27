# TabProject AI 工作区交接 · v1.0.39-rc.13

## 给下一位 AI

先读仓库 `AGENTS.md`，看 `git status -sb` 和最近提交，再按任务读 `docs/agent/runtime.md`、`docs/SYNC_DATA_POLICY.md`、`docs/TESTING.md`。不要假定工作区干净。这个版本是本地开发检查点，不代表已经发布。不要默认提交、推送、改浏览器权限、安装或替换 Host。

**目标：让用户在浏览器里像使用 Pi 终端一样顺手地完成本机任务，同时能把自己选好的浏览器资料交给不同 Agent。** 不是再做一套知识库、项目管理器或多 Agent 平台。用户已经明确觉得功能偏多。现阶段先实际使用、发现阻力、做减法；没有明确痛点时，不要从路线图里自行挑功能开发。

理想的一次操作：在项目目录里开聊 → 按需加入资料或文件 → 看清谁在什么目录执行什么 → 必要时审批、停止或查看差异 → 能在原会话继续，或把核对过的摘要带到另一位 Agent。常规提问不必先配置、建资料集或填表。

## 现状与入口

- `src/ai-workspace/AiWorkspaceDialog.vue` 组装视图。会话按目录组织；模型、工具权限、当前目录常驻输入栏。`＋` 提供资料检索、附件和 MCP；已挂载时显示数量。`ConversationSidebar.vue` 已简化导航、筛选和项目层级。不要再往主组件堆状态，优先复用独立组件和 composable。
- `use-native-agent.ts`、`src/services/native-bridge.service.ts`、`native-host/tab-project-native-host.mjs`：本机 CLI/ACP，Host 1.13.0，按实际探测能力展示。API/BYOK 是另一条链路。只有显式 `!` 或 `/sh` 才执行直接命令；Agent 不可用时不得降级为 shell。
- `src/background/agent-runtime.ts`、`agent-queue.ts`：支持流式协议的本机任务由 MV3 后台持有。最多 3 个、同目录互斥；目录别名未解析。可关原标签页，不承诺浏览器退出后继续。直接命令和旧连接仍依赖页面。断线未知不自动重发；离开默认暂停待发队列，明确授权只覆盖当批纯文本。逐次审批只对协议实际提出的请求有效。
- `NativeRunTrace.vue`、`MessageMarkdown.vue`、`ReplyFooter.vue`：成功历史记录折叠，异常保留；语言标签与代码分离，用量按需展开。只展示协议返回的信息，不能声称知道模型隐藏推理。Git 项目视图与可选的本轮差异分开；同期写入不等于 Agent 独自所为。`/file`、`/diff` 需要预览和复核。
- `ContextCenter.vue`、`context-basket.ts`、`context-library.ts`：B站、GitHub、书签可直接收集；也支持 Todoist、剪藏、备注、RSS 等。跨标签临时集合最多 10 条，命名保存最多 20 组，仅本机。任务与项目文件留本页。`ProjectMemory.vue` 是按目录手动维护的备忘，不自动提取、注入或改写规则。规则和 Skills 发现仅查元数据，不代表 Agent 已加载。
- `/compact` 是本地摘录、编辑确认、同目录同 Agent 新草稿，不是原生压缩。`/handoff` 支持跨 Agent 和终端交接，不继承旧会话 ID 或 MCP。终端只读领取 `handoff.get`，交接码 15 分钟有效，结果手动粘贴、预览，不开放自动回写。

## 不改变的边界

用户选资料，模型按需读，默认只交索引；视频固定 BV 和分 P，不默认预取字幕或评论。沿用 `tab_read`、`tab_batch`、`tab-read` 和既有 Skills，不另造资料桥。检索、分享、详情读取各自核对授权，不放宽来源、端点或版本校验。草稿、发送内容、聊天历史、本机存储、同步相互独立；不自动发送、不覆盖目标草稿。切换 Agent、目录、授权或页面后拒绝迟到结果。无需为普通 UI 调整重新部署 Host。

## 下一步怎么判断

1. **先找一个真实卡点。** 请用户给最近一次不顺手的任务或截图，优先排查误发、丢草稿、权限误导、后台状态与历史不一致，再看可读性和多余点击。先复现再改，避免大改布局。
2. **优先维持简单。** 同一任务不重复建入口。常用操作保持直接，低频项按需展开。以 900px 窄窗和常用宽屏、三种主题、键盘与鼠标都能完成为验收。视觉变更给出前后证据。
3. **明确需求后再讨论**原生压缩、自动化、系统级常驻、终端任务接管或多 Agent 编排。自动记忆、自动写规则、无人值守扩权均不在默认计划内。需要新能力时先看现有协议和开源实现，不靠提示词假装支持。

## 验证与遗漏

- `npm run check`、`npm test`、`node scripts/generate-readonly-contract.mjs --check`、`git diff --check`，有暂存时再跑 `git diff --cached --check`。隔离浏览器：设置 `OFFICE_CHROMIUM_BIN` 指向本机 Edge/Chromium，再执行 `node scripts/test-agent-background.mjs`。使用合成数据、真实 Vue 和 MV3、模拟 Native 端口，不访问个人浏览器或付费服务。
- 既有混合工作区曾有 3 项 WebDAV 文案断言失败，涉及 `github-sync-preview`、`security-and-installer`、`sync-three-way-shards`。先区分提交快照与工作区，不为通过测试顺手修改无关翻译或同步逻辑。
- 已跑过后台接管、队列、交接、资料集、项目记忆及界面专项；这不代表真实 Agent、各账号、系统通知及文件夹选择器已全链路验收。用户重新加载扩展后，真实使用反馈优先于新增功能。
