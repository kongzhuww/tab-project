import type { IWorkbookData } from '@univerjs/core';
import type { OfficeDocument } from './schema';
import { OfficeConflictError, type OfficeRepository } from './repository';
import { canonicalJson } from '../services/sync-schema';

export interface OfficeEditor {
  load(data: IWorkbookData, changed: () => void): Promise<void>;
  snapshot(): IWorkbookData;
  commitEditing(): Promise<void>;
  isEditing(): boolean;
  dispose(): void;
}
export interface OfficeSessionState {
  documents: OfficeDocument[];
  current: OfficeDocument | null;
  name: string;
  dirty: boolean;
  saving: boolean;
  loading: boolean;
  conflict: boolean;
  error: string;
}
export interface OfficeSessionHooks {
  onSaved?(document: OfficeDocument): Promise<void> | void;
  onBeforeRemove?(document: OfficeDocument): Promise<void> | void;
}
/** UI-independent draft/commit coordinator. An old save can never clear a newer edit. */
export class OfficeSession {
  readonly state: OfficeSessionState = { documents: [], current: null, name: '', dirty: false, saving: false, loading: false, conflict: false, error: '' };
  private generation = 0;
  private editVersion = 0;
  private refreshVersion = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private pending?: Promise<void>;
  private deferredRefresh = false;
  private disposed = false;
  private suspended = false;
  setSuspended(suspended: boolean) { this.suspended = suspended; if (suspended) clearTimeout(this.timer); }
  constructor(
    private repository: OfficeRepository,
    private editor: OfficeEditor,
    private changed: () => void = () => {},
    private hooks: OfficeSessionHooks = {}
  ) {}
  private notify() { if (!this.disposed) this.changed(); }
  async init(preferredId?: string) {
    this.state.documents = await this.repository.load();
    if (this.disposed) return;
    const first = this.state.documents.find(doc => doc.id === preferredId) || this.state.documents[0];
    if (first) await this.loadRecord(first);
    this.notify();
  }
  private async loadRecord(document: OfficeDocument) {
    if (this.disposed) return;
    const generation = ++this.generation;
    ++this.refreshVersion;
    this.state.loading = true;
    this.notify();
    try {
      await this.editor.load(document.data, () => { if (generation === this.generation) this.markChanged(); });
      if (this.disposed || generation !== this.generation) return;
      this.state.current = document;
      this.state.name = document.name;
      this.state.dirty = false;
      this.state.conflict = false;
      this.state.error = '';
      this.editVersion++;
    } finally {
      if (generation === this.generation) this.state.loading = false;
      if (this.deferredRefresh && !this.state.saving) { this.deferredRefresh = false; void this.refreshExternal().catch(error => this.report(error)); }
      this.notify();
    }
  }
  markChanged() {
    if (this.disposed || this.state.loading || !this.state.current) return;
    this.state.dirty = true;
    this.editVersion++;
    this.scheduleSave();
    this.notify();
  }
  rename(name: string) { this.state.name = name; this.markChanged(); }
  private scheduleSave() {
    clearTimeout(this.timer);
    if (this.disposed || this.suspended || this.state.conflict) return;
    this.timer = setTimeout(() => {
      if (this.editor.isEditing()) { this.scheduleSave(); return; }
      void this.saveCurrent().catch(() => {}); // Failure is visible and dirty remains true; never report false success.
    }, 800);
  }
  private saveCurrent(): Promise<void> {
    if (this.pending) return this.pending;
    if (!this.state.current || !this.state.dirty || this.disposed) return Promise.resolve();
    const current = this.state.current, generation = this.generation, version = this.editVersion;
    this.state.saving = true;
    this.state.error = '';
    this.notify();
    this.pending = Promise.resolve().then(async () => {
      try {
        const document = { ...current, name: this.state.name, data: this.editor.snapshot() };
        const saved = await this.repository.save(document, current.editToken, current);
        if (this.disposed || generation !== this.generation) return;
        this.state.current = saved;
        this.state.documents = [...this.state.documents.filter(doc => doc.id !== saved.id), saved];
        this.state.dirty = version !== this.editVersion;
        if (!this.state.dirty) this.state.name = saved.name;
        this.state.conflict = false;
        void Promise.resolve(this.hooks.onSaved?.(saved)).catch(() => {});
      } catch (error) {
        if (!this.disposed && generation === this.generation) {
          this.state.dirty = true;
          this.state.conflict = error instanceof OfficeConflictError || (error as { code?: string })?.code === 'office-conflict';
          this.state.error = error instanceof Error ? error.message : '表格保存失败，草稿仍在编辑器中，请导出 JSON';
        }
        throw error;
      } finally {
        this.pending = undefined;
        this.state.saving = false;
        if (this.deferredRefresh) { this.deferredRefresh = false; void this.refreshExternal().catch(error => this.report(error)); }
        if (this.state.dirty && !this.state.error) this.scheduleSave();
        this.notify();
      }
    });
    return this.pending;
  }
  async flush() {
    clearTimeout(this.timer);
    if (this.state.current) await this.editor.commitEditing();
    for (let attempts = 0; attempts < 3; attempts++) {
      await this.saveCurrent();
      if (!this.state.dirty) return;
    }
    throw new Error('保存期间仍有新输入，请先停止编辑再切换；没有丢弃草稿');
  }
  async select(id: string) {
    await this.flush();
    const documents = await this.repository.load();
    const selected = documents.find(doc => doc.id === id);
    if (!selected) throw new Error('表格已被删除，请重新选择');
    this.state.documents = documents;
    await this.loadRecord(selected);
  }
  async create(name = '未命名表格', data?: IWorkbookData, explicitId?: string) {
    await this.flush();
    const created = await this.repository.create(name, data, explicitId);
    this.state.documents = await this.repository.load();
    await this.loadRecord(created);
    void Promise.resolve(this.hooks.onSaved?.(created)).catch(() => {});
  }
  async restoreSnapshot(name: string, data: IWorkbookData, options: { id?: string; replaceExisting?: boolean } = {}) {
    await this.flush();
    if (options.replaceExisting && options.id) {
      const docs = await this.repository.load();
      const target = docs.find(doc => doc.id === options.id);
      if (target) {
        const saved = await this.repository.save({ ...target, name, data: { ...data, id: target.id, name } }, target.editToken, target);
        this.state.documents = await this.repository.load();
        await this.loadRecord(saved);
        void Promise.resolve(this.hooks.onSaved?.(saved)).catch(() => {});
        return;
      }
    }
    const created = await this.repository.create(name, data, options.id);
    this.state.documents = await this.repository.load();
    await this.loadRecord(created);
    void Promise.resolve(this.hooks.onSaved?.(created)).catch(() => {});
  }
  async replaceCurrentData(name: string, data: IWorkbookData) {
    await this.flush();
    const current = this.state.current;
    if (!current) {
      await this.create(name, data);
      return;
    }
    const saved = await this.repository.save({ ...current, name, data: { ...data, id: current.id, name } }, current.editToken, current);
    this.state.documents = await this.repository.load();
    await this.loadRecord(saved);
    void Promise.resolve(this.hooks.onSaved?.(saved)).catch(() => {});
  }
  /** Recover a conflicting draft without changing or deleting the winning remote document. */
  async saveCopy() {
    if (!this.state.current) return;
    await this.editor.commitEditing();
    const snapshot = this.editor.snapshot();
    const created = await this.repository.create(`${this.state.name.slice(0, 110)} 副本`, snapshot);
    this.state.documents = await this.repository.load();
    await this.loadRecord(created);
  }
  async reloadLatest() {
    const documents = await this.repository.load();
    this.state.documents = documents;
    const selected = documents.find(doc => doc.id === this.state.current?.id) || documents[0];
    if (selected) await this.loadRecord(selected);
    else {
      ++this.generation;
      this.editor.dispose();
      Object.assign(this.state, { current: null, name: '', dirty: false, conflict: false, error: '' });
      this.notify();
    }
  }
  async removeCurrent() {
    await this.flush();
    const current = this.state.current;
    if (!current) return;
    await this.hooks.onBeforeRemove?.(current);
    await this.repository.remove(current.id, current.editToken, current);
    await this.reloadLatest();
  }
  async refreshExternal() {
    if (this.disposed) return;
    if (this.state.saving || this.state.loading) { this.deferredRefresh = true; return; }
    const version = ++this.refreshVersion;
    const documents = await this.repository.load();
    if (this.disposed || version !== this.refreshVersion) return;
    if (this.state.saving || this.state.loading) { this.deferredRefresh = true; return; }
    this.state.documents = documents;
    const current = this.state.current;
    const updated = documents.find(doc => doc.id === current?.id);
    if (current && canonicalJson(updated) !== canonicalJson(current)) {
      if (this.state.dirty || this.editor.isEditing()) {
        this.state.conflict = true;
        this.state.dirty = true;
        this.state.error = '表格已在其他页面或同步中变化；本机草稿未被替换，请另存副本或导出 JSON 后再载入最新版本';
        clearTimeout(this.timer);
      } else if (!this.suspended) await this.reloadLatest();
      else { this.state.current = updated || null; this.state.name = updated?.name || ''; }
    }
    this.notify();
  }
  report(error: unknown) { this.state.error = error instanceof Error ? error.message : '表格操作失败'; this.notify(); }
  clearError() {
    if (this.state.conflict) return;
    this.state.error = '';
    this.notify();
  }
  dispose() { this.disposed = true; ++this.generation; clearTimeout(this.timer); this.editor.dispose(); }
}
