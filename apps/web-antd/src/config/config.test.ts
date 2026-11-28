import type { JsonPageWidget } from '@vben/types';
import type { MenuEntry } from '@vben/utils';

import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseMenuConfig, toMenuRoutes } from '@vben/utils';
import { mergeWithArrayOverride } from '@vben-core/shared';

import { loadDateChart } from '#/widgets/date-chart/load';
import { loadDateGrid } from '#/widgets/date-grid/load';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const entries = parseMenuConfig(readFileSync(new URL('menu.json', import.meta.url), 'utf8'), () => false);

function pages(items: MenuEntry[]): MenuEntry[] {
  return items.flatMap((item) => [...(item.page ? [item] : []), ...pages(item.children ?? [])]);
}

function presetFile(widget: JsonPageWidget, file: string, key: string) {
  const path = `widgets/${widget.type}/${widget.preset}/${file}`;
  expect(existsSync(new URL(path, import.meta.url)), path).toBe(true);
  const override = widget.props?.[key];
  return { path, value: override ? mergeWithArrayOverride(override, read(path)) : read(path) };
}

describe('config/menu.json', () => {
  it('parses and turns every page into a JsonPage route', () => {
    const list = pages(entries);
    expect(list.length).toBeGreaterThan(100);
    const routes = JSON.stringify(toMenuRoutes(entries));
    expect(routes).toContain('"component":"JsonPage"');
    expect(routes).toContain('"component":"ActionLogout"');
  });

  it.each(pages(entries).map((entry) => [entry.meta.title, entry] as const))('page «%s» has valid widgets', (_, entry) => {
    for (const widget of entry.page!.layout!.column) {
      const rows = read(`data/${widget.data}.json`).rows;
      expect(rows.length).toBeGreaterThan(0);
      if (widget.type === 'date-grid') {
        const grid = presetFile(widget, 'grid.config.json', 'grid');
        const config = presetFile(widget, 'widget.config.json', 'widget');
        const result = loadDateGrid(rows, config.value, grid.value, { grid: grid.path, widget: config.path });
        expect(result.ok ? [] : result.errors).toEqual([]);
        if (result.ok) expect(result.warnings).toEqual([]);
      } else {
        expect(widget.type).toBe('date-chart');
        const chart = presetFile(widget, 'chart.config.json', 'chart');
        const result = loadDateChart(rows, chart.value, chart.path);
        expect(result.ok ? [] : result.errors).toEqual([]);
      }
    }
  });
});
