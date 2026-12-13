# 表格与文件服务交接

当前可用的是多表 **值交换**，不是 Office 保真转换。继续开发时先读 AGENTS.md 和 docs/SYNC_DATA_POLICY.md。工作区含其他功能的未提交改动，不要 reset、整库格式化或批量提交。

## 已落地的边界

- `src/core/file-router.ts`：每个模块组装自己的文件路由。扩展名只决定候选解析器，不是信任依据。按路由限制大小，返回临时预览，不触发写入。不要让首页 import 编辑器。
- `src/core/file-worker.ts`：每次任务新建 Worker，超时、取消、异常和完成均终止。它隔离计算和生命周期，不是权限沙箱；只能运行本地可信代码，不传凭据或目录句柄。
- `src/office/file-io.ts`：CSV、TSV、JSON、XLSX 路由，导入时只提供预览。`OfficeApp.vue` 对 XLSX 二次确认后经 `OfficeSession.create` 新建，持久化、锁、冲突和同步保持原路径。无新增持久化键。导出只下载副本。
- `xlsx.worker.ts` → `xlsx-package.ts` / `xlsx.ts`：经典 ZIP，8 MiB 输入、24 MiB 展开、512 项、15 秒；核对 CRC、实际长度。UTF-8 XML，仅常用 OOXML 路径；不保证兼容所有合法工作簿。只解析值，不把导入的公式写入 f；公式无缓存则拒绝。隐藏行列和工作表会变为可见，日期通常是序列值。单文档仍受 4 MiB 快照上限约束。JSON 才是完整编辑备份。

## 可直接分派的三个独立收尾任务

1. **界面与文案**：修改 `OfficeApp.vue` 和组件商店中英文说明。把导入限制、日期序列、隐藏数据、缓存过期说明整理成折叠帮助，保留确认区关键风险。验收：窄窗口、深色、禁用、取消均可操作；取消前后 `officeDocumentsV1` 不变。不要改转换器。若调整按钮文案需同步浏览器测试选择器。
2. **合成样例和回归**：扩展 `tests/office-xlsx.test.mjs`，增加空表、空字符串、跨表重复地址、错误单元格、损坏关系、16/17 表、512/513 个 ZIP 项、取消后重新导入。只用合成数据，不提交个人工作簿。独立工具可用 openpyxl 生成和验证，不加入产品依赖。
3. **只读文件中心原型**：先写无 UI 的 `src/services/file-catalog.ts` 与测试。定义 `{module, id, title, updatedAt}`，按 `(module,id)` 去重，标题过滤、稳定排序；第一版仅注入表格文档列表，不加载编辑器，不复制正文、不新建持久化索引。禁止跨模块删除、移动和新同步键。提交前单独评审入口及模块开关。

## 不应当作收尾

公式保真（共享/数组公式和外链安全）、日期与数字格式映射、宏和嵌入对象、DOCX/PPTX 编辑、跨模块回收站及持久化迁移需独立设计。不要为了通过样例放宽大小、CSP 或改变覆盖策略。当前没有全局文件数据库，也没有接管现有背包、图片库或笔记。

## 验收

`npm run check`、`npm test`、`npm run audit:chunks`、`npm run audit:office-chunks`、`git diff --check`、`git diff --cached --check`。额外运行 `OFFICE_CHROMIUM_BIN=/path/to/chromium npm run test:office:browser`；临时 MV3 配置在内存截获 XLSX 下载并重新导入，验证确认前不写库、确认后新增文档且公式变为值。不可用日常浏览器资料或真实 WebDAV。
