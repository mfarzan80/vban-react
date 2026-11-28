import type { GridFeatures, GridMode } from './types';

/**
 * What each mode turns on. Changing `mode` in grid.config.json switches all of this at once;
 * `features` in the JSON is optional and only needed to override a specific item.
 *
 * - edit: everything for changing data (inline edit, add, copy, delete, drag to reorder, undo/redo,
 *   paste/fill, notes, submit). No pagination — all rows in one scrolling list, so adding and
 *   reordering rows always happens in place.
 * - view: read-only analysis (pagination, grouping, Pivot, charts, export, find). No checkboxes,
 *   no row actions, nothing that changes data.
 */
const COMMON = {
  statusTabs: { enabled: false, field: 'status', options: 'status' },
  search: { enabled: true, placeholder: 'جستجو…', fields: [] as string[] },
  export: { enabled: true, formats: ['xlsx', 'csv', 'pdf'] },
  print: true,
  find: true,
  advancedFilter: false,
  contextMenu: true,
  columnMenu: true,
  cellSelection: true,
  clipboard: true,
  sideBar: true,
  floatingFilters: false,
  masterDetail: { enabled: false, rowsField: '', height: 220, columns: [] },
  density: true,
  rangeStats: true,
  shortcuts: true,
} satisfies Partial<GridFeatures>;

export const MODE_PRESETS: Record<GridMode, GridFeatures> = {
  edit: {
    ...COMMON,
    rowSelection: { enabled: true, bulkActions: ['duplicate', 'delete', 'setStatus'] },
    rowActions: { enabled: true, items: ['duplicate', 'delete'] },
    addRow: { inline: true, form: true },
    rowDrag: true,
    undoRedo: { enabled: true, limit: 100 },
    submit: { enabled: true, review: true },
    fillHandle: true,
    notes: true,
    grouping: false,
    pivot: false,
    pagination: { enabled: false, pageSizes: [10, 25, 50, 100] },
  },
  view: {
    ...COMMON,
    rowSelection: { enabled: false, bulkActions: [] },
    rowActions: { enabled: false, items: [] },
    addRow: { inline: false, form: false },
    rowDrag: false,
    undoRedo: { enabled: false, limit: 100 },
    submit: { enabled: false, review: true },
    fillHandle: false,
    notes: false,
    grouping: true,
    pivot: true,
    pagination: { enabled: true, pageSizes: [10, 25, 50, 100] },
  },
};

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function merge<T>(base: T, over: unknown): T {
  if (!isObject(over) || !isObject(base)) return (over === undefined ? base : over) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = v === undefined ? out[k] : merge(out[k], v);
  return out as T;
}

/** Mode preset + optional per-item overrides from the JSON. Master/detail turns itself on when it has rows and columns. */
export function resolveFeatures(mode: GridMode, overrides: unknown): GridFeatures {
  const f = merge(MODE_PRESETS[mode], overrides ?? {});
  const md = (overrides as { masterDetail?: { enabled?: boolean } } | undefined)?.masterDetail;
  if (md && md.enabled === undefined) f.masterDetail = { ...f.masterDetail, enabled: !!f.masterDetail.rowsField && f.masterDetail.columns.length > 0 };
  return f;
}
