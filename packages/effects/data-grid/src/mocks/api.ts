import type { ChangesDocument, DataRow } from '../features/data-grid/config/types';
import type { FieldErrors } from '../features/data-grid/state/gridStore';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);

export type SaveResult = { ok: true; rows: DataRow[] } | { ok: false; message: string; errors: FieldErrors };

/**
 * A fake backend that lives only in memory: it starts from grid.data.json and forgets everything on reload,
 * so the JSON files stay the single source of truth. Saving checks `validation.unique` columns like a server would.
 */
export function createMemoryBackend(initialRows: DataRow[], uniqueFields: { field: string; message: string }[]) {
  let db = clone(initialRows);
  return {
    async fetchRows(): Promise<DataRow[]> {
      await wait(450);
      return clone(db);
    },
    async saveRows(doc: ChangesDocument, nextRows: DataRow[]): Promise<SaveResult> {
      await wait(800);
      // The payload is the data-changes.json format; it is logged so it can be compared with the docs.
      console.info('[mock api] save payload (data-changes.json format):', doc);
      const touched = new Set([...(doc.added ?? []).map((a) => a.row.id), ...(doc.updated ?? []).map((u) => u.id)]);
      const errors: FieldErrors = {};
      for (const { field, message } of uniqueFields) {
        const byValue = new Map<string, string[]>();
        for (const row of nextRows) {
          const key = String(row[field] ?? '').trim().toUpperCase();
          if (key) byValue.set(key, [...(byValue.get(key) ?? []), row.id]);
        }
        for (const ids of byValue.values()) {
          if (ids.length < 2) continue;
          for (const id of ids) if (touched.has(id)) errors[id] = { ...errors[id], [field]: message };
        }
      }
      if (Object.keys(errors).length) return { ok: false, message: 'سرور برخی تغییرات را نپذیرفت', errors };
      db = clone(nextRows);
      return { ok: true, rows: clone(db) };
    },
  };
}
