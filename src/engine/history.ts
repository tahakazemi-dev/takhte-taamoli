import type { BoardPage } from '@/types/board';

export interface WorkspaceSnapshot {
  readonly activePageIndex: number;
  readonly pages: BoardPage[];
}

interface SerializedEntry {
  readonly json: string;
}

const MAX_HISTORY_ENTRIES = 60;

/**
 * Stack-based Undo / Redo manager storing immutable serialized workspace snapshots
 * for predictable Ctrl+Z / Ctrl+Y behavior across strokes, objects, backgrounds, and pages.
 */
export class HistoryManager {
  private entries: SerializedEntry[] = [];
  private cursor = -1;

  reset(snapshot: WorkspaceSnapshot): void {
    this.entries = [{ json: JSON.stringify(snapshot) }];
    this.cursor = 0;
  }

  push(snapshot: WorkspaceSnapshot): void {
    const json = JSON.stringify(snapshot);
    const current = this.entries[this.cursor];
    if (current && current.json === json) {
      return;
    }

    // Discard any redo tail after a new edit
    if (this.cursor < this.entries.length - 1) {
      this.entries = this.entries.slice(0, this.cursor + 1);
    }

    this.entries.push({ json });
    if (this.entries.length > MAX_HISTORY_ENTRIES) {
      this.entries.shift();
    }
    this.cursor = this.entries.length - 1;
  }

  canUndo(): boolean {
    return this.cursor > 0;
  }

  canRedo(): boolean {
    return this.cursor >= 0 && this.cursor < this.entries.length - 1;
  }

  undo(): WorkspaceSnapshot | null {
    if (!this.canUndo()) return null;
    this.cursor -= 1;
    return JSON.parse(this.entries[this.cursor].json) as WorkspaceSnapshot;
  }

  redo(): WorkspaceSnapshot | null {
    if (!this.canRedo()) return null;
    this.cursor += 1;
    return JSON.parse(this.entries[this.cursor].json) as WorkspaceSnapshot;
  }
}
