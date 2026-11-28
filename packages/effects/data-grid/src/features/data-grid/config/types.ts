/**
 * TypeScript shapes of the four JSON documents that drive a grid.
 * The JSON Schemas in src/grid-json/schemas mirror these types; docs/*.md describe every field.
 */
import type { LabelColor } from '../../../components/Label';

export type GridMode = 'edit' | 'view';
export type ColumnType = 'text' | 'longText' | 'number' | 'currency' | 'select' | 'tags' | 'date' | 'boolean' | 'rating';
export type RendererName = 'text' | 'product' | 'label' | 'stock' | 'currency' | 'salePrice' | 'tags' | 'rating' | 'switch' | 'date' | 'number';
export type EditorName = 'text' | 'longText' | 'number' | 'select' | 'tags' | 'date' | 'none';
export type FilterName = 'text' | 'number' | 'date' | 'set' | 'multi' | 'none';
export type PinSide = 'left' | 'right';

export interface OptionItem {
  value: string;
  label: string;
  /** Label colour (palette name) or a hex colour for thumbnails. */
  color?: LabelColor | string;
  /** Icon name from the renderer icon set (see docs/grid-config.md). */
  icon?: string;
  /** Short code, e.g. used as the SKU prefix when duplicating. */
  code?: string;
}

export interface ColumnValidation {
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  integer?: boolean;
  /** Regular expression source, without slashes. */
  pattern?: string;
  /** The value must be strictly less than another field of the same row. */
  lessThanField?: string;
  /** Checked by the (mock) server on submit: no two rows may share this value. */
  unique?: boolean;
  /** Custom message per rule name (required, min, max, minLength, maxLength, integer, pattern, lessThanField, unique). */
  messages?: Partial<Record<string, string>>;
}

export interface ColumnConfig {
  field: string;
  header: string;
  type: ColumnType;
  editable?: boolean;
  /** Name of a list in `options`. Required for select and tags columns. */
  options?: string | null;
  renderer?: RendererName | null;
  editor?: EditorName | null;
  width?: number | null;
  minWidth?: number | null;
  flex?: number | null;
  hidden?: boolean;
  pinned?: PinSide | null;
  sortable?: boolean;
  filter?: FilterName | null;
  resizable?: boolean;
  /** Open the editor on the first click (dropdown-like columns). */
  clickToEdit?: boolean | null;
  /** Text shown after the value in editors and forms, e.g. "تومان". */
  suffix?: string | null;
  /** Normalise typed/pasted text. */
  transform?: 'uppercase' | 'lowercase' | 'trim' | null;
  /** Extra options for the "product" renderer. */
  rendererParams?: { subtitleFields?: string[]; thumbnailFrom?: string; placeholder?: string } | null;
  validation?: ColumnValidation;
  form?: { show?: boolean; wide?: boolean; placeholder?: string | null; help?: string | null };
  export?: boolean;
  /** Aggregation shown on group rows and used as the default value in pivot mode. */
  aggFunc?: AggFuncName | null;
}

export type AggFuncName = 'sum' | 'avg' | 'min' | 'max' | 'count';

export interface DetailColumnConfig {
  field: string;
  header: string;
  type?: 'text' | 'number' | 'currency';
  ltr?: boolean;
}

export interface GridFeatures {
  statusTabs: { enabled: boolean; field: string; options: string };
  search: { enabled: boolean; placeholder: string; fields: string[] };
  export: { enabled: boolean; formats: ('xlsx' | 'csv' | 'pdf')[] };
  /** Print the grid (browser print dialog with a print-friendly layout). */
  print: boolean;
  /** Find-in-cells bar that highlights matches and steps through them. */
  find: boolean;
  /** Advanced filter builder (replaces the per-column filters while enabled). */
  advancedFilter: boolean;
  /** Cell notes (comments on a single cell); kept in memory until reload. */
  notes: boolean;
  /** Checkbox column + bulk bar. `duplicate` is shown to users as «کپی». */
  rowSelection: { enabled: boolean; bulkActions: ('setStatus' | 'duplicate' | 'delete')[] };
  /** Icon buttons in the first column, next to the checkbox and drag handle. */
  rowActions: { enabled: boolean; items: ('duplicate' | 'delete')[] };
  addRow: { inline: boolean; form: boolean };
  rowDrag: boolean;
  undoRedo: { enabled: boolean; limit: number };
  submit: { enabled: boolean; review: boolean };
  contextMenu: boolean;
  columnMenu: boolean;
  cellSelection: boolean;
  fillHandle: boolean;
  clipboard: boolean;
  sideBar: boolean;
  grouping: boolean;
  pivot: boolean;
  floatingFilters: boolean;
  masterDetail: { enabled: boolean; rowsField: string; height: number; columns: DetailColumnConfig[] };
  pagination: { enabled: boolean; pageSizes: number[] };
  density: boolean;
  rangeStats: boolean;
  shortcuts: boolean;
}

export interface GridConfig {
  $schema?: string;
  id: string;
  mode: GridMode;
  entity: { name: string; idField: string; titleField: string };
  /** `title` becomes the browser tab title; the primary action is the "add" button in the toolbar. */
  page: { title: string; primaryAction: { visible: boolean; label: string } };
  /** Resolved from `mode` + the optional overrides in the JSON (see presets.ts). */
  features: GridFeatures;
  options: Record<string, OptionItem[]>;
  columns: ColumnConfig[];
  newRow: { defaults: Record<string, unknown> };
  duplicate: { titleSuffix: string; regenerateUnique: string[] };
}

export type DataRow = Record<string, unknown> & { id: string };

export interface GridData {
  $schema?: string;
  rows: DataRow[];
}

export interface UserSettings {
  $schema?: string;
  columns?: { field: string; visible?: boolean; pinned?: PinSide | null; width?: number | null }[];
  sort?: { field: string; direction: 'asc' | 'desc' }[];
  filters?: {
    status?: string;
    search?: string;
    /** AG Grid filter model, keyed by field. */
    columns?: Record<string, unknown>;
  };
  grouping?: { rowGroups?: string[]; pivotMode?: boolean };
  view?: {
    density?: 'comfortable' | 'compact';
    pageSize?: number;
    page?: number;
    floatingFilters?: boolean;
    sideBar?: 'columns' | 'filters' | null;
  };
}

export type Anchor = { after: string | null } | { position: 'start' | 'end' };

export interface ChangesDocument {
  $schema?: string;
  added?: ({ row: DataRow } & Partial<{ after: string | null; position: 'start' | 'end' }>)[];
  updated?: { id: string; fields: Record<string, { from?: unknown; to: unknown }> }[];
  removed?: { id: string }[];
  moved?: { id: string; after: string | null }[];
}

export interface GridDocuments {
  config: GridConfig;
  data: GridData;
  settings: UserSettings;
  changes: ChangesDocument;
}
