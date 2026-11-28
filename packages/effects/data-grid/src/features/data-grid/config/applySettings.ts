import type { ColumnState, GridApi } from 'ag-grid-community';
import type { Density } from '../../../theme/agGridTheme';
import type { UserSettings } from './types';

/** React-side view state taken from user-settings.json (everything AG Grid doesn't own). */
export function initialViewState(s: UserSettings | undefined) {
  return {
    status: s?.filters?.status ?? 'all',
    search: s?.filters?.search ?? '',
    density: (s?.view?.density ?? 'comfortable') as Density,
    pageSize: s?.view?.pageSize ?? 10,
    page: s?.view?.page ?? 0,
    floatingFilters: s?.view?.floatingFilters ?? false,
  };
}

interface ApplyOptions {
  /** Utility columns that stay at the start (right edge in RTL), in this order. */
  utilityLead: string[];
  /** Utility columns that stay at the end. */
  utilityTail: string[];
  /** Only order/visibility/pinning/width — used by "restore layout". */
  layoutOnly?: boolean;
}

/**
 * Applies the AG Grid–owned part of user-settings.json: column order, visibility, pinning, width,
 * sort, row grouping, pivot mode, column filters and the side bar. Unknown fields are ignored
 * (the loader already reported them); columns missing from the settings keep their config defaults
 * and follow the listed ones.
 */
export function applyUserSettings<T>(api: GridApi<T>, s: UserSettings, opts: ApplyOptions) {
  const current = api.getColumnState();
  const known = new Set(current.map((c) => c.colId));
  const utility = new Set([...opts.utilityLead, ...opts.utilityTail]);
  const isUtility = (id: string) => utility.has(id) || id.startsWith('ag-Grid-');

  const listed = (s.columns ?? []).filter((c) => known.has(c.field) && !isUtility(c.field));
  const listedIds = new Set(listed.map((c) => c.field));
  const sortIndex = new Map((s.sort ?? []).map((so, i) => [so.field, i]));
  const sortDir = new Map((s.sort ?? []).map((so) => [so.field, so.direction]));
  const groups = s.grouping?.rowGroups ?? [];

  const dataState = (colId: string, base?: (typeof listed)[number]): ColumnState => ({
    colId,
    ...(base?.visible !== undefined ? { hide: !base.visible } : {}),
    ...(base && 'pinned' in base ? { pinned: base.pinned ?? null } : {}),
    ...(base?.width ? { width: base.width } : {}),
    ...(opts.layoutOnly ? {} : { sort: sortDir.get(colId) ?? null, sortIndex: sortIndex.get(colId) ?? null }),
    ...(opts.layoutOnly ? {} : { rowGroup: groups.includes(colId), rowGroupIndex: groups.includes(colId) ? groups.indexOf(colId) : null }),
  });

  const lead = opts.utilityLead.filter((id) => known.has(id)).map((colId) => ({ colId }));
  const tail = opts.utilityTail.filter((id) => known.has(id)).map((colId) => ({ colId }));
  const rest = current.filter((c) => !isUtility(c.colId) && !listedIds.has(c.colId)).map((c) => dataState(c.colId));
  // Keep any AG Grid auto columns (e.g. the group column) right after the lead.
  const auto = current.filter((c) => c.colId.startsWith('ag-Grid-') && !utility.has(c.colId)).map((c) => ({ colId: c.colId }));

  api.applyColumnState({
    state: [...lead, ...auto, ...listed.map((c) => dataState(c.field, c)), ...rest, ...tail],
    applyOrder: true,
  });

  if (opts.layoutOnly) return;
  if (s.grouping?.pivotMode !== undefined) api.setGridOption('pivotMode', s.grouping.pivotMode);
  if (groups.length) api.setGridOption('rowGroupPanelShow', 'always');
  const model = s.filters?.columns;
  if (model && Object.keys(model).length) api.setFilterModel(model as never);
  if (s.view?.sideBar) {
    api.setSideBarVisible(true);
    api.openToolPanel(s.view.sideBar);
  }
}
