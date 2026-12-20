<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { AppIcon } from "../sdk/ui";
import type { GuideSpread } from "./book-guide-types";

const props = withDefaults(defineProps<{
  open: boolean;
  title?: string;
  spreads?: GuideSpread[];
  helpSelector?: string;
}>(), { title: "书签看板使用手册", helpSelector: ".launcher-page-help" });
const bookCaseRef = ref<HTMLElement | null>(null);

const emit = defineEmits<{
  (e: "close"): void;
}>();

const currentSpreadIndex = ref(0);

const defaultSpreads: GuideSpread[] = [
  {
    chapterTitle: "基础篇 · 文件夹与整理",
    left: {
      tag: "第 1 篇 · 结构搭建",
      title: "🗂️ 文件夹怎么创建？",
      badge: "基础技巧",
      steps: [
        {
          icon: "🖱️",
          title: "在空白处点击鼠标右键",
          desc: "书签主面板没有突兀的新建按钮。请在图标之间的任意空白区域点击鼠标右键。"
        },
        {
          icon: "📐",
          title: "选择大文件夹或中文件夹",
          desc: "「大文件夹」支持 2×2 大格九宫格预览，适合高频分类；「中文件夹」紧凑小巧，适合日常书签归档。"
        },
        {
          icon: "✏️",
          title: "命名与大小调整",
          desc: "右键文件夹可直接重命名，也可在「扩大为大收藏夹 / 收缩为中收藏夹」之间随时切换。",
          tip: "所有整理都会实时写入浏览器原生书签，可同步到你的浏览器账号。"
        }
      ]
    },
    right: {
      tag: "第 2 篇 · 整理归纳",
      title: "🎯 书签怎么整理到文件夹？",
      badge: "核心交互",
      steps: [
        {
          icon: "🛡️",
          title: "外层拖拽为什么默认调整顺序？",
          desc: "在外层拖拽图标时，系统优先保证顺滑调换排序；将书签拖向目标文件夹上停留即可高亮并放入其中。"
        },
        {
          icon: "📂",
          title: "点击文件夹打开独立整理视窗",
          desc: "点击任意文件夹即可在轻量浮窗内浏览和拖拽调整内部书签，也支持右键「移到外层」或移动到其他分区。"
        },
        {
          icon: "📥",
          title: "跨分区拖入与直接收藏",
          desc: "可从侧滑书签面板拖入网页，或在浏览器右上角扩展菜单、侧边栏一键把当前标签页保存到目标书签分区。",
          tip: "在文件夹之间拖动排序时支持实时占位预览，所见即所得。"
        }
      ]
    }
  },
  {
    chapterTitle: "进阶篇 · 分区与快捷技巧",
    left: {
      tag: "第 3 篇 · 分区与筛选",
      title: "📑 分区标签与快速定位",
      badge: "空间延展",
      steps: [
        {
          icon: "🗂️",
          title: "顶部标签即书签栏第一层目录",
          desc: "顶部分区标签对应浏览器书签栏下的一级文件夹（可在浏览器书签管理器中新增或调整顺序）。"
        },
        {
          icon: "🚀",
          title: "跨分区快速迁移",
          desc: "按住任意书签或子文件夹，直接拖动到顶部分区标签上松手，即可移动到目标一级书签目录下。"
        },
        {
          icon: "🔍",
          title: "搜索定位与右键直达",
          desc: "在顶部搜索框直接检索书签，点击「定位书签」即可自动切换到对应分区与层级位置。",
          tip: "右键顶部分区标签还可以原地重命名或清理该板块。"
        }
      ]
    },
    right: {
      tag: "第 4 篇 · 效率进阶",
      title: "✨ 预览、任务与轮盘联动",
      badge: "效率倍增",
      steps: [
        {
          icon: "👁️",
          title: "书签右键直接预览网页",
          desc: "右键书签选择「预览」，无需打开新标签页即可轻量查看页面简介与内嵌预览。"
        },
        {
          icon: "📋",
          title: "从书签创建待办任务",
          desc: "右键书签选择「创建任务」，可直接将当前网址与标题发送到 Todoist 工作区。"
        },
        {
          icon: "🎡",
          title: "快捷导航轮盘 Alt + E 直达",
          desc: "在任意时刻按下 Alt + E 唤起环形快捷轮盘；在「快捷书签」编辑模式下点击桌面书签即可加入或移出轮盘。",
          tip: "快捷技巧：轮盘跟随光标位置就地呼出，再次按下 Alt + E 即可随时收起。"
        }
      ]
    }
  }
];

const spreads = computed(() => props.spreads?.length ? props.spreads : defaultSpreads);
const currentSpread = computed(() => spreads.value[currentSpreadIndex.value] || spreads.value[0]);

function prevSpread() {
  if (currentSpreadIndex.value > 0) {
    currentSpreadIndex.value--;
  }
}

function nextSpread() {
  if (currentSpreadIndex.value < spreads.value.length - 1) {
    currentSpreadIndex.value++;
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.open) return;
  if (e.key === "Escape") {
    emit("close");
  } else if (e.key === "ArrowLeft") {
    prevSpread();
  } else if (e.key === "ArrowRight") {
    nextSpread();
  }
}

function onWindowPointerDown(e: PointerEvent) {
  if (!props.open) return;
  const target = e.target as HTMLElement | null;
  // 点击问号按钮本身时不重复处理
  if (target?.closest(props.helpSelector)) return;
  const bookEl = bookCaseRef.value;
  if (bookEl && !bookEl.contains(target as Node)) {
    emit("close");
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
  window.addEventListener("pointerdown", onWindowPointerDown, true);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  window.removeEventListener("pointerdown", onWindowPointerDown, true);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="book-fade">
      <!-- 纯无模态独立悬浮书本窗口：100% 实体纸张，绝不透光，无任何背景遮罩 -->
      <aside
        v-if="open"
        class="launcher-book-window"
        role="region"
        :aria-label="title"
      >
        <div ref="bookCaseRef" class="launcher-book-case">
          <!-- 书本顶部装饰丝带与关闭 -->
          <button
            type="button"
            class="launcher-book-close-ribbon"
            title="合上说明书 (Esc)"
            aria-label="关闭指南"
            @click="emit('close')"
          >
            <span class="ribbon-tail"></span>
            <span class="ribbon-icon"><AppIcon name="close" :size="14" /></span>
          </button>

          <!-- 展开的双页主体（100% 实心纸面） -->
          <div class="launcher-book-spread">
            <!-- 左页 -->
            <div class="launcher-book-page page-left">
              <header class="page-header">
                <div class="page-meta">
                  <span class="page-tag">{{ currentSpread.left.tag }}</span>
                  <span v-if="currentSpread.left.badge" class="page-badge">{{ currentSpread.left.badge }}</span>
                </div>
                <span class="page-number">P. {{ currentSpreadIndex * 2 + 1 }}</span>
              </header>

              <div class="page-body">
                <h3 class="page-title">{{ currentSpread.left.title }}</h3>
                <div class="page-steps">
                  <div v-for="(step, i) in currentSpread.left.steps" :key="i" class="step-card">
                    <div class="step-icon">{{ step.icon }}</div>
                    <div class="step-detail">
                      <div class="step-title">{{ step.title }}</div>
                      <div class="step-desc">{{ step.desc }}</div>
                      <div v-if="step.tip" class="step-tip">
                        <span class="tip-dot"></span>
                        <span>{{ step.tip }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="page-corner page-corner-left"></div>
            </div>

            <!-- 中轴装订线与立体书脊折痕 (Spine & Stitches) -->
            <div class="launcher-book-spine">
              <div class="spine-line">
                <span class="spine-stitch"></span>
                <span class="spine-stitch"></span>
                <span class="spine-stitch"></span>
                <span class="spine-stitch"></span>
              </div>
            </div>

            <!-- 右页 -->
            <div class="launcher-book-page page-right">
              <header class="page-header">
                <div class="page-meta">
                  <span class="page-tag">{{ currentSpread.right.tag }}</span>
                  <span v-if="currentSpread.right.badge" class="page-badge">{{ currentSpread.right.badge }}</span>
                </div>
                <span class="page-number">P. {{ currentSpreadIndex * 2 + 2 }}</span>
              </header>

              <div class="page-body">
                <h3 class="page-title">{{ currentSpread.right.title }}</h3>
                <div class="page-steps">
                  <div v-for="(step, i) in currentSpread.right.steps" :key="i" class="step-card">
                    <div class="step-icon">{{ step.icon }}</div>
                    <div class="step-detail">
                      <div class="step-title">{{ step.title }}</div>
                      <div class="step-desc">{{ step.desc }}</div>
                      <div v-if="step.tip" class="step-tip">
                        <span class="tip-dot"></span>
                        <span>{{ step.tip }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="page-corner page-corner-right"></div>
            </div>
          </div>

          <!-- 一体化书页底栏：黑白分明，对比强烈，清晰易读 -->
          <footer class="launcher-book-footer">
            <button
              type="button"
              class="book-flip-btn"
              :disabled="currentSpreadIndex === 0"
              @click="prevSpread"
            >
              <span class="arrow">◀</span>
              <span>上一章</span>
            </button>

            <div class="book-chapter-switcher">
              <button
                v-for="(s, idx) in spreads"
                :key="idx"
                type="button"
                class="chapter-tab"
                :class="{ active: idx === currentSpreadIndex }"
                @click="currentSpreadIndex = idx"
              >
                <span class="chapter-dot"></span>
                <span class="chapter-name">{{ s.chapterTitle }}</span>
                <span class="chapter-pages">（{{ idx * 2 + 1 }}~{{ idx * 2 + 2 }}页）</span>
              </button>
            </div>

            <button
              type="button"
              class="book-flip-btn"
              :disabled="currentSpreadIndex === spreads.length - 1"
              @click="nextSpread"
            >
              <span>下一章</span>
              <span class="arrow">▶</span>
            </button>
          </footer>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 无模态窗口：取消全屏黑色模糊遮罩，直接悬浮在页面中央，背景完全清晰可见 */
.launcher-book-window {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2147483640;
  max-width: 960px;
  width: calc(100vw - 48px);
  pointer-events: auto;
}

/* 书本硬壳外封与多层立体投影：继承主题表面变量，适配明亮 / 暖纸 / 暗色 */
.launcher-book-case {
  position: relative;
  width: 100%;
  border-radius: 12px;
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
  border: 1px solid var(--border, rgba(148, 163, 184, 0.4));
  box-shadow:
    0 24px 64px -12px rgba(15, 23, 42, 0.36),
    0 4px 18px rgba(0, 0, 0, 0.12),
    0 0 0 1px var(--border, rgba(0, 0, 0, 0.05));
  overflow: visible;
  display: flex;
  flex-direction: column;
}

/* 右上角书签丝带关闭按钮 */
.launcher-book-close-ribbon {
  position: absolute;
  top: -8px;
  right: 28px;
  width: 34px;
  height: 42px;
  background: #e11d48;
  color: #ffffff;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(225, 29, 72, 0.4);
  border-radius: 3px 3px 0 0;
  z-index: 20;
  transition: transform 0.15s ease, background 0.15s ease;
}
.launcher-book-close-ribbon:hover {
  transform: translateY(-2px);
  background: #be123c;
}
.ribbon-icon {
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
}
.ribbon-tail {
  position: absolute;
  bottom: -8px;
  left: 0;
  width: 0;
  height: 0;
  border-left: 17px solid transparent;
  border-right: 17px solid transparent;
  border-top: 8px solid #e11d48;
}
.launcher-book-close-ribbon:hover .ribbon-tail {
  border-top-color: #be123c;
}

/* 双页布局容器 */
.launcher-book-spread {
  display: flex;
  min-height: 490px;
  position: relative;
  background: var(--panel, #ffffff);
}

/* 单个书页 */
.launcher-book-page {
  flex: 1;
  padding: 34px 34px 20px 34px;
  display: flex;
  flex-direction: column;
  position: relative;
  background: var(--panel, #ffffff);
}
.page-left {
  border-top-left-radius: 11px;
  background: linear-gradient(to right, var(--panel, #ffffff) 96%, color-mix(in srgb, var(--border, rgba(0, 0, 0, 0.1)) 45%, var(--panel, #ffffff)) 100%);
}
.page-right {
  border-top-right-radius: 11px;
  background: linear-gradient(to left, var(--panel, #ffffff) 96%, color-mix(in srgb, var(--border, rgba(0, 0, 0, 0.1)) 45%, var(--panel, #ffffff)) 100%);
}

/* 翻页角褶皱装饰 */
.page-corner {
  position: absolute;
  bottom: 0;
  width: 22px;
  height: 22px;
  pointer-events: none;
}
.page-corner-left {
  left: 0;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.06) 45%, transparent 50%);
}
.page-corner-right {
  right: 0;
  background: linear-gradient(225deg, rgba(0, 0, 0, 0.06) 45%, transparent 50%);
}

/* 书脊中轴线装订区 (Spine & Stitches) */
.launcher-book-spine {
  width: 36px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--surface, #f1f5f9);
  border-left: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  border-right: 1px solid var(--border, rgba(148, 163, 184, 0.25));
  box-shadow:
    inset 4px 0 8px -2px rgba(0, 0, 0, 0.08),
    inset -4px 0 8px -2px rgba(0, 0, 0, 0.08);
  z-index: 5;
}
.spine-line {
  position: relative;
  height: 85%;
  width: 2px;
  background: rgba(148, 163, 184, 0.5);
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  align-items: center;
}
.spine-stitch {
  width: 7px;
  height: 3px;
  border-radius: 2px;
  background: #d97706;
  opacity: 0.9;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

/* 书页头部与页码 */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px dashed var(--border, rgba(148, 163, 184, 0.35));
  padding-bottom: 10px;
  margin-bottom: 18px;
}
.page-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-tag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--brand-accent);
}
.page-badge {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(2, 132, 199, 0.12);
  color: var(--brand-accent);
  font-weight: 700;
}
.page-number {
  font-size: 13px;
  font-family: serif, ui-serif, Georgia;
  font-weight: 700;
  color: var(--heading, #0f172a);
}

/* 页面内容与步骤卡片 */
.page-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.page-title {
  margin: 0 0 16px 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--heading, #0f172a);
  letter-spacing: -0.2px;
}
.page-steps {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.step-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 11px 13px;
  border-radius: 8px;
  background: var(--surface, #f8fafc);
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  transition: transform 0.15s ease, background 0.15s ease;
}
.step-card:hover {
  transform: translateX(2px);
  background: var(--surface-hover, #f1f5f9);
}
.step-icon {
  font-size: 20px;
  line-height: 1.2;
  flex-shrink: 0;
}
.step-detail {
  flex: 1;
  min-width: 0;
}
.step-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--heading, #0f172a);
  margin-bottom: 3px;
}
.step-desc {
  font-size: 12px;
  line-height: 1.5;
  color: var(--text, #334155);
}
.step-tip {
  margin-top: 6px;
  padding-top: 5px;
  border-top: 1px dashed var(--border, rgba(148, 163, 184, 0.3));
  font-size: 11px;
  font-weight: 600;
  color: var(--brand-accent);
  display: flex;
  align-items: center;
  gap: 6px;
}
.tip-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--brand-accent);
  flex-shrink: 0;
}

/* 一体化书页底栏 */
.launcher-book-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 24px;
  background: var(--surface, #f8fafc);
  border-top: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  border-bottom-left-radius: 11px;
  border-bottom-right-radius: 11px;
  gap: 12px;
}
.book-flip-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  border-radius: 20px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.4));
  background: var(--panel, #ffffff);
  color: var(--heading, #0f172a);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.book-flip-btn .arrow {
  font-size: 11px;
  color: var(--brand-accent);
}
.book-flip-btn:not(:disabled):hover {
  background: var(--brand-accent);
  color: #ffffff;
  border-color: var(--brand-accent);
  box-shadow: 0 3px 10px rgba(2, 132, 199, 0.3);
}
.book-flip-btn:not(:disabled):hover .arrow {
  color: #ffffff;
}
.book-flip-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  box-shadow: none;
}

/* 章节指示切换器 */
.book-chapter-switcher {
  display: flex;
  align-items: center;
  gap: 8px;
}
.chapter-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 16px;
  border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
  background: var(--panel, #ffffff);
  color: var(--text, #334155);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
.chapter-tab .chapter-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted, #94a3b8);
}
.chapter-tab .chapter-pages {
  font-size: 11px;
  color: var(--muted, #64748b);
  opacity: 0.85;
}
.chapter-tab:hover {
  border-color: var(--brand-accent);
  color: var(--brand-accent);
}
.chapter-tab.active {
  background: var(--brand-accent);
  border-color: var(--brand-accent);
  color: #ffffff;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(2, 132, 199, 0.3);
}
.chapter-tab.active .chapter-dot {
  background: #ffffff;
}
.chapter-tab.active .chapter-pages {
  color: #ffffff;
  opacity: 0.9;
}

/* 转场动画 */
.book-fade-enter-active,
.book-fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
.book-fade-enter-from,
.book-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -48%) scale(0.96);
}
</style>
