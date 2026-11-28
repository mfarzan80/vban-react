import type { ColDef } from 'ag-grid-community';
import type { ReactNode, Ref } from 'react';
import type { LabelColor } from '../../components/Label';
import type { Row } from './state/commands';
import type { ChangesDocument, GridFeatures, UserSettings } from './config/types';
import type { FieldErrors } from './state/gridStore';
import type { Schema } from './state/validation';
import type { EditorOption } from './editors/editors';

export type { EditorOption };

export interface StatusOption {
  value: string;
  label: string;
  color: LabelColor;
}

export type FormFieldType = 'text' | 'textarea' | 'number' | 'select' | 'tags' | 'date' | 'switch' | 'rating';

export interface FormFieldDef {
  field: string;
  label: string;
  type: FormFieldType;
  options?: EditorOption[];
  suffix?: string;
  placeholder?: string;
  /** Spans both columns of the drawer form. */
  wide?: boolean;
  help?: string;
}

export type SaveResult<T> = { ok: true; rows: T[] } | { ok: false; message: string; errors: FieldErrors };

export interface RowMenuActions<T> {
  editInForm: (row: T) => void;
  duplicate: (row: T) => void;
  insert: (row: T, where: 'above' | 'below') => void;
  remove: (row: T) => void;
}

/** Live view of grid state handed to renderers and class rules through AG Grid's `context`. */
export interface GridContext<T extends Row = Row> {
  baseline: Map<string, T>;
  errors: FieldErrors;
  readOnly: boolean;
  density: 'comfortable' | 'compact';
  actions: RowMenuActions<T>;
  /** Row menu entries enabled in the config (features.rowActions.items). */
  rowActionItems: string[];
  update: (row: T, field: string, value: unknown) => void;
  addBlankRow: () => void;
}

export interface EditableDataGridProps<T extends Row> {
  gridId: string;
  entityName: string;
  searchPlaceholder: string;
  loadRows: () => Promise<T[]>;
  /** Receives the pending changes in the data-changes.json format. */
  saveRows: (changes: ChangesDocument, rows: T[]) => Promise<SaveResult<T>>;
  columnDefs: ColDef<T>[];
  schema: Schema<T>;
  createRow: () => T;
  duplicateRow: (row: T, existing: T[]) => T;
  rowTitle: (row: T) => string;
  fieldLabels: Record<string, string>;
  formatValue: (field: string, value: unknown) => ReactNode;
  formFields: FormFieldDef[];
  statusField?: string;
  statusOptions?: StatusOption[];
  /** Columns AG Grid should open for the master/detail view. */
  detail?: { columnDefs: ColDef[]; getRows: (row: T) => unknown[]; height?: number };
  /** `mode: "view"` in the config. */
  readOnly?: boolean;
  features: GridFeatures;
  /** user-settings.json, applied once when the grid starts. */
  initialSettings?: UserSettings;
  /** data-changes.json, applied on top of the loaded rows as pending changes. */
  initialChanges?: ChangesDocument;
  /** An active filter managed by the parent and combined with the grid's filters. */
  externalRowFilter?: { matches: (row: T) => boolean; onClear: () => void };
  /** Called when a data row is clicked or activated with Enter in view mode. */
  onRowActivate?: (row: T) => void;
  /** Main call-to-action rendered at the start of the toolbar (e.g. "افزودن محصول"). */
  primaryAction?: ReactNode;
  /** Imperative access for page-level actions such as the header's "add" button. */
  handleRef?: Ref<EditableGridHandle>;
}

export interface EditableGridHandle {
  openCreate: () => void;
}
