# TabProject 共享 SDK：当前契约

仅用于可信、随工程编译的 Vue 应用，不是外部插件运行时或安全沙箱。模块入口见 [模块索引](../../docs/MODULE_INDEX.md)，视觉规则见 [UI 规范](../../docs/agent/ui.md)。
按子路径导入，不建聚合入口，不在轻量模块描述符中引用 UI。实施轮次、退役模块和当时的验收结果查 Git 历史，不作为当前接口或待办。

## 能力路由

| 子路径 | 当前职责 |
| --- | --- |
| `sdk/ui` | 复用现有窗口、弹窗、表单、分页、空状态、图标、拖动与布局组件；导出以 `src/sdk/ui.ts` 为准 |
| `sdk/data/read-resource` | 单作用域、单查询的只读内存快照，复用 ReadSessionSlot |
| `sdk/motion` | 可打断的视觉过渡与统一时序，不包含业务状态 |
| `sdk/collections` | PrefetchBuffer、ShortTtlTombstoneMap、CancellableWriteQueue 与乐观删除/补位/撤销协调器；不处理接口或鉴权 |
| `sdk/images` | 全局图片查看器入口，不另建渲染器 |
| `sdk/notifications` | 统一非模态通知队列，返回可关闭句柄 |
| `sdk/interactions` | useContextMenu、InlineTitleInput、useInlineTitleEdit、InlineEditStatus；只统一交互，不接管持久化 |
| `sdk/modules` | 复用唯一模块注册表，导出能力门禁、受限存储/请求与生命周期工具 |
| `sdk/slots` | 搜索建议与右键动作挂载槽；不加载第三方代码 |

## 模块分工与生命周期

- 保留 `module.ts` 注册和懒加载；`.vue` 负责显示，`useXxx.ts` 编排与卸载，跨视图状态留在模块 store，平台访问归 service。有复用或清楚边界时才拆，不建空目录。
- 打开、隐藏、退出不是同义词。保留 `src/core/window-manager.store.ts`、`src/dock/dock-lifecycle.store.ts` 和原宿主的忙碌/草稿保护，不绕过门禁强退。
- `capabilities` 声明本身不构成隔离；只有显式经过 `createModuleCapabilityBroker`、`createScopedModuleStorage`、`createScopedModuleFetch` 等受限入口的操作才接受对应校验。可信模块仍可访问平台 API，不宣称全应用沙箱化。
- 不下载执行远端 JS、任意 ZIP 或第三方脚本。存储、网络、账号授权和本机操作继续保留各领域保护，不用万能 SDK 绕过。

## 只读资源

`createReadResource({ load, classify, failure, timeoutMs, staleTime })` 创建独立通道：

- `read(scope, key)` 读取，`read(scope, key, true)` 刷新；同一在途请求共享 Promise。`staleTime` 单位毫秒，默认 0。
- 仅保留一份浅快照；换查询先清旧页，不自动翻页、重试、跨实例共享或持久化。
- 每个账号和授权代次使用新的本地 Symbol；查询键含筛选与分页，不含凭据。换账号、撤权或销毁时同步 `reset()`。
- 权限拒绝由适配器标记 `unauthorized: true`，清空快照；普通失败保留同范围结果。初始数据必须已经确认属于同一范围，不计为新鲜请求。
- `state.phase` 为 idle、loading、refreshing、ready、empty、partial、error 或 unauthorized。错误与数据可共存，SDK 不决定文案、授权或隐藏策略。
- 示例：`src/github/trending-store.ts` 与 `src/github/trending-service.ts`；AI HOT 见 `src/ai-workspace/useAiHotArticles.ts` 与 `src/services/aihot.service.ts`。关闭与暂离时是否取消，由业务适配器明确决定。

## 图片查看器

```ts
import { images } from '../sdk/images';
const preview = images.open({ source: imageBlob, title: '图片预览' });
preview?.close();
```

- `src/layout/AppOverlays.vue` 挂载唯一查看器；没有挂载该宿主的独立入口不自动获得查看器。一次显示一张图，新调用替换旧图。
- 句柄仅关闭本次预览，不误关后来打开的图片。Blob 输入的 URL 由查看器创建/撤销；字符串 blob URL 仍归调用方所有。
- 打开只改变内存与显示，不自动保存、复制或下载。关闭/替换/卸载清理自建 URL；迟到结果不得覆盖新预览，已经提交的剪贴板写入不可撤销。
- 平移、自适应、缩放、标题栏拖动和主题沿用现有界面，不新增第二套窗口。

## 菜单与内联编辑

- `useContextMenu` 复用菜单几何与监听；可见期间监听外部点击、Esc、页面隐藏与离开，关闭和卸载成对清理。不创建遮罩、不执行业务动作；不直接套用于需要越界展开的嵌套子菜单。
- `InlineTitleInput` 保留调用方的 class、maxlength 与指针事件。每次挂载聚焦/全选；非输入法状态下 Enter/blur 提交，Esc 取消并抑制随后的 blur；busy 防重入，revision 用于失败后重试。
- `useInlineTitleEdit<T>` 管理草稿、保存中、错误和会话失效。调用方提供 save、apply、detachedError；切目标或卸载阻止迟到结果回写，不撤销已发出的存储操作，不持久保存草稿。
- 组件不能独自保证完整事务。保存失败保留草稿；apply 失败不能当作存储失败再次提交。存储锁、账号代次和未知结果由对应领域实现负责。

## 动效

```ts
import { useContentSwitchMotion } from '../sdk/ui';
const { panelRef, stop } = useContentSwitchMotion(() => selectedSection.value);
```

- 根元素绑定 ref，`pointerdown.capture` 调用 stop，让拖拽立即接管。业务状态立即切换，只对最终内容做淡入/小位移，不克隆列表或等待旧内容退出。
- 只按内容身份变化播放，首次挂载、同分区刷新或排序不重播；连续切换替换旧动画，卸载清理。
- 非 Vue 场景使用 `createMotionController()`，结束调用 `dispose()`；完成、取消、跳过都释放临时样式。
- 时序以 `MOTION` 为准，响应 `prefers-reduced-motion`。拖动热路径不逐帧更新响应式列表或可继承 CSS 变量；跟手用直接 translate，命中检测每帧合并。

## 挂载槽

- 搜索建议等待上限 1500ms，传递 AbortSignal，忽略取消、超时或注册身份已更换的结果；同步阻塞代码不能靠此超时中断。
- 每提供者最多 10 条，总计最多 40 条；按 priority 稳定合并，不按返回快慢排序。输出为标题、描述、无账号密码 HTTP(S) URL 与提供者徽标，不接受任意行为类型。
- 注册返回的注销句柄核对注册身份，不误删同 ID 的后来注册项。显式按 ID 注销仍是可信宿主行为，不构成权限隔离。
- 菜单动作绑定提供者身份和目标 source；禁用检查异常按禁用处理，执行前重验身份与禁用状态。已经发出的业务动作不能通过注销或 AbortSignal 保证撤销。

## 验收边界

当前命令与覆盖范围见 [测试说明](../../docs/TESTING.md) 和 [工具箱](../../tools/toolbox/README.md)。静态契约、离线行为、隔离浏览器和真实服务分项报告；不把历史轮次通过当作当前验收。
开发构建可能保留旧 hashed chunk 以兼容尚未刷新的标签页；开发产物检查与隔离发行目录检查不可相互替代，不批量删除用户未跟踪文件。
