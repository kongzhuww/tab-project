# ego 只读客户端

这里是 `client.mjs` / `discovery.mjs` 的维护源。部署到本机技能时复制这两个文件；本机可选 `extension-id.txt` 不提交。工具不进入扩展安装 ZIP，不依赖 Agent Reach。

在 `ego-browser nodejs` 的脚本中导入 `client.mjs`，调用 `getReadOnlyCapabilities()` 或 `callReadOnly(method, params, options)`。两者均输出 JSON 并返回结果；失败设置退出码。最新方法参数以扩展的 `capabilities()` 为准。

- 默认从自己任务页的 `chrome://extensions/` 读取已启用 TabProject 的 ID，再验证 `readonly.html` 的运行时身份和只读 API v1。
- 自动发现不可用时，才使用助手旁可选 `extension-id.txt` 中按空白分隔的 ID；不读取浏览器个人目录、用户网页或凭据。
- 多个可用安装返回 `AMBIGUOUS_EXTENSION` 和候选，用户选择后传 `options.extensionId`；显式选择不扫描其他扩展。
- `EXTENSION_NOT_FOUND` 提示加载/重载新版；`EXTENSION_ACCESS_BLOCKED` 交给用户核查 ego 调试设置，不自动降低安全设置。
- 一个目标复用一个任务空间，默认名为 `tab-project-readonly`；已有本目标空间时传 `options.taskName`。用户接管则停止。
- 成功验收后，在新一轮脚本调用 `finishReadOnlyTask({ taskName })`（默认名称可省略），只关闭自己的页面；错误或用户接管时先停止诊断。

```js
import { getReadOnlyCapabilities, callReadOnly } from './client.mjs';
const options = { taskName: 'my-readonly-goal' };
await getReadOnlyCapabilities(options);
await callReadOnly('github.getRepository', { repo: 'octocat/Hello-World' }, options);
// 新一轮脚本：
// import { finishReadOnlyTask } from './client.mjs';
// await finishReadOnlyTask({ taskName: 'my-readonly-goal' });
```

离线回归：`node --test tests/readonly/*.test.mjs`。只使用合成扩展元数据、VM 和模拟任务空间；真实浏览器安装、调试权限和网络读取需要单独验收。
