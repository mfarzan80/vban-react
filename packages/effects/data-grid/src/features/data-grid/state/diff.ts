import { valuesEqual } from '../../../utils/format';
import type { Row } from './commands';

export interface FieldChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface RowUpdate<T> {
  id: string;
  before: T;
  after: T;
  fields: FieldChange[];
}

export interface ChangeSet<T> {
  added: T[];
  removed: T[];
  updated: RowUpdate<T>[];
  /** Minimal set of pre-existing rows whose relative order changed. */
  moved: string[];
  total: number;
}

export const EMPTY_CHANGES: ChangeSet<never> = { added: [], removed: [], updated: [], moved: [], total: 0 };

export function diffFields<T extends Row>(before: T, after: T): FieldChange[] {
  if (before === after) return [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  keys.delete('id');
  const out: FieldChange[] = [];
  for (const k of keys) {
    const a = (before as Record<string, unknown>)[k];
    const b = (after as Record<string, unknown>)[k];
    if (!valuesEqual(a, b)) out.push({ field: k, from: a, to: b });
  }
  return out;
}

/** Indices (into seq) of one longest strictly increasing subsequence. O(n log n). */
function longestIncreasingSubsequence(seq: number[]): Set<number> {
  const tails: number[] = [];
  const prev = new Array<number>(seq.length).fill(-1);
  for (let i = 0; i < seq.length; i++) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (seq[tails[mid]] < seq[i]) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) prev[i] = tails[lo - 1];
    tails[lo] = i;
  }
  const keep = new Set<number>();
  let k = tails.length ? tails[tails.length - 1] : -1;
  while (k !== -1) {
    keep.add(k);
    k = prev[k];
  }
  return keep;
}

export function computeChanges<T extends Row>(baseline: T[], rows: T[]): ChangeSet<T> {
  const baseIndex = new Map(baseline.map((r, i) => [r.id, i]));
  const current = new Set(rows.map((r) => r.id));

  const added = rows.filter((r) => !baseIndex.has(r.id));
  const removed = baseline.filter((r) => !current.has(r.id));
  const updated: RowUpdate<T>[] = [];
  for (const row of rows) {
    const i = baseIndex.get(row.id);
    if (i === undefined) continue;
    const fields = diffFields(baseline[i], row);
    if (fields.length) updated.push({ id: row.id, before: baseline[i], after: row, fields });
  }

  const surviving = rows.filter((r) => baseIndex.has(r.id));
  const seq = surviving.map((r) => baseIndex.get(r.id)!);
  const keep = longestIncreasingSubsequence(seq);
  const moved = surviving.filter((_, i) => !keep.has(i)).map((r) => r.id);

  return { added, removed, updated, moved, total: added.length + removed.length + updated.length + moved.length };
}
