# ZIP 更新助手（可选）

只适用于 `tab-project-v版本号-extension.zip` 解压加载的桌面 Chrome / Edge。固定 ID：`koeabjdaahcacpidhgpbdhbbkkbhahcl`。商店版由商店管理；源码目录和没有固定 ID 的旧 ZIP 不能绑定。

首次迁移请先导出数据，留好附件和不能随备份迁移的配置。停用旧扩展，解压到**新的独立目录**，开启开发者模式，加载解压缩的扩展，检查 ID，恢复并重新授权。数据按浏览器和配置文件隔离；相同 ID 不是跨机数据同步。不要把个人文件放在扩展目录中，助手会替换整个目录。一个浏览器的不同配置文件不要绑定不同副本。

## 安装（Windows / macOS）

从可信仓库取得本目录，保持 `register_host.py`、`updater.py`、`transaction.py` 和 `identity.json` 在一起，放在扩展目录之外。使用当前普通用户和稳定安装的 Python 3.10+，无需 pip。不要使用管理员权限、临时虚拟环境或符号链接。以下命令在本目录执行，把目录换成已加载的解压目录（直接包含 manifest.json），Edge 将 chrome 换为 edge。

```powershell
py -3 -B register_host.py install --browser chrome --root "D:\Apps\TabProject"
```

```sh
python3 -B register_host.py install --browser chrome --root "$HOME/Applications/TabProject"
```

助手复制到当前用户的 TabProject/ZipUpdaterHost 下（Windows LocalAppData，macOS Library/Application Support），按浏览器单独注册 `com.tabproject.zip_updater`。移动目录或升级助手后重新运行安装命令。卸载只移除该助手的注册和文件，不卸载扩展：`python3 -B register_host.py uninstall --browser chrome`（Windows 用 `py -3` 替换 `python3`）。

## 已发布版本

设置 → 关于 → 检查更新，选择稳定或预览通道，再点检查。仅主动查询公开 GitHub Releases 的最近 20 个发布，预览允许正式版和 rc.N。保存未完成的工作再点「一键升级」，首次需允许可选 nativeMessaging 权限。此浏览器权限也适用于其他原生桥，不是只读权限。助手只接受更新动作和目标标签，不接受路径、URL、命令或回退。不会更新助手自身。

助手独立从官方 GitHub API 取对应资产和 SHA-256，检查版本、身份、大小和路径，暂存后替换，成功通知扩展重新加载。信任边界是官方 GitHub 仓库及 HTTPS；摘要不是独立发布者签名，固定 ID 也不证明代码可信。缺摘要或校验不通过时拒绝自动更新。没有助手也可解压新包、备份并替换原目录，再在扩展管理页重新加载，不要卸载。

## Windows 构建、Mac 使用（未发布或同版本）

仓库根目录运行 `npm run release:build`，得到 ZIP 和 SHA256。自行把 ZIP 传到 Mac，保留原文件名，核对构建机打印的摘要。首次使用先解压并加载，以后可以在 Mac 的助手源码目录执行：

```sh
python3 -I -B updater.py --local "$HOME/Applications/TabProject" "/绝对路径/tab-project-v1.0.40-extension.zip" "构建机输出的64位小写SHA256"
```

只从可信构建机取包和摘要；本地命令允许同版本替换，不从浏览器接收文件路径。执行后手动重新加载。Mac 不会自动获知 Windows 上未发布的变更。

## 回退与中断

暂停使用扩展，确认没有安装正在进行。仅恢复扩展文件，不恢复存储或撤销数据迁移。在本目录执行 `python3 -I -B updater.py --rollback "/已绑定的绝对目录"`，然后重新加载。最近一次备份保存在同级隐藏目录 `.目录名.zip-updater-backup`。正常替换失败会尝试自动恢复；断电或中断后若目标目录缺失，请先保留所有备份，确认内容后手动改回原名，不要重复点击更新。
