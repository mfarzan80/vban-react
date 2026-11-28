import { describe, expect, it } from 'vitest';
import { buildGrid } from '../features/data-grid/config/build';
import { resolveFeatures } from '../features/data-grid/config/presets';
import { applyChangesDocument, toChangesDocument } from '../features/data-grid/config/changesDocument';
import type { ChangesDocument, DataRow, GridConfig, GridDocuments } from '../features/data-grid/config/types';
import { applyCommand, createRemoveCommand } from '../features/data-grid/state/commands';
import { computeChanges } from '../features/data-grid/state/diff';
import changes from './examples/data-changes.json';
import config from './examples/grid.config.json';
import data from './examples/grid.data.json';
import settings from './examples/user-settings.json';
import { loadGridDocuments, validateDocuments } from './load';

const loaded = loadGridDocuments({ changes, config, data, settings });
if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors, null, 2));
const docs = loaded.docs;
const rows = docs.data.rows;
const clone = <T,>(v: T): T => structuredClone(v);

describe('example JSON files', () => {
  it('all four validate against their schemas and each other', () => {
    expect(validateDocuments(docs)).toEqual([]);
    expect(loaded.warnings).toEqual([]);
  });

  it('the example data-changes.json applies cleanly', () => {
    const res = applyChangesDocument(rows, docs.changes);
    expect(res.rejected).toEqual([]);
    expect(res.rows[0].id).toBe('p-0007');
    expect(res.rows.find((r) => r.id === 'p-0005')).toBeUndefined();
    expect(res.rows.find((r) => r.id === 'p-0001')?.price).toBe(2100000);
    expect(res.rows.findIndex((r) => r.id === 'new-0001')).toBe(res.rows.findIndex((r) => r.id === 'p-0002') + 1);
  });

  it('reports schema errors with a path instead of throwing', () => {
    const broken = clone(docs) as GridDocuments;
    (broken.config.columns[0] as { type: string }).type = 'money';
    (broken.config as GridConfig & { colums?: unknown }).colums = [];
    const issues = validateDocuments(broken);
    expect(issues.some((i) => i.path === 'columns.0.type')).toBe(true);
    expect(issues.some((i) => i.message.includes('colums'))).toBe(true);
  });

  it('reports broken references between files', () => {
    const broken = clone(docs) as GridDocuments;
    broken.config.columns.find((c) => c.field === 'category')!.options = 'nope';
    expect(validateDocuments(broken).some((i) => i.path.endsWith('.options') && i.message.includes('nope'))).toBe(true);
  });
});

describe('data-changes format', () => {
  it('toChangesDocument → applyChangesDocument reproduces the edited rows exactly', () => {
    let next: DataRow[] = clone(rows);
    next = applyCommand(next, createRemoveCommand(next, ['p-0004', 'p-0010'], ''));
    next = next.map((r) => (r.id === 'p-0002' ? { ...r, sku: 'BEA-9999', stock: 3 } : r));
    const added = [
      { ...clone(rows[0]), id: 'new-a', name: 'A' },
      { ...clone(rows[1]), id: 'new-b', name: 'B' },
    ];
    next = [added[0], ...next.slice(0, 5), added[1], ...next.slice(5)];
    // move a block around
    const [moved] = next.splice(20, 1);
    next.splice(2, 0, moved);
    const [moved2] = next.splice(3, 1);
    next.push(moved2);

    const doc = toChangesDocument(rows, next, computeChanges(rows, next));
    const res = applyChangesDocument(rows, JSON.parse(JSON.stringify(doc)) as ChangesDocument);
    expect(res.rejected).toEqual([]);
    expect(res.rows.map((r) => r.id)).toEqual(next.map((r) => r.id));
    expect(res.rows).toEqual(next);
  });

  it('skips and reports entries that do not fit the data', () => {
    const res = applyChangesDocument(rows, {
      removed: [{ id: 'missing' }],
      updated: [{ id: 'p-0001', fields: { price: { from: 1, to: 2 } } }],
      added: [{ row: { id: 'p-0003' }, after: null }],
      moved: [{ id: 'p-0002', after: 'missing' }],
    });
    expect(res.rejected.map((r) => r.kind)).toEqual(['removed', 'updated', 'added', 'moved']);
    expect(res.rows).toEqual(rows);
  });
});

describe('buildGrid', () => {
  it('builds a column per config entry with the right editor for each type', () => {
    const built = buildGrid(docs.config);
    expect(built.columnDefs.map((c) => c.field)).toEqual(docs.config.columns.map((c) => c.field));
    const byField = Object.fromEntries(built.columnDefs.map((c) => [c.field, c]));
    expect(byField.category.cellEditorPopup).toBe(true);
    expect(byField.description.hide).toBe(true);
    expect(byField.featured.editable).toBe(false); // boolean edits through its switch renderer
    expect(Object.keys(built.schema)).toEqual(expect.arrayContaining(['name', 'sku', 'price', 'salePrice', 'stock', 'category']));
  });

  it('view mode makes every column read-only', () => {
    const built = buildGrid({ ...docs.config, mode: 'view' });
    expect(built.columnDefs.every((c) => !c.editable)).toBe(true);
  });

  it('validation rules from JSON run with their messages', async () => {
    const { validateRow } = await import('../features/data-grid/state/validation');
    const built = buildGrid(docs.config);
    const errs = validateRow({ ...rows[0], sku: 'bad', salePrice: 9_999_999 }, built.schema);
    expect(errs.sku).toContain('APP-1234');
    expect(errs.salePrice).toBe('قیمت ویژه باید کمتر از قیمت اصلی باشد');
  });

  it('new rows use newRow.defaults and $today', () => {
    const row = buildGrid(docs.config).createRow();
    expect(row.status).toBe('draft');
    expect(row.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(row.id).toMatch(/^new-/);
  });
});

describe('mode presets', () => {
  it('edit mode: all editing tools, no pagination', () => {
    const f = resolveFeatures('edit', undefined);
    expect(f.pagination.enabled).toBe(false);
    expect(f.rowSelection.enabled).toBe(true);
    expect(f.rowActions.items).toEqual(['duplicate', 'delete']);
    expect(f.rowDrag && f.undoRedo.enabled && f.submit.enabled && f.addRow.inline).toBe(true);
  });

  it('view mode: read-only with pagination, grouping and pivot', () => {
    const f = resolveFeatures('view', undefined);
    expect(f.pagination.enabled).toBe(true);
    expect(f.rowSelection.enabled || f.rowActions.enabled || f.rowDrag || f.addRow.inline || f.submit.enabled).toBe(false);
    expect(f.grouping && f.pivot).toBe(true);
  });

  it('JSON features only override what they name; master/detail turns on when configured', () => {
    const f = resolveFeatures('edit', { search: { fields: ['name'] }, masterDetail: { rowsField: 'variants', columns: [{ field: 'sku', header: 'x' }] } });
    expect(f.search.fields).toEqual(['name']);
    expect(f.search.enabled).toBe(true);
    expect(f.masterDetail.enabled).toBe(true);
    expect(resolveFeatures('view', { pagination: { enabled: false } }).pagination.pageSizes).toEqual([10, 25, 50, 100]);
  });

  it('the example config switches completely with one field', () => {
    expect(validateDocuments({ ...docs, config: { ...docs.config, mode: 'view' } })).toEqual([]);
  });
});
