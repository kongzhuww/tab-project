import { defineAsyncComponent, defineComponent, h, type AsyncComponentLoader, type Component } from "vue";

export interface ResilientAsyncOptions {
  loadingText?: string;
  errorTitle?: string;
  delay?: number;
  timeout?: number;
  onClose?: () => void;
}

export function defineResilientAsyncComponent<T extends Component = Component>(
  loader: AsyncComponentLoader<T>,
  options: ResilientAsyncOptions = {}
): T {
  const {
    loadingText = "正在加载模块…",
    errorTitle = "模块加载失败（扩展可能刚刚更新）",
    delay = 180,
    timeout = 15000,
    onClose
  } = options;

  const LoadingFallback = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          {
            style:
              "display:flex;align-items:center;justify-content:center;padding:24px;color:var(--muted,#64748b);font-size:12px;"
          },
          loadingText
        );
    }
  });

  const ErrorFallback = defineComponent({
    setup() {
      return () =>
        h(
          "div",
          {
            style:
              "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px;color:var(--text,#334155);font-size:13px;text-align:center;"
          },
          [
            h("p", { style: "margin:0;font-weight:600;" }, errorTitle),
            h(
              "p",
              { style: "margin:0;font-size:12px;opacity:0.75;" },
              "刷新当前标签页即可恢复正常。"
            ),
            h("div", { style: "display:flex;gap:8px;margin-top:4px;" }, [
              h(
                "button",
                {
                  type: "button",
                  style:
                    "padding:6px 14px;border-radius:6px;border:1px solid #0284c7;background:#0284c7;color:#fff;font-size:12px;font-weight:600;cursor:pointer;",
                  onClick: () => window.location.reload()
                },
                "刷新页面"
              ),
              ...(onClose
                ? [
                    h(
                      "button",
                      {
                        type: "button",
                        style:
                          "padding:6px 14px;border-radius:6px;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#334155);font-size:12px;cursor:pointer;",
                        onClick: onClose
                      },
                      "关闭"
                    )
                  ]
                : [])
            ])
          ]
        );
    }
  });

  return defineAsyncComponent({
    loader,
    loadingComponent: LoadingFallback,
    errorComponent: ErrorFallback,
    delay,
    timeout,
    onError(_error, retry, fail, attempts) {
      if (attempts <= 1) {
        retry();
      } else {
        fail();
      }
    }
  }) as unknown as T;
}
