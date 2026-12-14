export type JournalOperation = 'create' | 'update' | 'delete' | 'rebuild' | 'sync' | 'purge';

export interface EventJournalEntry {
  readonly sequence: number;
  readonly timestamp: number;
  readonly module: string;
  readonly operation: JournalOperation;
  readonly resourceId?: string;
  readonly revision?: number;
}

const MAX_JOURNAL_ENTRIES = 500;

class MetadataEventJournal {
  private entries: EventJournalEntry[] = [];
  private sequence = 0;
  private subscribers = new Set<(entry: EventJournalEntry) => void>();

  public record(input: Omit<EventJournalEntry, 'sequence' | 'timestamp'>): EventJournalEntry {
    const entry: EventJournalEntry = Object.freeze({
      sequence: ++this.sequence,
      timestamp: Date.now(),
      module: String(input.module || 'unknown').slice(0, 64),
      operation: input.operation,
      ...(input.resourceId ? { resourceId: String(input.resourceId).slice(0, 160) } : {}),
      ...(typeof input.revision === 'number' ? { revision: input.revision } : {}),
    });

    this.entries.push(entry);
    if (this.entries.length > MAX_JOURNAL_ENTRIES) {
      this.entries.shift();
    }

    for (const cb of [...this.subscribers]) {
      try {
        cb(entry);
      } catch {}
    }

    return entry;
  }

  public list(limit = 100): readonly EventJournalEntry[] {
    const n = Math.max(1, Math.min(MAX_JOURNAL_ENTRIES, Math.round(limit)));
    return Object.freeze(this.entries.slice(-n));
  }

  public latestSequence(): number {
    return this.sequence;
  }

  public subscribe(handler: (entry: EventJournalEntry) => void): () => void {
    this.subscribers.add(handler);
    return () => {
      this.subscribers.delete(handler);
    };
  }

  public clearForTests(): void {
    this.entries = [];
    this.sequence = 0;
    this.subscribers.clear();
  }
}

export const eventJournal = new MetadataEventJournal();
