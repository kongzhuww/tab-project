# tab-read（仓库内 CLI）

- `tab-read read bilibili.searchVideos --params-file "params.json"`：文件为 UTF-8 JSON 对象（如 `{"query":"示例"}`）；按命令行顺序合并参数，后值覆盖前值。
- `tab-read batch --validate --file calls.json` 或 `tab-read batch --validate -`：离线检查 1–10 项、48 KiB、只读方法、结构、声明的必填键和预算范围。依赖仓库内 Host 和方法目录，不连接 IPC；不验证业务值、组合条件、账号或授权。
- `tab-read doctor`：仅请求 diagnostics，核对 IPC、Host 与扩展的协议和契约；加 `--verbose` 查看 Node、Host、扩展版本。启动 CLI 本身需要可用的 Node。
- 校验和诊断成功只输出 `OK`；正常查询和详细诊断输出 JSON。CLI 失败返回退出码 1，stdout 为单行 `{"ok":false,"error":{"code":"…","message":"…"}}`，保留服务端的 nextAction。批查逐项错误仍查看原始结果。

## 批查（本机 IPC）

输入为 UTF-8 JSON 数组（可带 BOM），例如 `[{"method":"capabilities"},{"method":"help","params":{"method":"todoist.listTasks"}}]`。PowerShell 和 cmd 均可用 `tab-read batch --file ".\batch input.json"`，相对路径从当前目录解析。

PowerShell 7 可直接管道输入（Windows PowerShell 5.1 含中文时优先用文件）：

```powershell
'[{"method":"capabilities"}]' | tab-read batch -
```

cmd 可用 `tab-read batch - < "batch input.json"`。脚本也可直接向 stdin 写入 JSON 后关闭输入。原有内联 JSON 形式仍可用。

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
