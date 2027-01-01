# 共享能力怎么选

先查 [SDK 当前契约](../../src/sdk/README.md)，只读目标小节；完整导出以对应子路径源码为准，不另维护组件清单。

- 窗口、表单、分页、图标 → `sdk/ui`；标题编辑与右键菜单 → `sdk/interactions`。不使用浏览器 prompt，不用全局覆盖修局部界面。
- 只读快照 → `sdk/data/read-resource`。切账号或撤权先 reset，不以 Token 作键；纯服务的读取会话见 `src/core/read-session.ts`。
- 预取、乐观删除与撤销 → `sdk/collections`；大列表与拖动 → `sdk/virtual`。写入结果未知不能当作失败重试。
- 图片预览 → `sdk/images`；非模态通知 → `sdk/notifications`；可打断过渡 → `sdk/motion`。拖动热路径不逐帧更新响应式列表。
- 内置模块注册 → `sdk/modules`；搜索与菜单挂载 → `sdk/slots`。声明不替代运行时授权。
- 扩展存储、请求超时、后台消息、URL → `src/core/storage-repo.ts`、`src/core/http-timeout.ts`、`src/core/runtime-protocol.ts`、`src/core/url-utils.ts`。

跨模块只共享相同语义；账号、权限、错误恢复和持久化策略仍由领域负责。仅当现有实现不适用且新抽象能替代重复代码时才扩展。
