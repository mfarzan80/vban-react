import type { DataRow, DocumentIssue, GridDocuments } from '@vben/data-grid';
import type { IsoRange } from '../shared/jalali-dates';

import { FILES, loadGridDocuments, validateJsonDocument } from '@vben/data-grid';

import { isDatePickerFormat, parseWorkDate } from '../shared/jalali-dates';
import widgetSchema from './widget.schema.json';

interface DateGridConfig {
  description?: string;
  gridSettings: unknown;
  modal: {
    closeText: string;
    columns: number;
    emptyText: string;
    fields: string[];
    title: string;
    width: number;
  };
  rangePicker: {
    allowClear: boolean;
    field: string;
    format: string;
    initialRange: IsoRange | null;
    label: string;
    placeholder: [string, string];
    size: 'large' | 'middle' | 'small';
  };
  title?: string;
}

type DateGridLoadResult =
  | { config: DateGridConfig; grid: GridDocuments; ok: true; warnings: DocumentIssue[] }
  | { errors: DocumentIssue[]; ok: false };

interface FileNames {
  grid: string;
  widget: string;
}

const defaultFiles: FileNames = { grid: FILES.config, widget: 'widget.config.json' };

/**
 * Validates widget.config.json + grid.config.json of a date-grid widget and the rows it shows.
 * Issues carry the file and JSON path of the faulty property.
 */
function loadDateGrid(rows: DataRow[], input: unknown, gridInput: unknown, files: FileNames = defaultFiles): DateGridLoadResult {
  const widgetIssue = (path: string, message: string): DocumentIssue => ({ file: files.widget, message, path });
  const renameFile = (issue: DocumentIssue): DocumentIssue => {
    if (issue.file === FILES.settings) {
      return widgetIssue(issue.path === '(ریشه)' ? 'gridSettings' : `gridSettings.${issue.path}`, issue.message);
    }
    return issue.file === FILES.config ? { ...issue, file: files.grid } : issue;
  };

  const errors = validateJsonDocument(files.widget, widgetSchema, input);
  if (errors.length > 0) return { errors, ok: false };

  const config = input as DateGridConfig;
  const grid = loadGridDocuments({ changes: {}, config: gridInput, data: { rows }, settings: config.gridSettings });
  if (!grid.ok) return { errors: grid.errors.map(renameFile), ok: false };

  const { columns, mode } = grid.docs.config;
  if (mode !== 'view') errors.push({ file: files.grid, message: 'حالت گرید ویجت باید view باشد', path: 'mode' });
  if (!columns.some((column) => column.field === config.rangePicker.field && column.type === 'date')) {
    errors.push(widgetIssue('rangePicker.field', 'نام یکی از ستون‌های تاریخ گرید را وارد کنید'));
  }
  if (!isDatePickerFormat(config.rangePicker.format)) {
    errors.push(widgetIssue('rangePicker.format', 'قالب باید سال چهاررقمی، ماه و روز معتبر داشته باشد'));
  }
  const initialRange = config.rangePicker.initialRange;
  if (initialRange) {
    const [start, end] = initialRange;
    initialRange.forEach((date, index) => {
      if (!parseWorkDate(date)) errors.push(widgetIssue(`rangePicker.initialRange.${index}`, 'تاریخ میلادی معتبر نیست'));
    });
    if (start > end) errors.push(widgetIssue('rangePicker.initialRange', 'تاریخ آغاز باید پیش از تاریخ پایان یا برابر آن باشد'));
  }
  config.modal.fields.forEach((field, index) => {
    if (!columns.some((column) => column.field === field)) {
      errors.push(widgetIssue(`modal.fields.${index}`, `ستون «${field}» در کانفیگ گرید وجود ندارد`));
    }
  });

  if (errors.length > 0) return { errors, ok: false };
  return { config, grid: grid.docs, ok: true, warnings: grid.warnings.map(renameFile) };
}

export { loadDateGrid };
export type { DateGridConfig, DateGridLoadResult };
