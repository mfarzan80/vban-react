import type { ColDef, ValueParserParams } from 'ag-grid-community';
import type { LabelColor } from '../../../components/Label';
import { palettes } from '../../../theme/tokens';
import { formatDate, formatNumber, formatPrice, normalizeDigits, parseNumber, toFaDigits, valuesEqual } from '../../../utils/format';
import {
  DateEditor,
  LongTextEditor,
  NumberEditor,
  SelectEditor,
  suppressDropdownKeys,
  suppressEnterForNewline,
  TagsEditor,
  TextEditor,
  type EditorOption,
} from '../editors/editors';
import type { Rule, Schema } from '../state/validation';
import type { FormFieldDef, StatusOption } from '../types';
import { RENDERERS, type RendererParams } from './renderers';
import type { ColumnConfig, ColumnType, DataRow, EditorName, FilterName, GridConfig, OptionItem, RendererName } from './types';

/** Defaults per column type; any of them can be overridden per column in grid.config.json. */
const TYPE_DEFAULTS: Record<ColumnType, { renderer: RendererName; editor: EditorName; filter: FilterName; clickToEdit: boolean }> = {
  text: { renderer: 'text', editor: 'text', filter: 'text', clickToEdit: false },
  longText: { renderer: 'text', editor: 'longText', filter: 'text', clickToEdit: false },
  number: { renderer: 'number', editor: 'number', filter: 'number', clickToEdit: false },
  currency: { renderer: 'currency', editor: 'number', filter: 'number', clickToEdit: false },
  select: { renderer: 'text', editor: 'select', filter: 'set', clickToEdit: true },
  tags: { renderer: 'tags', editor: 'tags', filter: 'set', clickToEdit: true },
  date: { renderer: 'date', editor: 'date', filter: 'date', clickToEdit: true },
  boolean: { renderer: 'switch', editor: 'none', filter: 'set', clickToEdit: false },
  rating: { renderer: 'rating', editor: 'none', filter: 'number', clickToEdit: false },
};

const FILTERS: Record<FilterName, string | boolean> = {
  text: 'agTextColumnFilter',
  number: 'agNumberColumnFilter',
  date: 'agDateColumnFilter',
  set: 'agSetColumnFilter',
  multi: 'agMultiColumnFilter',
  none: false,
};

/** AG Grid's avg/count aggregations return `{ value, ... }` objects; renderers and formatters want the number. */
export const unwrapAgg = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) && 'value' in v ? (v as { value: unknown }).value : v);

const isoDateComparator = (filterDate: Date, cell: string | null) => {
  if (!cell) return -1;
  const d = new Date(`${cell.slice(0, 10)}T00:00:00`);
  const f = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate());
  return d < f ? -1 : d > f ? 1 : 0;
};

const toEditorOptions = (opts: OptionItem[] = []): EditorOption[] =>
  opts.map((o) => ({ value: o.value, label: o.label, color: o.color && (o.color === 'default' || o.color in palettes) ? (o.color as LabelColor) : undefined }));

export const resolved = (col: ColumnConfig) => {
  const d = TYPE_DEFAULTS[col.type];
  return {
    renderer: col.renderer ?? d.renderer,
    editor: col.editor ?? d.editor,
    filter: col.filter ?? d.filter,
    clickToEdit: col.clickToEdit ?? d.clickToEdit,
  };
};

function transformValue(col: ColumnConfig, v: unknown) {
  if (typeof v !== 'string') return v;
  if (col.transform === 'uppercase') return normalizeDigits(v).toUpperCase();
  if (col.transform === 'lowercase') return v.toLowerCase();
  if (col.transform === 'trim') return v.trim();
  return v;
}

export interface BuiltGrid {
  columnDefs: ColDef<DataRow>[];
  schema: Schema<DataRow>;
  formFields: FormFieldDef[];
  statusField?: string;
  statusOptions?: StatusOption[];
  fieldLabels: Record<string, string>;
  formatValue: (field: string, value: unknown) => string;
  rowTitle: (row: DataRow) => string;
  createRow: () => DataRow;
  duplicateRow: (row: DataRow, existing: DataRow[]) => DataRow;
  uniqueFields: { field: string; message: string }[];
  detail?: { columnDefs: ColDef[]; getRows: (row: DataRow) => unknown[]; height: number };
}

const shortId = () => Math.random().toString(36).slice(2, 10);
const todayIso = () => new Date().toISOString().slice(0, 10);

export function buildGrid(config: GridConfig): BuiltGrid {
  const editMode = config.mode === 'edit';
  const optionsOf = (col?: ColumnConfig) => (col?.options ? config.options[col.options] : undefined);
  const optionsByField = Object.fromEntries(config.columns.map((c) => [c.field, optionsOf(c)]));
  const colByField = new Map(config.columns.map((c) => [c.field, c]));

  const formatValue = (field: string, raw: unknown): string => {
    const value = unwrapAgg(raw);
    if (value === null || value === undefined || value === '') return '';
    const col = colByField.get(field);
    if (!col) return Array.isArray(value) ? value.join('، ') : String(value);
    const opts = optionsOf(col);
    switch (col.type) {
      case 'currency':
        return col.suffix ? `${formatNumber(value as number)} ${col.suffix}` : formatNumber(value as number);
      case 'number':
        return formatNumber(value as number);
      case 'select':
        return opts?.find((o) => o.value === value)?.label ?? String(value);
      case 'tags':
        return (value as string[]).map((t) => opts?.find((o) => o.value === t)?.label ?? t).join('، ');
      case 'date':
        return formatDate(value as string);
      case 'boolean':
        return value ? 'بله' : 'خیر';
      case 'rating':
        return toFaDigits(String(value));
      default:
        return String(value);
    }
  };

  const columnDefs: ColDef<DataRow>[] = config.columns.map((col, index) => {
    const r = resolved(col);
    const opts = optionsOf(col);
    const editable = editMode && col.editable !== false && !!col.editable;
    const integer = !!col.validation?.integer;
    const params: RendererParams = {
      field: col.field,
      options: opts,
      optionsByField,
      editable,
      suffix: col.suffix,
      compareField: col.validation?.lessThanField,
      ...(col.rendererParams ?? {}),
    };
    const renderer = r.renderer === 'text' && col.type === 'select' && opts?.some((o) => o.color && o.color in palettes) ? RENDERERS.label : RENDERERS[r.renderer];
    const withExpander = index === 0 && config.features.masterDetail.enabled;

    const def: ColDef<DataRow> = {
      field: col.field,
      headerName: col.header,
      editable: editable && r.editor !== 'none',
      hide: !!col.hidden,
      pinned: col.pinned ?? undefined,
      sortable: col.sortable ?? true,
      resizable: col.resizable ?? true,
      filter: FILTERS[r.filter],
      ...(col.width ? { width: col.width } : {}),
      ...(col.minWidth ? { minWidth: col.minWidth } : {}),
      ...(col.flex ? { flex: col.flex } : {}),
      cellRenderer: withExpander ? 'agGroupCellRenderer' : renderer,
      cellRendererParams: withExpander ? { innerRenderer: renderer, innerRendererParams: params, suppressCount: true, ...params } : params,
      context: { clickToEdit: r.clickToEdit },
      valueFormatter: (p) => formatValue(col.field, p.value),
      suppressColumnsToolPanel: false,
      enableRowGroup: config.features.grouping,
      enablePivot: config.features.pivot,
      enableValue: (config.features.pivot || config.features.grouping) && (col.type === 'number' || col.type === 'currency' || col.type === 'rating'),
      ...(col.aggFunc ? { aggFunc: col.aggFunc, defaultAggFunc: col.aggFunc } : {}),
    };

    const searchFields = config.features.search.fields;
    if (searchFields.length && !searchFields.includes(col.field)) def.getQuickFilterText = () => '';
    else def.getQuickFilterText = (p) => formatValue(col.field, p.value);

    if (col.type === 'number' || col.type === 'currency' || col.type === 'rating') {
      def.valueParser = (p: ValueParserParams<DataRow>) => parseNumber(p.newValue);
      def.cellDataType = 'number';
    }
    if (col.transform) def.valueParser = (p: ValueParserParams<DataRow>) => transformValue(col, p.newValue);
    if (col.type === 'boolean') {
      def.cellDataType = 'boolean';
      def.filterParams = { valueFormatter: (p: { value: unknown }) => (p.value ? 'بله' : 'خیر') };
    }
    if (col.type === 'select') {
      def.valueParser = (p) => opts?.find((o) => o.label === p.newValue || o.value === p.newValue)?.value ?? p.oldValue;
      if (r.filter === 'set') def.filterParams = { valueFormatter: (p: { value: unknown }) => formatValue(col.field, p.value) };
    }
    if (col.type === 'tags') {
      def.valueParser = (p) =>
        typeof p.newValue === 'string'
          ? p.newValue
              .split(/[،,]/)
              .map((s: string) => s.trim())
              .filter(Boolean)
          : p.newValue;
      def.equals = (a, b) => valuesEqual(a, b);
    }
    if (col.type === 'date') {
      def.cellDataType = 'dateString';
      def.filterParams = { comparator: isoDateComparator };
    }
    if (col.type === 'longText') def.tooltipField = col.field;
    if (col.transform === 'uppercase' || col.field === 'sku') def.cellStyle = { direction: 'ltr', justifyContent: 'flex-end', fontVariantNumeric: 'tabular-nums' };

    switch (r.editor) {
      case 'text':
        def.cellEditor = TextEditor;
        break;
      case 'longText':
        Object.assign(def, { cellEditor: LongTextEditor, cellEditorPopup: true, suppressKeyboardEvent: suppressEnterForNewline });
        break;
      case 'number':
        Object.assign(def, { cellEditor: NumberEditor, cellEditorParams: { suffix: col.suffix ?? undefined, integer } });
        break;
      case 'select':
        Object.assign(def, {
          cellEditor: SelectEditor,
          cellEditorParams: { options: toEditorOptions(opts), allowClear: !col.validation?.required },
          cellEditorPopup: true,
          suppressKeyboardEvent: suppressDropdownKeys,
        });
        break;
      case 'tags':
        Object.assign(def, { cellEditor: TagsEditor, cellEditorParams: { options: (opts ?? []).map((o) => o.value) }, cellEditorPopup: true });
        break;
      case 'date':
        Object.assign(def, { cellEditor: DateEditor, cellEditorPopup: true, suppressKeyboardEvent: suppressDropdownKeys });
        break;
    }
    return def;
  });

  // Validation rules, one Rule per constraint so each can carry its own message.
  const schema: Schema<DataRow> = {};
  for (const col of config.columns) {
    const v = col.validation;
    if (!v) continue;
    const m = v.messages ?? {};
    const rules: Rule<DataRow>[] = [];
    if (v.required) rules.push({ required: true, message: m.required });
    if (v.minLength !== undefined) rules.push({ minLength: v.minLength, message: m.minLength });
    if (v.maxLength !== undefined) rules.push({ maxLength: v.maxLength, message: m.maxLength });
    if (v.integer) rules.push({ integer: true, message: m.integer });
    if (v.min !== undefined) rules.push({ min: v.min, message: m.min });
    if (v.max !== undefined) rules.push({ max: v.max, message: m.max });
    if (v.pattern) rules.push({ pattern: new RegExp(v.pattern), message: m.pattern });
    if (v.lessThanField) {
      const other = v.lessThanField;
      const otherHeader = colByField.get(other)?.header ?? other;
      rules.push({
        validator: (value, row) =>
          typeof value === 'number' && typeof row[other] === 'number' && value >= (row[other] as number) ? (m.lessThanField ?? `باید کمتر از «${otherHeader}» باشد`) : null,
      });
    }
    if (rules.length) schema[col.field] = rules;
  }

  const formFields: FormFieldDef[] = config.columns
    .filter((c) => c.form?.show !== false && (c.editable || c.form?.show))
    .map((c) => ({
      field: c.field,
      label: c.header,
      type: (
        { text: 'text', longText: 'textarea', number: 'number', currency: 'number', select: 'select', tags: 'tags', date: 'date', boolean: 'switch', rating: 'rating' } as const
      )[c.type],
      options: c.type === 'tags' ? (optionsOf(c) ?? []).map((o) => ({ value: o.value, label: o.label })) : toEditorOptions(optionsOf(c)),
      suffix: c.suffix ?? undefined,
      placeholder: c.form?.placeholder ?? undefined,
      help: c.form?.help ?? undefined,
      wide: c.form?.wide,
    }));

  const st = config.features.statusTabs;
  const statusOptions = st.enabled
    ? config.options[st.options].map((o) => ({ value: o.value, label: o.label, color: (o.color && (o.color === 'default' || o.color in palettes) ? o.color : 'default') as LabelColor }))
    : undefined;

  const titleField = config.entity.titleField;
  const createRow = (): DataRow => {
    const defaults = Object.fromEntries(Object.entries(config.newRow.defaults).map(([k, v]) => [k, v === '$today' ? todayIso() : structuredClone(v)]));
    return { ...defaults, id: `new-${shortId()}` };
  };

  const uniqueFields = config.columns
    .filter((c) => c.validation?.unique)
    .map((c) => ({ field: c.field, message: c.validation?.messages?.unique ?? `این مقدار «${c.header}» تکراری است` }));

  const duplicateRow = (row: DataRow, existing: DataRow[]): DataRow => {
    const id = `new-${shortId()}`;
    const copy: DataRow = { ...structuredClone(row), id };
    if (typeof copy[titleField] === 'string') copy[titleField] = `${copy[titleField]}${config.duplicate.titleSuffix}`;
    if ('createdAt' in copy) copy.createdAt = todayIso();
    for (const field of config.duplicate.regenerateUnique) {
      const value = String(row[field] ?? '');
      const used = new Set(existing.map((r) => String(r[field] ?? '')));
      const prefix = value.match(/^([A-Z]+)-\d+$/)?.[1];
      let next = value;
      for (let i = 0; i < 50 && used.has(next); i++) next = prefix ? `${prefix}-${1000 + Math.floor(Math.random() * 9000)}` : `${value}-${i + 2}`;
      copy[field] = next;
    }
    for (const [k, v] of Object.entries(copy)) {
      if (Array.isArray(v) && v.every((x) => x && typeof x === 'object' && 'id' in x)) copy[k] = v.map((x, i) => ({ ...x, id: `${id}-${i + 1}` }));
    }
    return copy;
  };

  const md = config.features.masterDetail;
  const detail = md.enabled
    ? {
        height: md.height,
        getRows: (row: DataRow) => (Array.isArray(row[md.rowsField]) ? (row[md.rowsField] as unknown[]) : []),
        columnDefs: md.columns.map(
          (c): ColDef => ({
            field: c.field,
            headerName: c.header,
            ...(c.ltr ? { cellStyle: { direction: 'ltr', justifyContent: 'flex-end' } } : {}),
            ...(c.type === 'currency' ? { valueFormatter: (p) => formatPrice(p.value) } : c.type === 'number' ? { valueFormatter: (p) => formatNumber(p.value) } : {}),
          }),
        ),
      }
    : undefined;

  return {
    columnDefs,
    schema,
    formFields,
    statusField: st.enabled ? st.field : undefined,
    statusOptions,
    fieldLabels: Object.fromEntries(config.columns.map((c) => [c.field, c.header])),
    formatValue,
    rowTitle: (row) => String(row[titleField] ?? ''),
    createRow,
    duplicateRow,
    uniqueFields,
    detail,
  };
}
