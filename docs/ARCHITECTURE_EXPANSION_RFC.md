# 下一阶段核心架构演进设计（RFC & 原型验证）

> **定位**：本文档针对 [OFFICE_HANDOFF.md](OFFICE_HANDOFF.md) 中列出的六项高风险底层架构任务，给出**零迁移增量演进**设计方案、安全边界、数据持久化/同步策略（遵循 [SYNC_DATA_POLICY.md](SYNC_DATA_POLICY.md)）及可执行原型对照。
> **状态**：已完成首版工程落地并接入对应模块（仍严格遵守默认关闭 / 零迁移 / 只读预览 / 隔离锁等安全边界）。

---

## 全局不变量与总原则

1. **零迁移增量演进**：保留现有 `officeDocumentsV1`、`logicweaver_prompt_backpack_v1`、`logicweaver_saved_articles_v1`、`bookmarkBooksV1`、`imageLibraryV1` 等权威键与既有同步分片；新增能力均采用独立注册键与可选同步分域，旧版本客户端升级后不丢数、不静默迁移旧数据。
2. **明确功能边界**：
   - Excel：基于函数白名单与外部引用拦截实现**受限本地公式保真**，高风险/外链/宏一律降级为缓存值或拒绝。
   - Word / PPT：第一阶段仅作**纯前端 Worker 只读解析与结构化预览**（提取文档大纲、段落、表格、幻灯片与讲稿），不新增 DOCX/PPTX 在线编辑器，不执行文档内嵌脚本或外部资源请求。
3. **写前校验与原子提交**：无论是公式展开、分片上传还是版本恢复，均须先完成完整校验（哈希、大小、权限、冲突令牌），再提交索引或持久化写入；严禁静默截断或发布残缺清单。
4. **模块隔离与边界**：纯计算与文档解析（公式策略、DOCX/PPTX 预览）限制在 `src/office/` Worker 与按需模块内，经 `audit:chunks` 与 `audit:office-chunks` 确认不进入首屏 `newtab` 依赖图；`unifiedTrashV1` 与 `fileReferencesV1` 注册在独立的 `file_lifecycle` 同步分域，而 `documentVersionHistoryV1` 明确保持本机 local-only。

---

## 1. Excel 公式保真转换与安全策略

### 1.1 现行基础与痛点
- 现行 `src/office/xlsx.ts` 为纯值交换：导入时遇到 `<f>` 强制剥离并仅保留缓存 `<v>`（无缓存即拒绝）；导出时拒绝写回未计算公式并只输出 `<v>`。
- 若直接透传原始 `<f>` 字符串，将引入以下风险：
  1. **外部引用与数据渗漏**：`[other.xlsx]Sheet1!A1`、`\\server\share\...`、`https://...`、`WEBSERVICE(...)`、`IMAGE(...)`、`IMPORTXML(...)`、`HYPERLINK(...)` 等公式可能诱导外网探测、UNC 凭据泄露或加载不可信外链。
  2. **共享/数组公式语义失真**：OOXML 中 `<f t="shared" si="0" ref="A1:A10">...</f>` 仅在主单元格写一次公式，从属单元格仅写 `<f t="shared" si="0"/>`；若原样保留而不展开相对偏移，Univer 无法还原从属单元格公式。
  3. **语法/深度炸弹与循环计算**：超长公式或深层嵌套括号、宏表函数（`CALL`、`REGISTER.ID`、`EXEC`）及 DDE（`cmd|`、`MSEXCEL|`）必须阻断。

### 1.2 策略与转换流水线

```
OOXML <c> (<f>, <v>, t)
  ├── 含 vbaProject / macroEnabled / DTD ──────────────▶ 整包拒绝（延续 xlsx-package.ts / xlsx.ts 红线）
  ├── 无缓存 <v> 且开启严格保真模式？ ──────────────────▶ 仅当公式通过白名单且可确定无外链时才允许进入编辑态重新计算；否则按现行策略拒绝
  └── 解析公式 AST / 词法扫描
        ├── 命中黑名单特征（外链 `[...]`、UNC/URL、DDE、宏函数、网络函数）
        │     └── 降级为纯缓存值（剥离 f，保留安全 v，计数 downgradedFormulas++ 并向确认区报告）
        ├── 命中未收录函数或超限（长度 > 8192 / 嵌套 > 64 / 含动态数组溢出不支持语法）
        │     └── 降级为纯缓存值（保守降级，绝不静默丢格）
        └── 全部函数均在本地纯计算白名单内
              ├── t="shared"：登记主公式 (si, baseRow, baseCol, ref)，为从属单元格按行列偏移重写相对引用（保留 $A$1 / $A1 / A$1 锚点，跳过字符串字面量）
              └── 写入标准化 Univer f（统一补齐前导 '='），并保留缓存值 v 供离线预览
```

- **导入确认区交互升级（未来接入）**：将现有 `pending.formulas` 拆分为 `preservedFormulas`（已保真本地公式数）、`downgradedFormulas`（因外链/网络/未支持函数已降级为值的公式数）及具体原因摘要，二次确认后再建档。
- **导出策略**：保留“导出仅值 XLSX（跨软件值交换）”为默认安全出口；若未来增加“导出带公式 XLSX”，仅允许导出白名单公式且必须同时写出已计算的缓存 `<v>`。

### 1.3 对应原型
- 实现：[src/office/xlsx-formula-policy.ts](file:///Users/kongzhu/tab-project/src/office/xlsx-formula-policy.ts)（已接入 `src/office/xlsx.ts` 与 `OfficeApp.vue` 可选「保留白名单」导入模式）
- 核心能力：`evaluateFormulaSecurity`（词法扫描函数名、屏蔽字符串字面量、拦截外链/DDE/网络函数/嵌套过深）、`expandSharedFormula`（精确按 `base -> target` 行列差展开共享公式并保护 `$` 绝对引用锚点与字符串常量）。

---

## 2. Word、PPT 底层文档转换架构（只读解析与预览）

### 2.1 第一阶段定位与安全红线
- **只读不写**：只将 `.docx` / `.pptx` 解析为**内存态只读预览模型 (`DocumentPreviewModel`)**，复用 `src/core/file-router.ts` 与 `src/core/file-worker.ts` 在单次销毁的 Web Worker 中执行，不写入 `officeDocumentsV1`，也不接管现有笔记或资料库。
- **零外部请求与零可执行 HTML**：严禁把 OOXML 内嵌的 `vbaProject.bin`、`oleObject`、`ActiveX`、DTD、外链媒体/关系（`TargetMode="External"` 的非超链接部件）或原生 XML 转为可执行 HTML；仅输出受控结构化块（标题、段落、列表项、纯文本表格、幻灯片与演讲备注）以及经过协议白名单（仅 `https:` / `http:`）校验的纯文本链接元数据。

### 2.2 分层解析架构

1. **ZIP 安全解包层**：延续 `xlsx-package.ts` 的经典单卷 ZIP 校验策略（总包 ≤ 12 MiB，展开 ≤ 32 MiB，条目 ≤ 1024，CRC32 与实际解压字节数双重校验，禁止 `..` 路径穿越、`\0`、`vbaProject`、`macrosheets`、`embeddings/` 自动忽略或拒绝宏）。
2. **XML 流式解析层**：继续使用 `saxes`（禁止 DTD、限制深度 ≤ 64、节点数上限），仅读取白名单部件：
   - **DOCX**：`[Content_Types].xml`、`word/_rels/document.xml.rels`、`word/document.xml`（可选 `word/styles.xml` 仅读取样式 ID→大纲级别映射）。
   - **PPTX**：`[Content_Types].xml`、`ppt/_rels/presentation.xml.rels`、`ppt/presentation.xml`（按 `p:sldIdLst` 顺序解析 `r:id`）、`ppt/slides/slide*.xml`、`ppt/slides/_rels/slide*.xml.rels` 及对应 `ppt/notesSlides/notesSlide*.xml`。
3. **统一预览中间表示 (`DocumentPreviewModel`)**：
   - 包含 `kind: 'docx' | 'pptx'`、`title`、`blocks` / `slides`、`warnings`（如存在被跳过的宏/嵌入对象/截断提示）、`stats`（字数、段落/幻灯片数）及 `truncated: boolean`。
   - 提供纯函数 `toPreviewMarkdown(model)` 导出可读摘要文本，便于未来接入只读文档阅读器（如 `FloatingDocumentViewer.vue`）或“摘要导入资料库”。

### 2.3 对应原型
- 实现：[src/services/ooxml-preview.ts](file:///Users/kongzhu/tab-project/src/services/ooxml-preview.ts)（已接入 `src/office/ooxml-preview.worker.ts`、`document-preview-router.ts` 与 `OfficeApp.vue` 只读预览面板）
- 核心能力：经典 ZIP 校验与安全解包、`parseDocxPreview`（标题层级、列表、表格、`https:` 超链接校验与安全文本提取）、`parsePptxPreview`（按 `sldIdLst` 顺序读取幻灯片文本/表格/讲稿）、`toPreviewMarkdown`。

---

## 3. 跨模块文件身份与引用关系

### 3.1 零迁移身份协议
- 遵循 [file-catalog.ts](file:///Users/kongzhu/tab-project/src/services/file-catalog.ts) 的 `(module, id)` 双元身份约定：
  - 每个模块继续保留自有权威主键（如 `office:office_<uuid>`、`backpack-prompt:<id>`、`backpack-article:<id>`、`bookmark-book:<id>`、`image-library:<sha256>`、`todoist-task:<id>`），**不迁移现有键，不强制改写旧 ID**。
  - **禁止以 URL 或目录路径当唯一跨设备主键**（书签书籍延续路径+URL 重绑定，详见 [SYNC_DATA_POLICY.md](SYNC_DATA_POLICY.md)）。

### 3.2 引用关系图设计（独立注册键策略）
- 未来接入时新增独立用户资料键（拟定 `fileReferencesV1`，须经审核注册入 `BACKUP_MODULES` 的新分域或 `backpack` 关联分域）：
  - 存储方向边 `FileReferenceEdge`：`{ id, source: { module, id }, target: { module, id }, relation: 'embeds' | 'links-to' | 'derived-from' | 'attached-to', createdAt, updatedAt }`。
  - **三方合并策略**：按稳定边 ID 或规范 `(source, target, relation)` 键合并并记录删除墓碑，避免离线多端增删引用后静默复活。
- **核心不变量**：
  1. **防环约束**：`derived-from` 等衍生血缘边禁止形成环路，写入前进行有向图可达性检测。
  2. **删除前影响分析 (`analyzeDeleteImpact`)**：删除任一目标资源（如图片原图或表格）前，只读查询所有入站引用方（`referencedBy`），由 UI 明确提示“仍有 N 处引用”，提供**解除引用**或**中止删除**，禁止跨模块悄悄级联删文件。
  3. **悬空边巡检 (`reconcileReferences`)**：对比各模块只读 ID 集合，标记目标/来源已消失的孤立边，供手动清理而非自动篡改业务模块正文。

### 3.3 对应原型
- 实现：[src/services/file-references.ts](file:///Users/kongzhu/tab-project/src/services/file-references.ts)（已注册 `fileReferencesV1` 至 `file_lifecycle` 同步分域与锁机制）

---

## 4. 统一回收站和版本历史

### 4.1 持久化与同步分类（遵循 SYNC_DATA_POLICY.md）

| 数据集 | 建议分类 | 存储边界与淘汰策略 | 同步与冲突规则 |
| --- | --- | --- | --- |
| **统一回收站** (`unifiedTrashV1` 拟定) | 用户创作/整理的可恢复删除记录 | 按模块快照保存，设默认 30 天 TTL（与 `TOMBSTONE_TTL_MS` 对齐）及独立字节上限（如 16 MB），**仅淘汰最旧回收记录，绝不触碰活跃数据** | 移入回收站时，同时向原集合写入删除墓碑；从回收站恢复时，若原 `(module, id)` 已被新建或修改，**禁止静默覆盖**，必须选择「恢复为副本」或「显式替换」 |
| **版本历史** (`documentVersionHistoryV1` 拟定) | **本机可再生恢复缓存（local-only）** | 默认仅留本机 `chrome.storage.local` 或 IndexedDB，不同步到 WebDAV（避免多端历史快照体积爆炸）；按 `(module, id)` 维护环形历史，相邻内容 SHA-256 相同则去重，单文档保留最近 N 条 + 里程碑标记 | 恢复任意历史版本前，**必须先为当前编辑态草稿写入一条 `pre-restore` 安全检查点**，确保回滚操作自身可逆 |

### 4.2 防止“已彻底删除记录在 WebDAV 复活”
- 现行 `src/services/sync-three-way.ts` 使用 `TOMBSTONE_TTL_MS`（30 天）阻断单端删除的条目复活。
- 接入统一回收站后必须遵守**两阶段删除不变量**：
  1. **软删（移入回收站）**：原模块删除条目并生成墓碑 `deletedAt`；回收站保存完整快照与 `trashId`。
  2. **彻底清除 / TTL 过期**：仅清除回收站记录并刷新对应原模块墓碑时间戳；任何只看到旧版本云端分片的设备都会被墓碑拦截，不会把已彻底删除的条目重新放回活跃列表或回收站。

### 4.3 对应原型
- 实现：[src/services/trash-and-history.ts](file:///Users/kongzhu/tab-project/src/services/trash-and-history.ts)（`unifiedTrashV1` 已注册 `file_lifecycle` 同步分域，`documentVersionHistoryV1` 仅留本机，已接入 `OfficeSession` 与 `OfficeApp.vue`）

---

## 5. 大文件二进制分片、去重与增量同步

### 5.1 现行边界与演进目标
- 现行 `src/services/webdav-blobs.ts` 与 `src/services/webdav-library-assets.ts` 采用**整文件 Base64-JSON 信封**，单文件上限 **14 MB**，并在 `webdav-crypto.ts` 中限制单次加密 JSON 载荷 ≤ **20 MB**（Base64 膨胀约 1.33×）。
- 当壁纸包、高清图库或未来附件超过 14 MB，或大包仅改动少量资源时，整包重传不仅容易触发浏览器内存峰值与 WebDAV 超时，也无法增量复用。

### 5.2 分片协议设计（完全兼容现有 14 MB 单文件）

1. **双轨兼容**：`<= 14 MB` 的既有图库与壁纸附件维持现有单文件格式不变；大于阈值的二进制或支持增量的大包采用 `ChunkedBlobManifest`（`kind: 'tab-project-chunk-manifest'`, `version: 1`）。
2. **内容寻址分块 + 端到端加密**：
   - 将原始字节流按固定上限块大小（如 `512 KiB`–`1 MiB`，或后续可配 CDC 锚点）切分，计算每块 `chunkHash = SHA-256(plainChunk)` 与总哈希 `totalHash = SHA-256(plainAll)`。
   - **去重作用域**：同一份 chunk 若已在本地映射或远程清单中出现（同 `chunkHash` 与同加密模式），上传前直接复用，实现跨文件、跨版本的增量传输。
   - **加密绑定**：开启备份加密时，每块单独使用随机 `IV` + `AES-256-GCM` 加密，并将 `chunkHash` 与块序号绑定为附加认证数据（AAD），防止远程篡改或换块攻击。
3. **原子提交与校验顺序（延续 `webdav-library-assets.ts` 原则）**：
   - **上传顺序**：先并发受限上传所有缺失块（带 `If-None-Match: *` 防覆盖）→ 全部成功后才写入清单文件（Manifest）→ 最后更新主同步索引。任一块上传失败则立即中止，绝不发布残缺清单。
   - **下载顺序**：先读取 Manifest → 逐块拉取并解密、核对 `chunkHash` 与块长度 → 拼接后核对 `totalHash` 与 `totalBytes` → 校验全部通过后再写入本地存储/IndexedDB。
4. **并发安全的延迟垃圾回收（Mark-and-Sweep with Grace Period）**：
   - 清单替换或删除后，**严禁立即 DELETE 远程孤立分块**（其他离线设备可能正在引用旧版本分块）。
   - 仅当某 `chunkHash` 不被任何活跃清单及最近历史窗口引用，且超过安全宽限期（如 7 天）后，才进入待清理队列。

### 5.3 对应原型
- 实现：[src/services/webdav-blob-chunks.ts](file:///Users/kongzhu/tab-project/src/services/webdav-blob-chunks.ts)（已接入 `src/services/webdav-blobs.ts` 可选 `allowChunked` 分片同步通道）

---

## 6. SDK 权限体系和模块生命周期重构

### 6.1 现行缺陷
- [src/sdk/modules.ts](file:///Users/kongzhu/tab-project/src/sdk/modules.ts) 与 [src/modules/registry.ts](file:///Users/kongzhu/tab-project/src/modules/registry.ts) 目前将 `capabilities: readonly string[]` 仅作为文档元数据（`Metadata is not a security sandbox`）。
- 生命周期分散在 `DockModuleDefinition.lifecycle` 与 [src/core/window-manager.store.ts](file:///Users/kongzhu/tab-project/src/core/window-manager.store.ts) 中，缺乏统一的状态机、异步切页取消信号、未保存草稿退出隔离以及运行时能力门禁。

### 6.2 能力权限门禁（Capability Broker）

| 能力标识示例 | 默认策略 | 运行时强制校验点 |
| --- | --- | --- |
| `storage:own-keys` | 声明即授予（仅限 `settingsKeys` 白名单） | 拦截跨模块任意写入其他模块受保护键（如 `officeDocumentsV1`） |
| `storage:shared-read` | 显式声明只读作用域 | 仅供只读目录/全局搜索聚合，禁止返回写句柄 |
| `network:fixed-origin:<origin>` | 声明固定上游域名 | 校验请求 URL `origin`，禁止将特定模块 Token 转发到非声明域名 |
| `network:optional-origin` | `ask`（衔接 `origin-permissions.ts`） | 必须经用户交互触发 `chrome.permissions.request` 授权后放行 |
| `fs:user-picked` / `native:stdio` | `ask` / 默认禁用 | 必须由当前用户显式开启模块且通过会话级/调用级授权审批 |
| `worker:compute` | 声明即授予 | 绑定 `AbortSignal` 与超时终止，禁止向 Worker 传入凭据或目录句柄 |

### 6.3 统一生命周期状态机

```
  unloaded ──(open)──▶ loading ──(view ready)──▶ active
     ▲                   │                         │  ▲
     │            (abort / error)            (hide)│  │(open)
     │                   ▼                         ▼  │
     │                 error                     hidden
     │                                             │
     └──(dispose ok)── unloading ◀──(quit / disable)┘
                           │
               (canUnmount=false / beforeQuit throws)
                           ▼
                    回滚至 active/hidden（保留草稿，阻断卸载）
```

- **单调代际号 (`transitionVersion`) + `AbortSignal`**：每次 `open` / `hide` / `quit` 递增代际号并中止旧过渡信号；慢速 `loadView` 返回时若已过时，立即丢弃并避免僵尸视图挂载。
- **未保存草稿保护**：`quit` 时先检查 `canUnmount()`，再执行有超时保护的 `beforeQuit()`；任一环节失败则中止卸载并保留现场（与 `officeDockModule` 既有不变量一致）。
- **外部网页插件扩展对齐**：该模型后续可直接映射至 `WebPluginFrame.vue` 的 `postMessage` 沙箱协议校验，无需推翻内置模块注册结构。

### 6.4 对应原型
- 实现：[src/sdk/module-lifecycle.ts](file:///Users/kongzhu/tab-project/src/sdk/module-lifecycle.ts)（已从 `src/sdk/modules.ts` 导出并接入 `src/modules/registry.ts` `createDockModuleCapabilityBroker` 与 `dock-lifecycle.store.ts` 超时保护）

---

## 7. 评审与分步上线检查表

在将上述任一原型合入线上代码前，必须逐项完成以下评审与门禁：

1. **存储键与同步评审**：若启用新持久化键（如 `fileReferencesV1`、`unifiedTrashV1`），必须按 [SYNC_DATA_POLICY.md](SYNC_DATA_POLICY.md) 明确注册到 `BACKUP_MODULES`、`webdav-shards.ts` 与 `sync-payload.ts`，并补齐损坏载荷、双端冲突与墓碑不复活测试。
2. **包体积与首屏隔离评审**：Word/PPT 解析器、公式策略器必须严格限制在 Worker 或按需模块内，通过 `npm run audit:chunks` 与 `npm run audit:office-chunks` 确认不进入首屏 `newtab` 依赖图。
3. **默认关闭与向后兼容评审**：高风险能力（公式保真、Word/PPT 预览、分片大文件同步）须保持灰度开关或严格兼容旧数据，不得破坏既有用户资料或 WebDAV 旧 manifest 恢复流程。
4. **真实环境验收**：纯单测 fixture 通过不代表真实浏览器/WebDAV 验收；正式合入后需在独立测试配置中执行浏览器与真实服务端回归。
