/**
 * Every change a user can make to the grid is a Command with an exact inverse.
 * AG Grid's own undo stack only covers cell edits (and is cleared by row add/remove/move),
 * so the grid runs with `readOnlyEdit` and routes every change through these commands.
 */
export interface Row {
  id: string;
}

export interface CellChange {
  id: string;
  field: string;
  from: unknown;
  to: unknown;
}

export type Command<T extends Row> =
  | { kind: 'update'; changes: CellChange[]; label: string }
  | { kind: 'add'; rows: T[]; index: number; label: string }
  | { kind: 'remove'; entries: { row: T; index: number }[]; label: string }
  | { kind: 'reorder'; from: string[]; to: string[]; label: string }
  | { kind: 'snapshot'; before: T[]; after: T[]; label: string }
  | { kind: 'batch'; commands: Command<T>[]; label: string };

function setFields<T extends Row>(rows: T[], changes: CellChange[], side: 'from' | 'to'): T[] {
  const byId = new Map<string, CellChange[]>();
  for (const c of changes) byId.set(c.id, [...(byId.get(c.id) ?? []), c]);
  // When undoing, apply in reverse so the earliest "from" wins for repeated edits of one cell.
  return rows.map((row) => {
    const list = byId.get(row.id);
    if (!list) return row;
    const next = { ...row } as Record<string, unknown>;
    const ordered = side === 'from' ? [...list].reverse() : list;
    for (const c of ordered) next[c.field] = c[side];
    return next as T;
  });
}

function insertAt<T>(rows: T[], index: number, items: T[]): T[] {
  const i = Math.max(0, Math.min(index, rows.length));
  return [...rows.slice(0, i), ...items, ...rows.slice(i)];
}

function orderBy<T extends Row>(rows: T[], ids: string[]): T[] {
  const map = new Map(rows.map((r) => [r.id, r]));
  const ordered: T[] = [];
  for (const id of ids) {
    const r = map.get(id);
    if (r) {
      ordered.push(r);
      map.delete(id);
    }
  }
  return [...ordered, ...map.values()];
}

export function applyCommand<T extends Row>(rows: T[], cmd: Command<T>): T[] {
  switch (cmd.kind) {
    case 'update':
      return setFields(rows, cmd.changes, 'to');
    case 'add':
      return insertAt(rows, cmd.index, cmd.rows);
    case 'remove': {
      const ids = new Set(cmd.entries.map((e) => e.row.id));
      return rows.filter((r) => !ids.has(r.id));
    }
    case 'reorder':
      return orderBy(rows, cmd.to);
    case 'snapshot':
      return cmd.after;
    case 'batch':
      return cmd.commands.reduce((acc, c) => applyCommand(acc, c), rows);
  }
}

export function revertCommand<T extends Row>(rows: T[], cmd: Command<T>): T[] {
  switch (cmd.kind) {
    case 'update':
      return setFields(rows, cmd.changes, 'from');
    case 'add': {
      const ids = new Set(cmd.rows.map((r) => r.id));
      return rows.filter((r) => !ids.has(r.id));
    }
    case 'remove': {
      // Entries hold indices from before removal; re-inserting in ascending order restores positions exactly.
      const sorted = [...cmd.entries].sort((a, b) => a.index - b.index);
      return sorted.reduce((acc, e) => insertAt(acc, e.index, [e.row]), rows);
    }
    case 'reorder':
      return orderBy(rows, cmd.from);
    case 'snapshot':
      return cmd.before;
    case 'batch':
      return [...cmd.commands].reverse().reduce((acc, c) => revertCommand(acc, c), rows);
  }
}

/** Cells a command touched, used to scroll to and flash them after undo/redo. */
export function touchedCells<T extends Row>(cmd: Command<T>): { ids: string[]; fields: string[] } {
  switch (cmd.kind) {
    case 'update':
      return { ids: [...new Set(cmd.changes.map((c) => c.id))], fields: [...new Set(cmd.changes.map((c) => c.field))] };
    case 'add':
      return { ids: cmd.rows.map((r) => r.id), fields: [] };
    case 'remove':
      return { ids: cmd.entries.map((e) => e.row.id), fields: [] };
    case 'reorder': {
      const moved = cmd.to.filter((id, i) => cmd.from[i] !== id);
      return { ids: moved, fields: [] };
    }
    case 'snapshot':
      return { ids: [], fields: [] };
    case 'batch': {
      const parts = cmd.commands.map(touchedCells);
      return { ids: [...new Set(parts.flatMap((p) => p.ids))], fields: [...new Set(parts.flatMap((p) => p.fields))] };
    }
  }
}

/** Builds a remove command with indices taken from the current row order. */
export function createRemoveCommand<T extends Row>(rows: T[], ids: string[], label: string): Command<T> {
  const set = new Set(ids);
  const entries = rows.flatMap((row, index) => (set.has(row.id) ? [{ row, index }] : []));
  return { kind: 'remove', entries, label };
}
