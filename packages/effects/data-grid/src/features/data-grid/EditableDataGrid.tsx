import { Alert, App, Button } from 'antd';
import type {
  CellClassParams,
  CellClickedEvent,
  CellEditRequestEvent,
  CellKeyDownEvent,
  ColDef,
  DefaultMenuItem,
  GetColumnMenuItemsParams,
  GetContextMenuItemsParams,
  GridApi,
  GridReadyEvent,
  IRowNode,
  ITooltipParams,
  IsFullWidthRowParams,
  MenuItemDef,
  Note,
  NotesDataSource,
  RowClassParams,
  RowClickedEvent,
  RowDragEndEvent,
  RowDragMoveEvent,
} from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EmptyContent } from '../../components/EmptyContent';
import { createGridTheme, type Density } from '../../theme/agGridTheme';
import { useThemeMode } from '../../theme/ThemeModeProvider';
import { normalizeDigits, toFaDigits, valuesEqual } from '../../utils/format';
import { AddRowRenderer, RowActionsInline } from './cells/cells';
import { ChangesBar } from './changes/ChangesBar';
import { ReviewChangesModal } from './changes/ReviewChangesModal';
import { ShortcutsModal } from './changes/ShortcutsModal';
import { RowFormDrawer } from './forms/RowFormDrawer';
import { gridLocaleText } from './locale';
import { LoadingOverlay, NoRowsOverlay, type NoRowsParams } from './overlays/Overlays';
import { touchedCells, type CellChange, type Command, type Row } from './state/commands';
import { diffFields } from './state/diff';
import { BulkActionsBar } from './toolbar/BulkActionsBar';
import { FindBar } from './toolbar/FindBar';
import { FilterResults } from './toolbar/FilterResults';
import { GridFooter, type RangeStats } from './toolbar/GridFooter';
import { GridToolbar } from './toolbar/GridToolbar';
import { StatusTabs } from './toolbar/StatusTabs';
import type { EditableDataGridProps, GridContext } from './types';
import { useEditableGrid } from './useEditableGrid';
import { applyChangesDocument, toChangesDocument, type RejectedChange } from './config/changesDocument';
import { applyUserSettings, initialViewState } from './config/applySettings';
import { icons } from '../../icons';
import { setupDataGrid } from './setup';

// Keep registration attached to the rendered grid: barrel-only side effects can
// be removed when production builds follow this package's named exports.
setupDataGrid();

const IconClose = icons['close-circle-bold'];
const IconRefresh = icons['refresh-bold'];

const ADD_ROW_ID = '__add__';
const SELECTION_COL = 'ag-Grid-SelectionColumn';

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/** Group row label with its row count in Persian digits (uses the grouped column's formatter, e.g. status labels). */
function GroupLabel(p: { value: unknown; valueFormatted?: string | null; node: IRowNode }) {
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      <span style={{ fontWeight: 600 }}>{p.valueFormatted || String(p.value ?? '—')}</span>
      <span className="mnl-muted">({toFaDigits(p.node.allChildrenCount ?? 0)})</span>
    </span>
  );
}

function countDisplayedRows(api: GridApi): number {
  let n = 0;
  api.forEachNodeAfterFilter((node) => {
    if (!node.group) n++;
  });
  return n;
}

const agIcon = (name: string) => `<span class="ag-icon ag-icon-${name}" role="presentation"></span>`;

export function EditableDataGrid<T extends Row>(props: EditableDataGridProps<T>) {
  const {
    entityName,
    loadRows,
    saveRows,
    schema,
    createRow,
    duplicateRow,
    rowTitle,
    fieldLabels,
    statusField,
    statusOptions,
    externalRowFilter,
    onRowActivate,
    readOnly = false,
    features: f,
  } = props;
  const initial = useMemo(() => initialViewState(props.initialSettings), [props.initialSettings]);

  const { mode } = useThemeMode();
  const { message, modal } = App.useApp();
  const grid = useEditableGrid<T>({ schema, createRow });
  const apiRef = useRef<GridApi<T> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Everything starts from user-settings.json and lives only in memory: a reload returns to the JSON.
  const [density, setDensity] = useState<Density>(initial.density);
  const [pageSize, setPageSize] = useState<number>(initial.pageSize);
  const [floatingFilters, setFloatingFilters] = useState(initial.floatingFilters || f.floatingFilters);
  const [status, setStatus] = useState(initial.status);
  const [search, setSearch] = useState(initial.search);
  const [rejected, setRejected] = useState<RejectedChange[]>([]);
  const [structure, setStructure] = useState({ pivotMode: false, groups: 0, values: 0, pivots: 0 });
  const [findOpen, setFindOpen] = useState(false);
  const [findValue, setFindValue] = useState('');
  const [findInfo, setFindInfo] = useState({ total: 0, active: 0 });
  const [panelHost, setPanelHost] = useState<HTMLElement | null>(null);
  const grouped = structure.pivotMode || structure.groups > 0;
  const [columnFilterCount, setColumnFilterCount] = useState(0);
  const [sorts, setSorts] = useState<{ colId: string; label: string; dir: 'asc' | 'desc' }[]>([]);
  const [dragLocked, setDragLocked] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 1, rowCount: 0 });
  const [rangeStats, setRangeStats] = useState<RangeStats | null>(null);
  const [drawer, setDrawer] = useState<{ open: boolean; mode: 'create' | 'edit'; row: T | null }>({ open: false, mode: 'create', row: null });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useImperativeHandle(props.handleRef, () => ({
    openCreate: () => setDrawer({ open: true, mode: 'create', row: createRow() }),
  }));

  const theme = useMemo(() => createGridTheme(mode, density), [mode, density]);
  const detailTheme = useMemo(() => createGridTheme(mode, 'compact'), [mode]);

  // ---------- loading ----------
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const baseline = await loadRows();
      grid.load(baseline, f.undoRedo.limit);
      if (props.initialChanges) {
        const res = applyChangesDocument(baseline, props.initialChanges);
        setRejected(res.rejected);
        if (res.rows !== baseline) grid.execute({ kind: 'snapshot', before: baseline, after: res.rows, label: 'تغییرات از data-changes.json' });
      }
    } catch {
      setLoadError('دریافت اطلاعات با خطا مواجه شد. اتصال را بررسی کنید و دوباره تلاش کنید.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadRows]);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------- helpers ----------
  const fieldLabel = useCallback((f: string) => fieldLabels[f] ?? f, [fieldLabels]);
  const titleOf = useCallback((r: T) => rowTitle(r) || `${entityName} بدون نام`, [rowTitle, entityName]);

  const firstEditableCol = useMemo(() => {
    const c = props.columnDefs.find((d) => d.editable && d.field);
    return c?.field as string | undefined;
  }, [props.columnDefs]);

  /** Scrolls to the given rows and flashes them (or specific cells) so the user sees what changed. */
  const reveal = useCallback((ids: string[], fields: string[] = [], focusField?: string) => {
    window.setTimeout(() => {
      const api = apiRef.current;
      if (!api) return;
      const nodes = ids.map((id) => api.getRowNode(id)).filter((n): n is IRowNode<T> => !!n && n.rowIndex !== null);
      if (!nodes.length) return;
      api.ensureNodeVisible(nodes[0], 'middle');
      api.flashCells({ rowNodes: nodes, columns: fields.length ? fields : undefined });
      if (focusField && nodes[0].rowIndex !== null) api.setFocusedCell(nodes[0].rowIndex, focusField);
    }, 60);
  }, []);

  const toastWithUndo = useCallback(
    (text: string, cmd: Command<T> | undefined) => {
      const key = `undo-${Date.now()}`;
      message.open({
        key,
        type: 'success',
        duration: 5,
        content: (
          <span>
            {text}{' '}
            <Button
              type="link"
              size="small"
              style={{ padding: '0 4px', height: 'auto', fontWeight: 700 }}
              onClick={() => {
                message.destroy(key);
                if (cmd && grid.lastCommand() === cmd) {
                  grid.undo();
                  reveal(touchedCells(cmd).ids);
                } else {
                  message.info('پس از این کار تغییرات دیگری انجام شده؛ از دکمه‌ی بازگردانی در پایین صفحه استفاده کنید.');
                }
              }}
            >
              بازگردانی
            </Button>
          </span>
        ),
      });
    },
    [message, grid, reveal],
  );

  const clearAllFilters = useCallback(() => {
    setStatus('all');
    setSearch('');
    externalRowFilter?.onClear();
    const api = apiRef.current;
    if (api) {
      api.setFilterModel(null);
      api.applyColumnState({ defaultState: { sort: null } });
    }
  }, [externalRowFilter]);

  // ---------- row actions ----------
  const addBlankRow = useCallback(
    (index?: number) => {
      const row = createRow();
      const rows = grid.getRows();
      grid.addRows([row], index ?? rows.length, `افزودن سطر جدید`);
      window.setTimeout(() => {
        const api = apiRef.current;
        if (!api) return;
        let node = api.getRowNode(row.id);
        if (!node?.displayed || node.rowIndex === null) {
          clearAllFilters();
          message.info('فیلترها برداشته شدند تا سطر جدید دیده شود');
        }
        window.setTimeout(() => {
          node = api.getRowNode(row.id);
          if (!node || node.rowIndex === null || !firstEditableCol) return;
          api.ensureNodeVisible(node, 'middle');
          api.setFocusedCell(node.rowIndex, firstEditableCol);
          api.startEditingCell({ rowIndex: node.rowIndex, colKey: firstEditableCol });
        }, 60);
      }, 60);
    },
    [createRow, grid, clearAllFilters, message, firstEditableCol],
  );

  const insertRelative = useCallback(
    (row: T, where: 'above' | 'below') => {
      const idx = grid.getRows().findIndex((r) => r.id === row.id);
      addBlankRow(idx + (where === 'below' ? 1 : 0));
    },
    [grid, addBlankRow],
  );

  const duplicate = useCallback(
    (rowsToCopy: T[]) => {
      const all = grid.getRows();
      const copies: T[] = [];
      for (const r of rowsToCopy) copies.push(duplicateRow(r, [...all, ...copies]));
      const lastIdx = Math.max(...rowsToCopy.map((r) => all.findIndex((x) => x.id === r.id)));
      grid.addRows(copies, lastIdx + 1, copies.length === 1 ? `کپی «${titleOf(rowsToCopy[0])}»` : `کپی ${toFaDigits(copies.length)} ردیف`);
      reveal(copies.map((c) => c.id));
    },
    [grid, duplicateRow, titleOf, reveal],
  );

  const removeIds = useCallback(
    (ids: string[]) => {
      const all = grid.getRows();
      const single = ids.length === 1 ? all.find((r) => r.id === ids[0]) : undefined;
      const label = single ? `حذف «${titleOf(single)}»` : `حذف ${toFaDigits(ids.length)} ردیف`;
      const doRemove = () => toastWithUndo(single ? `«${titleOf(single)}» حذف شد` : `${toFaDigits(ids.length)} ردیف حذف شد`, grid.removeRows(ids, label));
      if (ids.length > 10) {
        modal.confirm({
          title: `${toFaDigits(ids.length)} ردیف حذف شود؟`,
          content: 'تا پیش از ثبت تغییرات، می‌توانید این کار را بازگردانی کنید.',
          okText: 'حذف',
          okButtonProps: { danger: true },
          cancelText: 'انصراف',
          onOk: doRemove,
        });
      } else doRemove();
    },
    [grid, titleOf, toastWithUndo, modal],
  );

  const updateFromRenderer = useCallback(
    (row: T, field: string, value: unknown) => {
      grid.updateCells([{ id: row.id, field, from: (row as Record<string, unknown>)[field], to: value }], `ویرایش «${fieldLabel(field)}» در «${titleOf(row)}»`);
    },
    [grid, fieldLabel, titleOf],
  );

  const moveFocusedRow = useCallback(
    (delta: -1 | 1) => {
      const api = apiRef.current;
      const focused = api?.getFocusedCell();
      if (!api || !focused || focused.rowPinned) return;
      if (dragLocked) {
        message.info('برای جابجایی سطرها ابتدا مرتب‌سازی و فیلترها را بردارید');
        return;
      }
      const node = api.getDisplayedRowAtIndex(focused.rowIndex);
      if (!node?.data) return;
      const ids = grid.getRows().map((r) => r.id);
      const from = ids.indexOf(node.data.id);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= ids.length) return;
      [ids[from], ids[to]] = [ids[to], ids[from]];
      grid.reorder(ids, `جابجایی «${titleOf(node.data)}»`);
      window.setTimeout(() => api.setFocusedCell(focused.rowIndex + delta, focused.column), 30);
    },
    [dragLocked, grid, message, titleOf],
  );

  // ---------- AG Grid context (live state for class rules and renderers) ----------
  const ctxRef = useRef<GridContext<T>>({} as GridContext<T>);
  Object.assign(ctxRef.current, {
    baseline: grid.baselineMap,
    errors: grid.visibleErrors,
    readOnly,
    density,
    rowActionItems: f.rowActions.enabled ? f.rowActions.items : [],
    actions: {
      editInForm: (row: T) => setDrawer({ open: true, mode: 'edit', row }),
      duplicate: (row: T) => duplicate([row]),
      insert: insertRelative,
      remove: (row: T) => removeIds([row.id]),
    },
    update: updateFromRenderer,
    addBlankRow: () => addBlankRow(),
  } satisfies GridContext<T>);

  useEffect(() => {
    apiRef.current?.refreshCells({ force: true });
    apiRef.current?.redrawRows();
  }, [grid.visibleErrors, grid.baselineMap]);

  // ---------- columns ----------
  const columnDefs = useMemo<ColDef<T>[]>(() => {
    const decorate = (c: ColDef<T>): ColDef<T> => {
      const field = c.field as string | undefined;
      if (!field) return c;
      const editable = !readOnly && !!c.editable;
      const originalTooltip = c.tooltipValueGetter;
      return {
        ...c,
        editable,
        cellClassRules: {
          ...c.cellClassRules,
          'cell-editable': () => editable,
          'cell-dirty': (p: CellClassParams<T>) => {
            const base = p.data && p.node.rowPinned == null ? ctxRef.current.baseline.get(p.data.id) : undefined;
            return !!base && !valuesEqual((base as Record<string, unknown>)[field], (p.data as Record<string, unknown>)[field]);
          },
          'cell-invalid': (p: CellClassParams<T>) => !!(p.data && ctxRef.current.errors[p.data.id]?.[field]),
        },
        tooltipValueGetter: (p: ITooltipParams<T>) => (p.data && ctxRef.current.errors[p.data.id]?.[field]) || (originalTooltip ? originalTooltip(p) : undefined),
      };
    };
    const defs = props.columnDefs.map(decorate);
    return defs;
  }, [props.columnDefs, readOnly]);

  const defaultColDef = useMemo<ColDef<T>>(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      floatingFilter: floatingFilters,
      minWidth: 110,
      useValueParserForImport: true,
      enableCellChangeFlash: false,
      suppressHeaderMenuButton: !f.columnMenu,
      suppressHeaderFilterButton: !f.columnMenu,
    }),
    [floatingFilters, f.columnMenu],
  );

  // ---------- external (simple) filters ----------
  const filterRef = useRef({ status, externalRowFilter });
  filterRef.current = { status, externalRowFilter };
  const previousRowFilter = useRef(externalRowFilter);
  useEffect(() => {
    const api = apiRef.current;
    api?.onFilterChanged();
    if (previousRowFilter.current !== externalRowFilter && api?.getGridOption('pagination')) {
      api.paginationGoToFirstPage();
    }
    previousRowFilter.current = externalRowFilter;
  }, [status, externalRowFilter]);

  const isExternalFilterPresent = useCallback(() => filterRef.current.status !== 'all' || !!filterRef.current.externalRowFilter, []);
  const doesExternalFilterPass = useCallback(
    (node: IRowNode<T>) => {
      const { data } = node;
      if (!data) return true;
      const { status: st, externalRowFilter: filter } = filterRef.current;
      if (st !== 'all' && statusField && (data as Record<string, unknown>)[statusField] !== st) return false;
      return filter?.matches(data) ?? true;
    },
    [statusField],
  );

  // ---------- grid state sync ----------
  const syncDerived = useCallback(() => {
    const api = apiRef.current;
    if (!api) return;
    const state = api.getColumnState();
    const sorted = state
      .filter((s) => s.sort)
      .sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0))
      .map((s) => ({ colId: s.colId, label: api.getColumnDef(s.colId)?.headerName ?? s.colId, dir: s.sort as 'asc' | 'desc' }));
    setSorts(sorted);
    setColumnFilterCount(Object.keys(api.getFilterModel() ?? {}).length);
    setDragLocked(api.isAnyFilterPresent() || sorted.length > 0 || api.isPivotMode() || api.getRowGroupColumns().length > 0);
    setStructure({ pivotMode: api.isPivotMode(), groups: api.getRowGroupColumns().length, values: api.getValueColumns().length, pivots: api.getPivotColumns().length });
  }, []);

  const initialPageApplied = useRef(false);
  const syncPagination = useCallback(() => {
    const api = apiRef.current;
    if (!api) return;
    // Open the page from user-settings.json once the rows exist.
    if (!initialPageApplied.current && api.getDisplayedRowCount() > 0) {
      initialPageApplied.current = true;
      if (initial.page > 0 && initial.page < api.paginationGetTotalPages()) {
        api.paginationGoToPage(initial.page);
        return;
      }
    }
    // Without pagination (edit mode) count the displayed leaf rows instead.
    const rowCount = api.getGridOption('pagination') ? api.paginationGetRowCount() : countDisplayedRows(api);
    setPageInfo({ page: api.paginationGetCurrentPage(), totalPages: Math.max(1, api.paginationGetTotalPages()), rowCount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const onGridReady = useCallback(
    (e: GridReadyEvent<T>) => {
      apiRef.current = e.api;
      if (props.initialSettings) applyUserSettings(e.api, props.initialSettings, { utilityLead: [SELECTION_COL], utilityTail: [] });
      syncDerived();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [syncDerived],
  );

  // ---------- editing ----------
  const batchRef = useRef<{ label: string; changes: CellChange[] } | null>(null);
  const startBatch = (label: string) => () => {
    batchRef.current = { label, changes: [] };
  };
  const endBatch = useCallback(() => {
    const b = batchRef.current;
    batchRef.current = null;
    if (!b || !b.changes.length) return;
    grid.updateCells(b.changes, b.changes.length === 1 ? b.label : `${b.label} (${toFaDigits(b.changes.length)} سلول)`);
  }, [grid]);

  const onCellEditRequest = useCallback(
    (e: CellEditRequestEvent<T>) => {
      const field = e.colDef.field as string | undefined;
      if (!field || !e.data || e.node.rowPinned) return;
      let to = e.newValue as unknown;
      // Custom editors hand back raw text; run the column's parser so typed and pasted values normalise the same way.
      if (typeof to === 'string' && typeof e.colDef.valueParser === 'function') {
        to = e.colDef.valueParser({ ...e, newValue: to, oldValue: e.oldValue } as never);
      }
      if (typeof to === 'string') to = to.trim() === '' ? null : to;
      const change: CellChange = { id: e.data.id, field, from: (e.data as Record<string, unknown>)[field], to };
      if (batchRef.current) {
        batchRef.current.changes.push(change);
        return;
      }
      grid.updateCells([change], `ویرایش «${fieldLabel(field)}» در «${titleOf(e.data)}»`);
    },
    [grid, fieldLabel, titleOf],
  );

  /** Click a focused cell again (or any dropdown-type cell once) to start editing — no double-click needed. */
  const focusAtMouseDown = useRef<string | null>(null);
  useEffect(() => {
    // Capture phase runs before AG Grid moves focus, so this sees the focus as it was before the click.
    const el = containerRef.current;
    if (!el) return;
    const onDown = () => {
      const f = apiRef.current?.getFocusedCell();
      focusAtMouseDown.current = f ? `${f.rowIndex}:${f.column.getColId()}:${f.rowPinned ?? ''}` : null;
    };
    el.addEventListener('pointerdown', onDown, true);
    return () => el.removeEventListener('pointerdown', onDown, true);
  }, []);
  const onCellClicked = useCallback(
    (e: CellClickedEvent<T>) => {
      if (readOnly || !e.colDef.editable || e.node.rowPinned || e.rowIndex === null) return;
      const me = e.event as MouseEvent | undefined;
      if (me && (me.shiftKey || me.ctrlKey || me.metaKey)) return;
      const key = `${e.rowIndex}:${e.column.getColId()}:`;
      const clickToEdit = (e.colDef.context as { clickToEdit?: boolean } | undefined)?.clickToEdit;
      if (clickToEdit || focusAtMouseDown.current === key) e.api.startEditingCell({ rowIndex: e.rowIndex, colKey: e.column.getColId() });
    },
    [readOnly],
  );

  const activateDataRow = useCallback((node: IRowNode<T>) => {
    if (!onRowActivate || !node.data || node.group || node.detail || node.rowPinned) return false;
    onRowActivate(node.data);
    return true;
  }, [onRowActivate]);

  const onRowClicked = useCallback((e: RowClickedEvent<T>) => {
    if (!e.isEventHandlingSuppressed) activateDataRow(e.node);
  }, [activateDataRow]);

  const onCellKeyDown = useCallback(
    (e: CellKeyDownEvent<T>) => {
      const ke = e.event as KeyboardEvent | undefined;
      if (!ke) return;
      if (readOnly) {
        if (ke.key === 'Enter' && !ke.repeat && !isTypingTarget(ke.target) && activateDataRow(e.node)) {
          ke.preventDefault();
        }
        return;
      }
      if (ke.altKey && (ke.key === 'ArrowUp' || ke.key === 'ArrowDown')) {
        ke.preventDefault();
        moveFocusedRow(ke.key === 'ArrowUp' ? -1 : 1);
      }
    },
    [readOnly, moveFocusedRow, activateDataRow],
  );

  /**
   * Row dragging is "unmanaged": AG Grid disables managed dragging under pagination, and doing the move
   * ourselves turns every drop into a single undoable command.
   */
  const dropTarget = (e: RowDragMoveEvent<T> | RowDragEndEvent<T>) => {
    const over = e.overNode;
    const dragged = new Set((e.nodes?.length ? e.nodes : [e.node]).map((n) => n.data?.id));
    if (!over?.data || over.rowPinned || dragged.has(over.data.id)) return null;
    const mid = (over.rowTop ?? 0) + (over.rowHeight ?? 0) / 2;
    return { node: over, position: (e.y < mid ? 'above' : 'below') as 'above' | 'below' };
  };
  const onRowDragMove = useCallback((e: RowDragMoveEvent<T>) => {
    const t = dropTarget(e);
    e.api.setRowDropPositionIndicator(t ? { row: t.node, dropIndicatorPosition: t.position } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clearDropIndicator = useCallback(() => apiRef.current?.setRowDropPositionIndicator(null), []);
  const onRowDragEnd = useCallback(
    (e: RowDragEndEvent<T>) => {
      const t = dropTarget(e);
      e.api.setRowDropPositionIndicator(null);
      if (!t?.node.data) return;
      const rows = grid.getRows();
      const draggedIds = new Set((e.nodes?.length ? e.nodes : [e.node]).map((n) => n.data!.id));
      const moving = rows.filter((r) => draggedIds.has(r.id)).map((r) => r.id);
      const rest = rows.filter((r) => !draggedIds.has(r.id)).map((r) => r.id);
      const at = rest.indexOf(t.node.data.id) + (t.position === 'below' ? 1 : 0);
      const next = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
      const label = moving.length > 1 ? `جابجایی ${toFaDigits(moving.length)} ردیف` : `جابجایی «${titleOf(rows.find((r) => r.id === moving[0])!)}»`;
      grid.reorder(next, label);
      reveal(moving);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [grid, titleOf, reveal],
  );

  // ---------- undo / redo ----------
  const doUndo = useCallback(() => {
    const cmd = grid.undo();
    if (cmd) {
      const t = touchedCells(cmd);
      reveal(t.ids, t.fields);
    }
  }, [grid, reveal]);
  const doRedo = useCallback(() => {
    const cmd = grid.redo();
    if (cmd) {
      const t = touchedCells(cmd);
      reveal(t.ids, t.fields);
    }
  }, [grid, reveal]);

  // ---------- submit ----------
  const submitRef = useRef<() => void>(() => undefined);
  const openReview = useCallback(() => {
    if (!f.submit.enabled) return;
    apiRef.current?.stopEditing();
    grid.markSubmitAttempted();
    setServerMessage(null);
    // Without the review step, submit straight away; the dialog still opens if there are errors to show.
    if (!f.submit.review && grid.errorCount === 0) window.setTimeout(() => submitRef.current(), 0);
    else setReviewOpen(true);
  }, [grid, f.submit]);
  // Checked after render, so a shortcut pressed right after an edit still sees that edit.
  useEffect(() => {
    if (reviewOpen && grid.changes.total === 0 && !saving) {
      setReviewOpen(false);
      message.info('تغییری برای ثبت وجود ندارد');
    }
  }, [reviewOpen, grid.changes.total, saving, message]);

  const submit = useCallback(async () => {
    if (grid.errorCount > 0) return;
    setSaving(true);
    setServerMessage(null);
    try {
      const res = await saveRows(toChangesDocument(grid.state.baseline, grid.state.rows, grid.changes), grid.state.rows);
      if (res.ok) {
        const n = grid.changes.total;
        grid.commit(res.rows);
        setReviewOpen(false);
        message.success(`${toFaDigits(n)} تغییر با موفقیت ثبت شد`);
      } else {
        grid.setServerErrors(res.errors);
        setServerMessage(res.message);
      }
    } catch {
      setServerMessage('ارتباط با سرور برقرار نشد. تغییرات شما حفظ شده‌اند؛ دوباره تلاش کنید.');
    } finally {
      setSaving(false);
    }
  }, [grid, saveRows, message]);
  submitRef.current = () => void submit();

  /** "Go to cell" from the review dialog: runs after the dialog has fully closed so its focus-restore can't win. */
  const pendingFocus = useRef<{ id: string; field: string } | null>(null);
  const goToError = useCallback((id: string, field: string) => {
    pendingFocus.current = { id, field };
    setReviewOpen(false);
  }, []);
  const lastCell = useRef<{ rowIndex: number; colId: string } | null>(null);
  const runPendingFocus = useCallback(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    const api = apiRef.current;
    if (!api) return;
    if (!target) {
      // Plain close: hand keyboard focus back to the cell the user was on.
      if (lastCell.current) api.setFocusedCell(lastCell.current.rowIndex, lastCell.current.colId);
      return;
    }
    let node = api.getRowNode(target.id);
    if (!node?.displayed || node.rowIndex === null) clearAllFilters();
    window.setTimeout(() => {
      node = api.getRowNode(target.id);
      if (!node || node.rowIndex === null) return;
      api.ensureNodeVisible(node, 'middle');
      api.ensureColumnVisible(target.field);
      api.setFocusedCell(node.rowIndex, target.field);
      const col = api.getColumn(target.field);
      if (col?.isCellEditable(node)) api.startEditingCell({ rowIndex: node.rowIndex, colKey: target.field });
      else api.flashCells({ rowNodes: [node], columns: [target.field] });
    }, 60);
  }, [clearAllFilters]);

  // ---------- keyboard shortcuts ----------
  const kbFlags = {
    undo: f.undoRedo.enabled,
    inlineAdd: f.addRow.inline,
    bulkDelete: f.rowSelection.bulkActions.includes('delete'),
    shortcuts: f.shortcuts,
  };
  const kbRef = useRef({ doUndo, doRedo, openReview, addBlankRow, removeIds, selectedIds, blocked: false, ...kbFlags });
  kbRef.current = { doUndo, doRedo, openReview, addBlankRow, removeIds, selectedIds, blocked: drawer.open || reviewOpen || shortcutsOpen, ...kbFlags };
  useEffect(() => {
    if (readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      const k = kbRef.current;
      if (k.blocked || !containerRef.current?.offsetParent) return;
      const mod = e.ctrlKey || e.metaKey;
      const typing = isTypingTarget(e.target);
      if (mod && e.code === 'KeyS') {
        e.preventDefault();
        k.openReview();
        return;
      }
      if (typing) return;
      if (mod && e.code === 'KeyZ' && k.undo) {
        e.preventDefault();
        if (e.shiftKey) k.doRedo();
        else k.doUndo();
      } else if (mod && e.code === 'KeyY' && k.undo) {
        e.preventDefault();
        k.doRedo();
      } else if (e.altKey && e.code === 'KeyN' && k.inlineAdd) {
        e.preventDefault();
        k.addBlankRow();
      } else if (e.shiftKey && e.key === 'Delete' && k.selectedIds.length && k.bulkDelete) {
        e.preventDefault();
        k.removeIds(k.selectedIds);
      } else if (k.shortcuts && (e.key === '?' || (e.shiftKey && e.code === 'Slash'))) {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    // Capture phase so the grid's own Ctrl+Z handling never runs before ours.
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [readOnly]);

  // Warn before leaving the page with unsaved work.
  useEffect(() => {
    if (grid.changes.total === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [grid.changes.total]);

  // ---------- status tab counts ----------
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!statusField) return counts;
    for (const r of grid.state.rows) {
      const v = String((r as Record<string, unknown>)[statusField]);
      counts[v] = (counts[v] ?? 0) + 1;
    }
    return counts;
  }, [grid.state.rows, statusField]);

  // ---------- range statistics (only when more than one cell is selected) ----------
  const onCellSelectionChanged = useCallback(() => {
    if (!f.rangeStats) return;
    const api = apiRef.current;
    const ranges = api?.getCellRanges();
    if (!api || !ranges?.length) return setRangeStats(null);
    let count = 0;
    let numericCount = 0;
    let sum = 0;
    for (const r of ranges) {
      if (!r.startRow || !r.endRow) continue;
      const a = Math.min(r.startRow.rowIndex, r.endRow.rowIndex);
      const b = Math.max(r.startRow.rowIndex, r.endRow.rowIndex);
      for (let i = a; i <= b; i++) {
        const node = api.getDisplayedRowAtIndex(i);
        if (!node) continue;
        for (const col of r.columns) {
          count++;
          const v = api.getCellValue({ rowNode: node, colKey: col });
          if (typeof v === 'number') {
            numericCount++;
            sum += v;
          }
        }
      }
    }
    setRangeStats(count > 1 ? { count, numericCount, sum, avg: numericCount ? sum / numericCount : 0 } : null);
  }, [f.rangeStats]);

  // ---------- context menu (advanced users) ----------
  const getContextMenuItems = useCallback(
    (p: GetContextMenuItemsParams<T>): (DefaultMenuItem | MenuItemDef<T>)[] => {
      const row = p.node?.data;
      const base: (DefaultMenuItem | MenuItemDef<T>)[] = [
        'copy',
        'copyWithHeaders',
        ...(readOnly ? [] : (['cut', 'paste'] as DefaultMenuItem[])),
        ...(f.notes && row && !p.node?.rowPinned ? (['separator', 'note'] as DefaultMenuItem[]) : []),
      ];
      const tail: (DefaultMenuItem | MenuItemDef<T>)[] = ['separator', ...(f.cellSelection ? (['chartRange'] as DefaultMenuItem[]) : []), ...(f.export.enabled ? (['export'] as DefaultMenuItem[]) : [])];
      if (readOnly || !row || p.node?.rowPinned) return [...base, ...tail];
      const items = f.rowActions.enabled ? f.rowActions.items : [];
      const rowItems: MenuItemDef<T>[] = [];
      if (f.addRow.inline) rowItems.push({ name: 'درج سطر بالا', icon: agIcon('up'), action: () => insertRelative(row, 'above') });
      if (f.addRow.inline) rowItems.push({ name: 'درج سطر پایین', icon: agIcon('down'), action: () => insertRelative(row, 'below') });
      if (items.includes('duplicate')) rowItems.push({ name: 'کپی سطر', icon: agIcon('copy'), action: () => duplicate([row]) });
      if (f.addRow.form) rowItems.push({ name: 'ویرایش در فرم', action: () => setDrawer({ open: true, mode: 'edit', row }) });
      if (items.includes('delete'))
        rowItems.push({
          name: selectedIds.length > 1 && selectedIds.includes(row.id) ? `حذف ${toFaDigits(selectedIds.length)} ردیف انتخاب‌شده` : 'حذف سطر',
          icon: agIcon('cross'),
          cssClasses: ['mnl-menu-danger'],
          action: () => removeIds(selectedIds.length > 1 && selectedIds.includes(row.id) ? selectedIds : [row.id]),
        });
      return [...base, ...(rowItems.length ? (['separator'] as DefaultMenuItem[]) : []), ...rowItems, ...tail];
    },
    [readOnly, insertRelative, duplicate, removeIds, selectedIds, f],
  );

  /** Column layout back to how user-settings.json defines it (or the config defaults without it). */
  const restoreSettingsLayout = useCallback(() => {
    const api = apiRef.current;
    if (!api) return;
    api.resetColumnState();
    api.setGridOption('rowGroupPanelShow', 'onlyWhenGrouping');
    api.setGridOption('pivotMode', false);
    if (f.sideBar) api.closeToolPanel();
    if (props.initialSettings) applyUserSettings(api, props.initialSettings, { utilityLead: [SELECTION_COL], utilityTail: [], layoutOnly: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialSettings, f.sideBar]);

  /** Prints every row (not just the current page) using AG Grid's print layout, then restores the view. */
  const printGrid = useCallback(() => {
    const api = apiRef.current;
    if (!api) return;
    api.setGridOption('pagination', false);
    api.setGridOption('domLayout', 'print');
    window.setTimeout(() => {
      window.print();
      api.setGridOption('domLayout', 'normal');
      api.setGridOption('pagination', f.pagination.enabled);
    }, 300);
  }, [f.pagination.enabled]);

  // ---------- toolbar menus ----------
  const exportItems = [
    ...(f.export.formats.includes('xlsx') ? [{ key: 'xlsx', label: 'Excel (.xlsx)' }] : []),
    ...(f.export.formats.includes('csv') ? [{ key: 'csv', label: 'CSV' }] : []),
    ...(f.export.formats.includes('pdf') ? [{ key: 'pdf', label: 'PDF' }] : []),
    ...(f.print ? [{ type: 'divider' as const }, { key: 'print', label: 'چاپ' }] : []),
    ...(selectedIds.length && f.export.formats.includes('xlsx')
      ? [{ type: 'divider' as const }, { key: 'xlsx-selected', label: `فقط ${toFaDigits(selectedIds.length)} ردیف انتخاب‌شده (Excel)` }]
      : []),
  ];
  const onExport = ({ key }: { key: string }) => {
    const api = apiRef.current;
    if (!api) return;
    const columnKeys = (api.getAllDisplayedColumns() ?? []).map((c) => c.getColId()).filter((id) => !id.startsWith('ag-Grid-'));
    const fileName = `${entityName}-${new Date().toISOString().slice(0, 10)}`;
    const processCellCallback = (p: { column: { getColDef: () => ColDef }; value: unknown }) => {
      const f = p.column.getColDef().field;
      const out = f ? props.formatValue(f, p.value) : p.value;
      if (typeof out === 'string' || typeof out === 'number') return String(out);
      return Array.isArray(p.value) ? p.value.join('، ') : String(p.value ?? '');
    };
    if (key === 'print') return printGrid();
    if (key === 'pdf') return api.exportDataAsPdf({ fileName: `${fileName}.pdf`, columnKeys, processCellCallback } as never);
    if (key === 'csv') api.exportDataAsCsv({ fileName: `${fileName}.csv`, columnKeys, processCellCallback });
    else api.exportDataAsExcel({ fileName: `${fileName}.xlsx`, sheetName: entityName, columnKeys, onlySelected: key === 'xlsx-selected', rightToLeft: true, processCellCallback } as never);
  };

  const moreItems = [
    ...(f.sideBar ? [{ key: 'sidebar', label: 'پنل ستون‌ها، گروه‌بندی و مقادیر' }] : []),
    ...(f.find ? [{ key: 'find', label: 'یافتن در سلول‌ها' }] : []),
    ...(f.advancedFilter ? [{ key: 'advancedFilter', label: 'سازنده‌ی فیلتر پیشرفته' }] : []),
    ...(grouped ? [{ key: 'expandAll', label: 'باز کردن همه‌ی گروه‌ها' }, { key: 'collapseAll', label: 'بستن همه‌ی گروه‌ها' }] : []),
    ...(f.columnMenu ? [{ key: 'floating', label: floatingFilters ? 'پنهان کردن فیلتر زیر عنوان‌ها' : 'نمایش فیلتر زیر عنوان‌ها' }] : []),
    ...(f.grouping || f.pivot ? [{ key: 'pivot', label: f.pivot ? 'گروه‌بندی و Pivot' : 'گروه‌بندی' }] : []),
    { key: 'autosize', label: 'اندازه‌ی خودکار ستون‌ها' },
    { type: 'divider' as const },
    ...(f.shortcuts ? [{ key: 'shortcuts', label: <>میانبرهای صفحه‌کلید <span className="mnl-menu-hint">?</span></> }] : []),
    { key: 'reset', label: 'بازگشت به چیدمان user-settings.json' },
  ];
  const onMore = ({ key }: { key: string }) => {
    const api = apiRef.current;
    if (!api) return;
    if (key === 'sidebar') api.openToolPanel('columns');
    if (key === 'find') setFindOpen(true);
    if (key === 'advancedFilter') api.showAdvancedFilterBuilder();
    if (key === 'expandAll') api.expandAll();
    if (key === 'collapseAll') api.collapseAll();
    if (key === 'floating') setFloatingFilters((v) => !v);
    if (key === 'pivot') {
      if (f.sideBar) api.openToolPanel('columns');
      api.setGridOption('rowGroupPanelShow', 'always');
      message.info(f.pivot ? 'ستون‌ها را به نوار «گروه‌بندی» بکشید یا از پنل کناری، حالت Pivot را روشن کنید' : 'ستون‌ها را به نوار «گروه‌بندی» بکشید');
    }
    if (key === 'autosize') api.autoSizeAllColumns();
    if (key === 'shortcuts') setShortcutsOpen(true);
    if (key === 'reset') restoreSettingsLayout();
  };

  // ---------- render ----------
  const noRowsParams = useMemo<NoRowsParams>(
    () => ({
      getState: () => ({ totalRows: grid.getRows().length, entityName, readOnly }),
      onAdd: () => setDrawer({ open: true, mode: 'create', row: createRow() }),
      onClearFilters: clearAllFilters,
    }),
    [grid, entityName, readOnly, createRow, clearAllFilters],
  );

  const showResults = !!externalRowFilter || status !== 'all' || !!search || columnFilterCount > 0 || sorts.length > 0;
  const pinnedBottom = useMemo(() => (readOnly || !f.addRow.inline || grouped ? [] : [{ id: ADD_ROW_ID } as T]), [readOnly, f.addRow.inline, grouped]);

  // Object and function props are memoised: AG Grid re-applies an option whenever its reference changes,
  // which (for sideBar) used to close the tool panel on every re-render — e.g. right after turning on Pivot.
  const sideBar = useMemo(() => (f.sideBar ? { toolPanels: ['columns', 'filters'], hiddenByDefault: false } : false), [f.sideBar]);
  const rowSelection = useMemo(
    () => (f.rowSelection.enabled ? ({ mode: 'multiRow', checkboxes: true, headerCheckbox: true, enableClickSelection: false, selectAll: 'filtered' } as const) : undefined),
    [f.rowSelection.enabled],
  );
  /** The first column holds everything per-row: drag handle, checkbox, then «کپی» and «حذف». */
  const actionCount = !readOnly && f.rowActions.enabled ? f.rowActions.items.length : 0;
  const firstColWidth = 52 + (!readOnly && f.rowDrag ? 26 : 0) + actionCount * 32;
  const selectionColumnDef = useMemo(
    () => ({
      width: firstColWidth,
      minWidth: firstColWidth,
      maxWidth: firstColWidth,
      pinned: 'right' as const,
      lockPinned: true,
      suppressHeaderMenuButton: true,
      rowDrag: !readOnly && f.rowDrag,
      cellRenderer: actionCount ? RowActionsInline : undefined,
      cellClass: 'mnl-first-cell',
      headerClass: 'mnl-first-cell',
    }),
    [firstColWidth, readOnly, f.rowDrag, actionCount],
  );
  const cellSelection = useMemo(() => (f.cellSelection ? (f.fillHandle && !readOnly ? { handle: { mode: 'fill' as const } } : true) : false), [f.cellSelection, f.fillHandle, readOnly]);
  const rowClassRules = useMemo(() => ({ 'row-new': (p: RowClassParams<T>) => !!p.data && p.node.rowPinned == null && !ctxRef.current.baseline.has(p.data.id) }), []);
  const getRowId = useCallback((p: { data: T }) => p.data.id, []);
  const isFullWidthRow = useCallback((p: IsFullWidthRowParams) => p.rowNode.rowPinned === 'bottom' && (p.rowNode.data as Row | undefined)?.id === ADD_ROW_ID, []);
  const rowDragText = useCallback(
    (p: { rowNodes?: IRowNode[]; rowNode?: IRowNode }) => (p.rowNodes && p.rowNodes.length > 1 ? `${toFaDigits(p.rowNodes.length)} ردیف` : titleOf(p.rowNode?.data as T)),
    [titleOf],
  );
  const overlaySelector = useCallback(
    (p: { overlayType: string }) =>
      p.overlayType === 'loading'
        ? { component: LoadingOverlay }
        : p.overlayType === 'noRows' || p.overlayType === 'noMatchingRows'
          ? { component: NoRowsOverlay, params: noRowsParams }
          : undefined,
    [noRowsParams],
  );
  const onFilterChanged = useCallback(() => {
    syncDerived();
    syncPagination();
  }, [syncDerived, syncPagination]);
  const onCellFocused = useCallback((e: { rowIndex: number | null; rowPinned?: string | null; column: unknown }) => {
    const col = e.column as { getColId?: () => string } | null;
    if (e.rowIndex !== null && !e.rowPinned && col?.getColId) lastCell.current = { rowIndex: e.rowIndex, colId: col.getColId() };
  }, []);
  const onSelectionChanged = useCallback((e: { api: GridApi<T> }) => setSelectedIds(e.api.getSelectedRows().map((r) => r.id)), []);

  /** In-memory cell notes (features.notes); like every other panel change they are gone after a reload. */
  const notesDataSource = useMemo(() => {
    if (!f.notes) return undefined;
    const store = new Map<string, Note>();
    const key = (p: { rowNode: IRowNode; column: { getColId: () => string } }) => `${p.rowNode.id}:${p.column.getColId()}`;
    return {
      getNote: (p: Parameters<NotesDataSource['getNote']>[0]) => store.get(key(p)),
      setNote: (p: Parameters<NotesDataSource['setNote']>[0]) => {
        if (p.note && p.note.text.trim()) store.set(key(p), p.note);
        else store.delete(key(p));
      },
    } satisfies NotesDataSource;
  }, [f.notes]);

  /**
   * Columns tool panel: right-click a column for «ثابت در راست / ثابت در چپ / آزاد».
   * The header column menu keeps AG Grid's own items.
   */
  const getColumnMenuItems = useCallback((p: GetColumnMenuItemsParams<T>) => {
    if (p.source !== 'columnsToolPanel' || !p.column) return p.defaultItems;
    const col = p.column;
    const pinned = col.getPinned();
    const pin = (side: 'left' | 'right' | null) => () => p.api.setColumnsPinned([col], side);
    return [
      { name: 'ثابت در راست', checked: pinned === 'right', action: pin('right') },
      { name: 'ثابت در چپ', checked: pinned === 'left', action: pin('left') },
      { name: 'آزاد (بدون ثابت)', checked: !pinned, action: pin(null) },
      'separator' as const,
      ...p.defaultItems,
    ];
  }, []);

  /** Marks pinned columns in the Columns tool panel list (the panel itself has no pinned indicator). */
  const markPinnedInPanel = useCallback(() => {
    window.requestAnimationFrame(() => {
      const api = apiRef.current;
      const root = containerRef.current;
      if (!api || !root) return;
      const pinnedByTitle = new Map<string, string>();
      for (const c of api.getColumns() ?? []) {
        const side = c.getPinned();
        if (side && c.getColDef().headerName) pinnedByTitle.set(c.getColDef().headerName!, String(side));
      }
      root.querySelectorAll<HTMLElement>('.ag-column-select-column').forEach((el) => {
        const title = el.querySelector('.ag-column-select-column-label')?.textContent?.trim() ?? '';
        const side = pinnedByTitle.get(title);
        el.classList.toggle('mnl-pinned-right', side === 'right');
        el.classList.toggle('mnl-pinned-left', side === 'left');
      });
    });
  }, []);

  /** The open tool panel gets a close button (the strip itself always stays visible). */
  const onToolPanelVisibleChanged = useCallback(() => {
    window.requestAnimationFrame(() => {
      const open = apiRef.current?.getOpenedToolPanel();
      setPanelHost(open ? (containerRef.current?.querySelector<HTMLElement>('.ag-side-bar .ag-tool-panel-wrapper:not(.ag-hidden)') ?? null) : null);
      markPinnedInPanel();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFindChanged = useCallback(() => {
    const api = apiRef.current;
    if (!api) return;
    setFindInfo({ total: api.findGetTotalMatches(), active: api.findGetActiveMatch()?.numOverall ?? 0 });
  }, []);

  const autoGroupColumnDef = useMemo(
    () => ({ headerName: 'گروه', minWidth: 220, pinned: 'right' as const, cellRendererParams: { suppressCount: true, innerRenderer: GroupLabel } }),
    [],
  );

  const detailParams = useMemo(
    () =>
      props.detail && {
        detailGridOptions: {
          columnDefs: props.detail.columnDefs,
          defaultColDef: { flex: 1, minWidth: 100, sortable: true },
          enableRtl: true,
          localeText: gridLocaleText,
          theme: detailTheme,
          headerHeight: 44,
        },
        getDetailRowData: (p: { data: T; successCallback: (rows: unknown[]) => void }) => p.successCallback(props.detail!.getRows(p.data)),
      },
    [props.detail, detailTheme],
  );

  return (
    <div
      ref={containerRef}
      className={`mnl-grid-shell${!readOnly && (grid.changes.total > 0 || grid.state.past.length > 0 || grid.state.future.length > 0) ? ' has-changes-bar' : ''}`}
    >
      <div className="mnl-card">
        {statusField && statusOptions && (
          <StatusTabs value={status} onChange={setStatus} options={statusOptions} counts={statusCounts} total={grid.state.rows.length} />
        )}
        {selectedIds.length > 0 && f.rowSelection.enabled ? (
          <BulkActionsBar
            count={selectedIds.length}
            total={pageInfo.rowCount}
            readOnly={readOnly}
            onSelectAll={(checked) => (checked ? apiRef.current?.selectAll('filtered') : apiRef.current?.deselectAll())}
            onDelete={f.rowSelection.bulkActions.includes('delete') ? () => removeIds(selectedIds) : undefined}
            onDuplicate={f.rowSelection.bulkActions.includes('duplicate') ? () => duplicate(grid.getRows().filter((r) => selectedIds.includes(r.id))) : undefined}
            statusOptions={statusOptions}
            onSetStatus={
              statusField && f.rowSelection.bulkActions.includes('setStatus')
                ? (value) => {
                    const rows = grid.getRows().filter((r) => selectedIds.includes(r.id));
                    const opt = statusOptions?.find((s) => s.value === value);
                    grid.updateCells(
                      rows.map((r) => ({ id: r.id, field: statusField, from: (r as Record<string, unknown>)[statusField], to: value })),
                      `تغییر وضعیت ${toFaDigits(rows.length)} ردیف به «${opt?.label ?? value}»`,
                    );
                  }
                : undefined
            }
          />
        ) : (
          <GridToolbar
            primaryAction={props.primaryAction}
            showSearch={f.search.enabled}
            showExport={f.export.enabled && f.export.formats.length > 0}
            search={search}
            onSearch={setSearch}
            placeholder={props.searchPlaceholder}
            exportItems={exportItems}
            onExport={onExport}
            moreItems={moreItems}
            onMore={onMore}
          />
        )}
        {showResults && (
          <FilterResults
            count={pageInfo.rowCount}
            status={status}
            statusOptions={statusOptions}
            onClearStatus={() => setStatus('all')}
            search={search}
            onClearSearch={() => setSearch('')}
            columnFilterCount={columnFilterCount}
            onClearColumnFilters={() => apiRef.current?.setFilterModel(null)}
            sorts={sorts}
            onClearSort={(colId) => apiRef.current?.applyColumnState({ state: [{ colId, sort: null }] })}
            onClearAll={clearAllFilters}
          />
        )}

        {findOpen && (
          <FindBar
            value={findValue}
            onChange={setFindValue}
            total={findInfo.total}
            active={findInfo.active}
            onNext={() => apiRef.current?.findNext()}
            onPrevious={() => apiRef.current?.findPrevious()}
            onClose={() => {
              setFindOpen(false);
              setFindValue('');
            }}
          />
        )}
        {rejected.length > 0 && (
          <Alert
            className="mnl-error-banner"
            type="warning"
            showIcon
            closable={{ onClose: () => setRejected([]) }}
            title={`${toFaDigits(rejected.length)} مورد از data-changes.json اعمال نشد`}
            description={
              <ul style={{ margin: 0, paddingInlineStart: 18 }}>
                {rejected.map((r, i) => (
                  <li key={i}>
                    <code>{r.kind}</code> «{r.id}»{r.field ? ` / ${r.field}` : ''}: {r.reason}
                  </li>
                ))}
              </ul>
            }
          />
        )}
        {loadError ? (
          <div className="mnl-grid" style={{ height: 420 }}>
            <EmptyContent
              title="بارگذاری ناموفق بود"
              description={loadError}
              action={
                <Button icon={<IconRefresh />} onClick={() => void load()}>
                  تلاش دوباره
                </Button>
              }
            />
          </div>
        ) : (
          <div className={`mnl-grid mnl-grid--fill${density === 'compact' ? ' compact' : ''}${dragLocked ? ' is-drag-locked' : ''}`}>
            <AgGridReact<T>
              theme={theme}
              enableRtl
              domLayout="normal"
              localeText={gridLocaleText}
              loading={loading}
              overlayComponentSelector={overlaySelector}
              rowData={grid.state.rows}
              getRowId={getRowId}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              context={ctxRef.current}
              readOnlyEdit
              onCellEditRequest={onCellEditRequest}
              onPasteStart={startBatch('چسباندن')}
              onPasteEnd={endBatch}
              onFillStart={startBatch('پر کردن خودکار')}
              onFillEnd={endBatch}
              onCellSelectionDeleteStart={startBatch('پاک کردن سلول‌ها')}
              onCellSelectionDeleteEnd={endBatch}
              onCutStart={startBatch('برش')}
              onCutEnd={endBatch}
              stopEditingWhenCellsLoseFocus
              enterNavigatesVerticallyAfterEdit
              onCellClicked={onCellClicked}
              onRowClicked={onRowActivate ? onRowClicked : undefined}
              onCellFocused={onCellFocused}
              onCellKeyDown={onCellKeyDown}
              rowSelection={rowSelection}
              selectionColumnDef={selectionColumnDef}
              onSelectionChanged={onSelectionChanged}
              cellSelection={cellSelection}
              suppressClipboardPaste={!f.clipboard || readOnly}
              suppressCutToClipboard={!f.clipboard || readOnly}
              suppressClipboardApi={!f.clipboard}
              onCellSelectionChanged={onCellSelectionChanged}
              rowDragMultiRow
              onRowDragMove={onRowDragMove}
              onRowDragEnd={onRowDragEnd}
              onRowDragLeave={clearDropIndicator}
              onRowDragCancel={clearDropIndicator}
              rowDragText={rowDragText}
              pinnedBottomRowData={pinnedBottom}
              isFullWidthRow={isFullWidthRow}
              fullWidthCellRenderer={AddRowRenderer}
              rowClassRules={rowClassRules}
              quickFilterText={normalizeDigits(search)}
              includeHiddenColumnsInQuickFilter
              isExternalFilterPresent={isExternalFilterPresent}
              doesExternalFilterPass={doesExternalFilterPass}
              pagination={f.pagination.enabled}
              paginationPageSize={pageSize}
              paginationPageSizeSelector={f.pagination.pageSizes}
              suppressPaginationPanel
              suppressMenuHide={false}
              onPaginationChanged={syncPagination}
              onModelUpdated={syncPagination}
              onFilterChanged={onFilterChanged}
              onSortChanged={syncDerived}
              onColumnRowGroupChanged={syncDerived}
              onColumnPivotModeChanged={syncDerived}
              onColumnValueChanged={syncDerived}
              onColumnPivotChanged={syncDerived}
              onToolPanelVisibleChanged={onToolPanelVisibleChanged}
              findSearchValue={f.find && findOpen ? normalizeDigits(findValue) : undefined}
              onFindChanged={onFindChanged}
              enableAdvancedFilter={f.advancedFilter}
              notesDataSource={notesDataSource}
              groupDisplayType="singleColumn"
              autoGroupColumnDef={autoGroupColumnDef}
              suppressAggFuncInHeader
              onGridReady={onGridReady}
              sideBar={sideBar}
              rowGroupPanelShow="onlyWhenGrouping"
              suppressDragLeaveHidesColumns
              getContextMenuItems={getContextMenuItems}
              getColumnMenuItems={getColumnMenuItems}
              onColumnPinned={markPinnedInPanel}
              onDisplayedColumnsChanged={markPinnedInPanel}
              suppressContextMenu={!f.contextMenu}
              enableCharts={f.cellSelection}
              tooltipShowDelay={300}
              tooltipHideDelay={4000}
              popupParent={document.body}
              animateRows
              cellFlashDuration={700}
              cellFadeDuration={900}
              masterDetail={!!props.detail}
              detailRowHeight={props.detail?.height ?? 240}
              detailCellRendererParams={detailParams}
              undoRedoCellEditing={false}
            />
          </div>
        )}

        <GridFooter
          showDensity={f.density}
          showPager={f.pagination.enabled}
          pageSizes={f.pagination.pageSizes}
          dense={density === 'compact'}
          onDenseChange={(v) => setDensity(v ? 'compact' : 'comfortable')}
          pageSize={pageSize}
          onPageSizeChange={(n) => setPageSize(n)}
          page={pageInfo.page}
          totalPages={pageInfo.totalPages}
          rowCount={pageInfo.rowCount}
          onPage={(p) => apiRef.current?.paginationGoToPage(p)}
          rangeStats={rangeStats}
        />
      </div>

      {!readOnly && (
        <ChangesBar
          showUndo={f.undoRedo.enabled}
          showSubmit={f.submit.enabled}
          total={grid.changes.total}
          errorCount={grid.errorCount}
          past={grid.state.past}
          future={grid.state.future}
          saving={saving}
          onUndo={doUndo}
          onRedo={doRedo}
          onJump={grid.jump}
          onDiscard={() => {
            const n = grid.changes.total;
            grid.discardAll();
            toastWithUndo(`${toFaDigits(n)} تغییر لغو شد`, grid.lastCommand());
          }}
          onSubmit={openReview}
        />
      )}

      <RowFormDrawer<T>
        open={drawer.open}
        mode={drawer.mode}
        entityName={entityName}
        initial={drawer.row}
        fields={props.formFields}
        schema={schema}
        onClose={() => setDrawer((d) => ({ ...d, open: false }))}
        onSubmit={(values) => {
          if (drawer.mode === 'create') {
            grid.addRows([values], 0, `افزودن «${titleOf(values)}»`);
            clearAllFilters();
            window.setTimeout(() => apiRef.current?.paginationGoToPage(0), 30);
            reveal([values.id]);
            message.success(`«${titleOf(values)}» به جدول اضافه شد`);
          } else if (drawer.row) {
            const changes = diffFields(drawer.row, values).map((f) => ({ id: values.id, field: f.field, from: f.from, to: f.to }));
            grid.updateCells(changes, `ویرایش «${titleOf(values)}» در فرم`);
            reveal([values.id], changes.map((c) => c.field));
          }
          setDrawer((d) => ({ ...d, open: false }));
        }}
      />

      <ReviewChangesModal<T>
        open={reviewOpen}
        changes={grid.changes}
        rows={[...grid.state.rows, ...grid.changes.removed]}
        errors={grid.blockingErrors}
        saving={saving}
        serverMessage={serverMessage}
        rowTitle={titleOf}
        fieldLabels={fieldLabels}
        formatValue={props.formatValue}
        onClose={() => setReviewOpen(false)}
        onConfirm={() => void submit()}
        onGoToError={goToError}
        afterClose={runPendingFocus}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      {panelHost &&
        createPortal(
          <button type="button" className="mnl-panel-close" onClick={() => apiRef.current?.closeToolPanel()} aria-label="بستن پنل" title="بستن پنل">
            <IconClose />
          </button>,
          panelHost,
        )}
    </div>
  );
}
