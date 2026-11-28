import type { DocumentIssue } from '@vben/data-grid';
import type { JsonPageWidget } from '@vben/types';

import { useEffect, useState } from 'react';

import { mergeWithArrayOverride } from '@vben-core/shared';

/** Widget presets: config/widgets/<type>/<preset>/<file>.json (small, bundled eagerly). */
const presetFiles = import.meta.glob<unknown>('../../config/widgets/*/*/*.json', { eager: true, import: 'default' });
/** Datasets: config/data/<name>.json (one lazy chunk each). */
const datasetLoaders = import.meta.glob<unknown>('../../config/data/*.json', { import: 'default' });

const presetPath = (type: string, preset: string, file: string) => `config/widgets/${type}/${preset}/${file}`;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads one preset file and deep-merges `widget.props[propKey]` over it (arrays replace).
 * Returns the merged document, or an issue when the preset file does not exist.
 */
function resolvePresetFile(widget: JsonPageWidget, file: string, propKey: string) {
  const preset = widget.preset ?? 'default';
  const path = presetPath(widget.type, preset, file);
  const base = presetFiles[`../../${path}`];
  const override = widget.props?.[propKey];
  if (base === undefined) {
    return { issue: { file: path, message: `فایل پیش‌تنظیم «${preset}» برای ویجت ${widget.type} پیدا نشد`, path: '(ریشه)' } satisfies DocumentIssue };
  }
  if (override !== undefined && !isObject(override)) {
    return { issue: { file: 'menu.json', message: 'باید شیء باشد', path: `${widget.id}.props.${propKey}` } satisfies DocumentIssue };
  }
  return { file: path, value: override ? mergeWithArrayOverride(override, base) : structuredClone(base) };
}

const datasetCache = new Map<string, Promise<unknown>>();

function loadDataset(name: string): Promise<unknown> {
  let promise = datasetCache.get(name);
  if (!promise) {
    const loader = datasetLoaders[`../../config/data/${name}.json`];
    promise = loader ? loader() : Promise.reject(new Error(`config/data/${name}.json پیدا نشد`));
    datasetCache.set(name, promise);
  }
  return promise;
}

type DatasetState =
  | { error: string; status: 'error' }
  | { rows: Record<string, unknown>[]; status: 'ok' }
  | { status: 'loading' };

/** Rows of a dataset file ({ "rows": [...] }), shared by every widget that names it. */
function useDataset(name: string | undefined): DatasetState {
  const [state, setState] = useState<DatasetState>({ status: 'loading' });
  useEffect(() => {
    if (!name) {
      setState({ error: 'برای ویجت فیلد data (نام فایل داده) تعیین نشده است', status: 'error' });
      return;
    }
    let active = true;
    setState({ status: 'loading' });
    loadDataset(name).then(
      (doc) => {
        if (!active) return;
        const rows = isObject(doc) ? doc.rows : undefined;
        if (Array.isArray(rows) && rows.every(isObject)) setState({ rows, status: 'ok' });
        else setState({ error: `config/data/${name}.json باید به شکل { "rows": [...] } باشد`, status: 'error' });
      },
      (error: Error) => active && setState({ error: error.message, status: 'error' }),
    );
    return () => {
      active = false;
    };
  }, [name]);
  return state;
}

export { resolvePresetFile, useDataset };
