## 3. 统一 SDK 与共享底座 (`src/sdk/`, `src/core/`)

新功能与模块重构必须优先复用 SDK 与核心工具，禁止重复造轮子：
- `src/sdk/ui`：`AppWindowFrame`（浮窗壳）、`AppModalShell`（通用模态/居中弹窗壳）、`WindowControls`、`ModuleSettingsPanel`、`PaginationBar`（`.sdk-pagination` / `.sdk-page-*`）、`BatchActionBar`、`ContextMenuSurface`、`SearchInput`、`EmptyState`、`SegmentedTabs`、`AppButton`、`AppSwitch`、`CustomSelect`、`AppPromptModal`、`AccountSetupGuide`、`useWindowDraggable`、`useViewportGridPageSize`
- 只读请求与页面状态：`src/sdk/data/read-resource.ts`（`createReadResource`，复用 ReadSessionSlot）。单实例单作用域；切账号或撤权先 reset，禁止以 Token 作键。约定与示例见 `src/sdk/README.md`。
- `src/sdk/motion`：`MOTION`、`createMotionController`（可打断的轻量视觉过渡）；Vue 分区内容使用 `src/sdk/ui` 的 `useContentSwitchMotion`。只按内容身份变化播放，拖拽跟手不得触发响应式列表更新；用法见 `src/sdk/README.md`。
- `src/sdk/collections`：`CancellableWriteQueue`、`ShortTtlTombstoneMap`、`PrefetchBuffer`、`runOptimisticUndoableRemoval`（统一分页缓冲池预取、短时防闪回墓碑与 0ms 乐观删除/补位/撤销回滚）
- `src/sdk/images`：`images.open({ source, title })`（全局共享看图浮层）
- `src/sdk/notifications`：`notifications.show` / `notifications.fetch`（统一非模态通知）
- `src/sdk/interactions`：`useContextMenu`、`InlineTitleInput`、`useInlineTitleEdit`（严禁使用浏览器 `prompt()`）
- `src/sdk/modules` & `src/sdk/slots`：`registerDockModule`、`pluginSlots`
- `src/core/`：`storage-repo.ts`（`readExtensionStorage` / `writeExtensionStorage` / `watchLocalStorageKeys`）、`http-timeout.ts`（`deadlineSignal` / `fetchWithTimeout`）、`read-session.ts`（`ReadSessionSlot`）、`runtime-protocol.ts`（`sendRuntimeMessage` / `createRuntimeMessageRouter`）、`url-utils.ts`（`toHttpsUrl`）
