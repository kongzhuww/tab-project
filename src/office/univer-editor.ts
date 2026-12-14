import type { createUniver } from './univer-runtime';
import type { IWorkbookData, IDisposable } from '@univerjs/core';
import type { OfficeEditor } from './session';
import '@univerjs/preset-sheets-core/lib/index.css';

type Runtime = ReturnType<typeof createUniver>;
type Workbook = ReturnType<Runtime['univerAPI']['createWorkbook']>;
/** No Worker, Server SDK, collaboration, remote scripts or telemetry plugin. */
export class UniverOfficeEditor implements OfficeEditor {
  private runtime?: Runtime;
  private workbook?: Workbook;
  private listeners: IDisposable[] = [];
  private calculating = false;
  private generation = 0;
  constructor(private container: HTMLElement, private dark = false) {}
  async load(data: IWorkbookData, changed: () => void): Promise<void> {
    this.dispose();
    const generation = ++this.generation;
    const { createUniver, LocaleType, mergeLocales, CommandType, LifecycleStages, UniverSheetsCorePreset, ZhCN } = await import('./univer-runtime');
    if (generation !== this.generation) throw new Error('编辑器加载已取消');
    let initializing = true;
    const runtime = createUniver({
      locale: LocaleType.ZH_CN,
      locales: { [LocaleType.ZH_CN]: mergeLocales(ZhCN) },
      darkMode: this.dark,
      presets: [UniverSheetsCorePreset({ container: this.container, header: true, toolbar: true, formulaBar: true, ribbonType: 'simple', disableAutoFocus: true })]
    });
    this.runtime = runtime;
    const api = runtime.univerAPI;
    this.listeners.push(api.addEvent(api.Event.CommandExecuted, event => {
      if (!initializing && generation === this.generation && event.type === CommandType.MUTATION) changed();
    }));
    const formula = api.getFormula();
    this.listeners.push(formula.calculationStart(() => { this.calculating = true; }));
    this.listeners.push(formula.calculationEnd(() => { this.calculating = false; }));
    this.workbook = api.createWorkbook(JSON.parse(JSON.stringify(data)));
    if (api.getCurrentLifecycleStage() < LifecycleStages.Steady) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => { listener.dispose(); reject(new Error('表格编辑器初始化超时，请重新打开；已保存的草稿未删除')); }, 12000);
        const listener = api.addEvent(api.Event.LifeCycleChanged, ({ stage }) => {
          if (stage >= LifecycleStages.Steady) { clearTimeout(timer); listener.dispose(); resolve(); }
        });
        this.listeners.push({ dispose: () => { clearTimeout(timer); listener.dispose(); reject(new Error('编辑器加载已取消')); } });
      });
    }
    if (generation !== this.generation) throw new Error('编辑器加载已取消');
    initializing = false;
  }
  isEditing(): boolean { return Boolean(this.workbook?.isCellEditing()); }
  async commitEditing() {
    if (this.workbook && this.isEditing() && !await this.workbook.endEditingAsync(true)) throw new Error('单元格输入尚未确认，请先完成编辑再保存');
  }
  async waitForCalculation() {
    await this.commitEditing();
    // Formula commands may begin their calculation on the next task after committing input.
    await new Promise(resolve => setTimeout(resolve, 0));
    const deadline = Date.now() + 6000;
    while (this.calculating) {
      if (Date.now() > deadline) throw new Error('公式仍在计算，暂未导出可能过期的结果；请稍后再试');
      await new Promise(resolve => setTimeout(resolve, 30));
    }
  }
  activeSheetId(): string | undefined { return this.workbook?.getActiveSheet().getSheetId(); }
  snapshot(): IWorkbookData {
    if (!this.workbook) throw new Error('表格编辑器尚未就绪');
    return this.workbook.save();
  }
  setDarkMode(dark: boolean) { this.dark = dark; this.runtime?.univerAPI.toggleDarkMode(dark); }
  dispose() {
    ++this.generation;
    for (const listener of this.listeners.splice(0)) listener.dispose();
    this.workbook = undefined;
    this.runtime?.univer.dispose();
    this.runtime = undefined;
    this.calculating = false;
  }
}
