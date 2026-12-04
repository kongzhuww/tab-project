# docs/history/ 历史档案与迁移台账

本目录归档 tab-project-next（原 LogicWeaver / my-newtab）在各历史重构阶段沉淀的迁移台账、阶段性验收报告与已退役方案记录。

> **读者指引**：
> - **普通使用者与新用户**：请参阅根目录 [README.md](../../README.md)。
> - **日常开发与现行真实入口**：请参阅 [docs/CURRENT_STATE.md](../CURRENT_STATE.md)。
> - **当前模块与组件现行索引**：请参阅 [docs/MODULE_INDEX.md](../MODULE_INDEX.md)。
> - **本目录下的文件仅作为演进历史考证**：其中提及的旧命令、退役脚本、旧测试用例或阶段性未完成状态**不代表当前系统的功能与约束**，禁止据此恢复已删除代码。

---

## 归档文档清单

| 归档文件 | 说明与涵盖内容 |
| :--- | :--- |
| [MODULE_MIGRATION_LEDGER.md](MODULE_MIGRATION_LEDGER.md) | 原 `docs/MODULE_INDEX.md` 中长达 140KB+ 的逐轮迁移日志、阶段性增量摘要与各模块改造历史。 |
| [ARCHITECTURE_MIGRATION_LEDGER.md](ARCHITECTURE_MIGRATION_LEDGER.md) | 原 `ARCHITECTURE.md` 中的历史经典脚本加载顺序、预 SPA 架构台账与代码分拆记录。 |
| [ARCHITECTURE_INCREMENTAL_REVIEW.md](ARCHITECTURE_INCREMENTAL_REVIEW.md) | 历史各轮增量架构审查、草稿保护与原子性写入边界记录。 |
| [MODULE_ARCHITECTURE_REVIEW.md](MODULE_ARCHITECTURE_REVIEW.md) | 历史模组登记阶段架构审查与边界备忘。 |
| [REPOSITORY_CLEANUP_REVIEW.md](REPOSITORY_CLEANUP_REVIEW.md) | 历史死代码清理、无用依赖剔除及原生脚本提纯记录。 |
| [REFACTOR_PROGRESS.md](REFACTOR_PROGRESS.md) | 历史重构里程碑与阶段进度台账。 |
| [PERFORMANCE_HOTSPOTS.md](PERFORMANCE_HOTSPOTS.md) / [2](PERFORMANCE_HOTSPOTS_2.md) / [REVIEW](PERFORMANCE_REVIEW.md) | 历史性能热点分析、内存泄漏排查与渲染优化评估记录。 |
| [SDK_ROUNDS_1_3_ACCEPTANCE.md](SDK_ROUNDS_1_3_ACCEPTANCE.md) | SDK 早期第 1~3 轮实施与验收操作备忘。 |
| [FINAL_ACCEPTANCE.md](FINAL_ACCEPTANCE.md) | 历史版本阶段验收台账与遗留项清单。 |
| [DOCK_MODULES.md](DOCK_MODULES.md) | 历史 Dock 模组大重构期间的过渡状态记录（60KB+）。 |
| [CHAT_P2P.md](CHAT_P2P.md) / [CHAT_P2P_REPAIR.md](CHAT_P2P_REPAIR.md) | 已退役的 P2P 聊天尝试与信令修复记录。 |
| [CHAT_SECURITY.md](CHAT_SECURITY.md) / [CHAT_SESSION.md](CHAT_SESSION.md) / [CHAT_HISTORY.md](CHAT_HISTORY.md) | 已移除的海狸聊天室（v1.0.28 下线）安全、会话与历史存储设计归档。 |
| [CHAT_CAPABILITIES.md](CHAT_CAPABILITIES.md) / [CHAT_CLIENT_LAYERS.md](CHAT_CLIENT_LAYERS.md) / [CHAT_SYNC_PAGES.md](CHAT_SYNC_PAGES.md) / [CHAT_TRANSPORT_BOUNDARIES.md](CHAT_TRANSPORT_BOUNDARIES.md) / [CHAT_ARCHITECTURE_CLOSEOUT.md](CHAT_ARCHITECTURE_CLOSEOUT.md) | 已移除的海狸聊天室能力契约、分层、同步页、传输与收尾审查归档。 |
| [YOUTUBE_CARD_LIFECYCLE.md](YOUTUBE_CARD_LIFECYCLE.md) | 已移除的 YouTube 卡片生命周期归档。 |
| [CLI_CONTROL.md](CLI_CONTROL.md) / [BILIBILI_CLI_ACCEPTANCE.md](BILIBILI_CLI_ACCEPTANCE.md) | 已彻底退役的本机 CLI / Broker 调试桥接说明与历史验证记录。 |
