import { notifications, type NotificationHandle } from "../sdk/notifications";

/**
 * 统一的 B 站模块通知出口（直连 sdk/notifications，不经过 window 全局桥接）。
 * 若测试环境显式注入了 globalThis.showBiliToast，则优先透传给测试桩。
 */
export function notifyBili(
  text: string,
  durationOrOptions: number | Record<string, any> = 3200,
  extraOptions: Record<string, any> = {}
): NotificationHandle | null {
  const opts = typeof durationOrOptions === "object" && durationOrOptions ? durationOrOptions : extraOptions;
  const duration = typeof durationOrOptions === "number" ? durationOrOptions : 3200;
  const g = globalThis as any;
  if (typeof g.showBiliToast === "function") {
    return g.showBiliToast(text, duration, opts);
  }
  const isError = Boolean(opts.isError || /失败|错误|异常|未获取|未找到/i.test(text));
  const title = opts.title || (isError ? "B站操作未完成" : "哔哩哔哩");
  const subtitle = opts.subtitle || (text.length > 36 ? "" : text);
  const message = opts.message || (opts.subtitle ? text : (text.length > 36 ? text : ""));
  const aid = opts.aid ? String(opts.aid) : undefined;
  return notifications.show({
    id: opts.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    appType: "bili",
    appName: "哔哩哔哩",
    icon: "assets/bilibili.svg",
    title,
    subtitle: subtitle || text,
    message: message && message !== subtitle ? message : "",
    showActions: Boolean(opts.showActions || opts.actionLabel),
    actionLabel: opts.actionLabel || "",
    onClick: typeof opts.onClick === "function" ? opts.onClick : null,
    target: opts.target || (opts.bvid || aid ? { type: "bili-video", bvid: opts.bvid, aid } : undefined),
    duration: Math.max(3000, duration)
  });
}
