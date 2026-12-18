import { moduleIcons } from '../sdk/ui/module-icons';
export const archivedItems = [
  {
    id: 'file-center', title: '文件中心', version: 'v0.1.0', kind: 'module', category: 'productivity',
    categoryLabel: '独立模块 · 资料', icon: moduleIcons.backpack, author: 'tab-project',
    desc: '按标题查找背包、图片库、书籍与表格，管理双向引用和回收站。', tags: ['文件', '检索', '引用', '回收站'],
    builtIn: true, isDev: true, devNotice: '默认关闭。仅按需读取现有资料，不扫描磁盘。引用随 WebDAV 同步，不包含原文件。'
  },
  {
    id: 'diagnostics', title: '开发者诊断', version: 'v0.1.0', kind: 'module', category: 'system',
    categoryLabel: '开发工具 · 诊断', icon: moduleIcons.diagnostics, author: 'tab-project',
    desc: '查看页面启动耗时、托管定时器、活跃音频轨、分层存储占用与模块权限边界。', tags: ['诊断', '性能', '存储', '权限'],
    builtIn: true, isDev: true, devNotice: '仅供开发者使用，默认关闭、纯本地运行，绝不采集或上传遥测数据。'
  },
  {
    id: 'office', title: '表格编辑器', version: 'v0.1.0', kind: 'module', category: 'productivity',
    categoryLabel: '独立模块 · 表格', icon: moduleIcons.office,
    desc: '基于 Univer 开源核心的本地表格编辑器，支持基础公式、多工作表、自动保存，以及 XLSX（仅值）、CSV/TSV 与完整 JSON 快照交换。',
    author: 'tab-project / Univer', tags: ['表格', 'XLSX', 'CSV', '本地草稿', '独立页面'], builtIn: true, isDev: true,
    devNotice: '实验性，新用户默认关闭、需单独启用。XLSX 仅交换全部工作表的值（≤8 MiB、≤16 表），隐藏内容将变为可见，公式仅取可能过期的缓存值（无缓存将拒绝），日期通常为数字序列；不保留格式、图表、宏，也不支持 Word/PPT。CSV 仅导出当前表（≤2 MiB）；完整编辑备份请导出 JSON（单文档 ≤4 MiB、整库 ≤50 份 / 12 MiB）。已保存文档遵循已配置的 WebDAV 同步与加密设置。'
  },
];
