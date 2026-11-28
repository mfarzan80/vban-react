import { valuesEqual } from '../../../utils/format';
import type { Row } from '../state/commands';
import type { ChangeSet } from '../state/diff';
import type { ChangesDocument, DataRow } from './types';

export interface RejectedChange {
  kind: 'added' | 'updated' | 'removed' | 'moved';
  id: string;
  field?: string;
  reason: string;
}

function insertAfter<T extends Row>(rows: T[], row: T, after: string | null): T[] | null {
  if (after === null) return [row, ...rows];
  const i = rows.findIndex((r) => r.id === after);
  if (i < 0) return null;
  return [...rows.slice(0, i + 1), row, ...rows.slice(i + 1)];
}

/**
 * Applies a data-changes document to rows. Order: removed → updated → added → moved.
 * Entries that don't fit the data (unknown id, stale `from`, missing anchor) are skipped and reported.
 */
export function applyChangesDocument<T extends Row>(input: T[], doc: ChangesDocument): { rows: T[]; rejected: RejectedChange[] } {
  const rejected: RejectedChange[] = [];
  let rows = [...input];
  const has = (id: string) => rows.some((r) => r.id === id);

  for (const { id } of doc.removed ?? []) {
    if (!has(id)) rejected.push({ kind: 'removed', id, reason: 'ردیفی با این شناسه وجود ندارد' });
    else rows = rows.filter((r) => r.id !== id);
  }

  for (const u of doc.updated ?? []) {
    const i = rows.findIndex((r) => r.id === u.id);
    if (i < 0) {
      rejected.push({ kind: 'updated', id: u.id, reason: 'ردیفی با این شناسه وجود ندارد' });
      continue;
    }
    const next = { ...rows[i] } as Record<string, unknown>;
    for (const [field, change] of Object.entries(u.fields)) {
      if ('from' in change && !valuesEqual(next[field], change.from)) {
        rejected.push({ kind: 'updated', id: u.id, field, reason: `مقدار فعلی (${JSON.stringify(next[field])}) با from (${JSON.stringify(change.from)}) نمی‌خواند` });
        continue;
      }
      next[field] = change.to;
    }
    rows[i] = next as T;
  }

  for (const a of doc.added ?? []) {
    const row = a.row as unknown as T;
    if (has(row.id)) {
      rejected.push({ kind: 'added', id: row.id, reason: 'این شناسه قبلاً وجود دارد' });
      continue;
    }
    if (a.position === 'end') rows = [...rows, row];
    else if (a.position === 'start' || a.after === undefined) rows = a.position === 'start' ? [row, ...rows] : [...rows, row];
    else {
      const next = insertAfter(rows, row, a.after);
      if (!next) rejected.push({ kind: 'added', id: row.id, reason: `ردیف مرجع «${a.after}» وجود ندارد` });
      else rows = next;
    }
  }

  for (const m of doc.moved ?? []) {
    const row = rows.find((r) => r.id === m.id);
    if (!row) {
      rejected.push({ kind: 'moved', id: m.id, reason: 'ردیفی با این شناسه وجود ندارد' });
      continue;
    }
    if (m.after === m.id) {
      rejected.push({ kind: 'moved', id: m.id, reason: 'ردیف نمی‌تواند بعد از خودش قرار بگیرد' });
      continue;
    }
    const next = insertAfter(
      rows.filter((r) => r.id !== m.id),
      row,
      m.after,
    );
    if (!next) rejected.push({ kind: 'moved', id: m.id, reason: `ردیف مرجع «${m.after}» وجود ندارد` });
    else rows = next;
  }

  return { rows, rejected };
}

/**
 * Turns the grid's pending changes into a data-changes document — the same format the JSON file uses
 * and the payload sent on submit. Applying the result to `baseline` reproduces `rows` exactly.
 */
export function toChangesDocument<T extends Row>(baseline: T[], rows: T[], changes: ChangeSet<T>): ChangesDocument {
  const finalIds = rows.map((r) => r.id);
  const doc: ChangesDocument = {};

  if (changes.removed.length) doc.removed = changes.removed.map((r) => ({ id: r.id }));
  if (changes.updated.length)
    doc.updated = changes.updated.map((u) => ({
      id: u.id,
      fields: Object.fromEntries(u.fields.map((f) => [f.field, { from: f.from, to: f.to }])),
    }));

  // Simulate application so every anchor refers to a row that exists at that moment.
  const removed = new Set(changes.removed.map((r) => r.id));
  let sim = baseline.map((r) => r.id).filter((id) => !removed.has(id));
  const addedIds = new Set(changes.added.map((r) => r.id));
  if (addedIds.size) {
    doc.added = [];
    for (let i = 0; i < finalIds.length; i++) {
      const id = finalIds[i];
      if (!addedIds.has(id)) continue;
      let after: string | null = null;
      for (let j = i - 1; j >= 0; j--) {
        if (sim.includes(finalIds[j])) {
          after = finalIds[j];
          break;
        }
      }
      doc.added.push({ row: rows[i] as unknown as DataRow, after });
      const at = after === null ? 0 : sim.indexOf(after) + 1;
      sim = [...sim.slice(0, at), id, ...sim.slice(at)];
    }
  }

  const moved: { id: string; after: string | null }[] = [];
  const moveTo = (id: string, after: string | null) => {
    moved.push({ id, after });
    const rest = sim.filter((x) => x !== id);
    const at = after === null ? 0 : rest.indexOf(after) + 1;
    sim = [...rest.slice(0, at), id, ...rest.slice(at)];
  };
  // First the minimal set the diff identified, then fix anything still out of place.
  const movedSet = new Set(changes.moved);
  finalIds.forEach((id, i) => movedSet.has(id) && moveTo(id, i === 0 ? null : finalIds[i - 1]));
  finalIds.forEach((id, i) => sim[i] !== id && moveTo(id, i === 0 ? null : finalIds[i - 1]));
  if (moved.length) doc.moved = moved;

  return doc;
}

export function changesDocumentCount(doc: ChangesDocument): number {
  return (doc.added?.length ?? 0) + (doc.updated?.length ?? 0) + (doc.removed?.length ?? 0) + (doc.moved?.length ?? 0);
}
