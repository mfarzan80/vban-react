import { resolveFeatures } from '../features/data-grid/config/presets';
import type { GridDocuments } from '../features/data-grid/config/types';
import changesSchema from './schemas/data-changes.schema.json';
import configSchema from './schemas/grid-config.schema.json';
import dataSchema from './schemas/grid-data.schema.json';
import settingsSchema from './schemas/user-settings.schema.json';
import { validateJsonDocument, type DocumentIssue } from './validate';

export type { DocumentIssue } from './validate';

/**
 * The only entry point for the four grid documents (config, data, user settings, changes).
 * They are validated against their JSON Schemas and against each other.
 */

export type LoadResult = { ok: true; docs: GridDocuments; warnings: DocumentIssue[] } | { ok: false; errors: DocumentIssue[] };

export const FILES = {
  config: 'grid.config.json',
  data: 'grid.data.json',
  settings: 'user-settings.json',
  changes: 'data-changes.json',
} as const;

/** Cross-document checks the schemas can't express: references between config, data, settings and changes. */
function crossCheck(docs: GridDocuments): { errors: DocumentIssue[]; warnings: DocumentIssue[] } {
  const errors: DocumentIssue[] = [];
  const warnings: DocumentIssue[] = [];
  const { config: c } = docs;
  const fields = new Set(c.columns.map((col) => col.field));

  c.columns.forEach((col, i) => {
    if (fields.size !== c.columns.length && c.columns.findIndex((x) => x.field === col.field) !== i)
      errors.push({ file: FILES.config, path: `columns.${i}.field`, message: `ستون «${col.field}» تکراری است` });
    if ((col.type === 'select' || col.type === 'tags') && !col.options)
      errors.push({ file: FILES.config, path: `columns.${i}.options`, message: `ستون نوع ${col.type} به نام یک فهرست در options نیاز دارد` });
    if (col.options && !c.options[col.options])
      errors.push({ file: FILES.config, path: `columns.${i}.options`, message: `فهرست «${col.options}» در options تعریف نشده است` });
    if (col.validation?.lessThanField && !fields.has(col.validation.lessThanField))
      errors.push({ file: FILES.config, path: `columns.${i}.validation.lessThanField`, message: `ستون «${col.validation.lessThanField}» وجود ندارد` });
    if (col.validation?.pattern) {
      try {
        new RegExp(col.validation.pattern);
      } catch {
        errors.push({ file: FILES.config, path: `columns.${i}.validation.pattern`, message: 'عبارت منظم نامعتبر است' });
      }
    }
  });
  const f = c.features;
  if (f.statusTabs.enabled && !c.options[f.statusTabs.options])
    errors.push({ file: FILES.config, path: 'features.statusTabs.options', message: `فهرست «${f.statusTabs.options}» در options تعریف نشده است` });

  const ids = new Set<string>();
  docs.data.rows.forEach((r, i) => {
    if (ids.has(r.id)) errors.push({ file: FILES.data, path: `rows.${i}.id`, message: `شناسه‌ی «${r.id}» تکراری است` });
    ids.add(r.id);
  });

  const s = docs.settings;
  s.columns?.forEach((col, i) => {
    if (!fields.has(col.field)) warnings.push({ file: FILES.settings, path: `columns.${i}.field`, message: `ستون «${col.field}» در کانفیگ نیست و نادیده گرفته شد` });
  });
  s.sort?.forEach((so, i) => {
    if (!fields.has(so.field)) warnings.push({ file: FILES.settings, path: `sort.${i}.field`, message: `ستون «${so.field}» در کانفیگ نیست و نادیده گرفته شد` });
  });
  return { errors, warnings };
}

type GridDocumentInput = Record<keyof GridDocuments, unknown>;

export function loadGridDocuments(input: GridDocumentInput): LoadResult {
  const errors = [
    ...validateJsonDocument(FILES.config, configSchema, input.config),
    ...validateJsonDocument(FILES.data, dataSchema, input.data),
    ...validateJsonDocument(FILES.settings, settingsSchema, input.settings),
    ...validateJsonDocument(FILES.changes, changesSchema, input.changes),
  ];
  if (errors.length) return { ok: false, errors };
  const docs = structuredClone(input) as unknown as GridDocuments;
  docs.config.features = resolveFeatures(docs.config.mode, docs.config.features);
  const cross = crossCheck(docs);
  if (cross.errors.length) return { ok: false, errors: cross.errors };
  return { ok: true, docs, warnings: cross.warnings };
}

/** Exposed for tests: validate arbitrary documents with the same rules. */
export function validateDocuments(input: GridDocuments): DocumentIssue[] {
  const result = loadGridDocuments(input);
  return result.ok ? [] : result.errors;
}
