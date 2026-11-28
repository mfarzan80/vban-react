import type { DocumentIssue } from '@vben/data-grid';

import type { IsoRange } from '../shared/jalali-dates';
import type { Aggregate, GroupBy } from './aggregate';

import { validateJsonDocument } from '@vben/data-grid';

import { isDatePickerFormat, parseWorkDate } from '../shared/jalali-dates';
import chartSchema from './chart.schema.json';

type ChartType = 'area' | 'bar' | 'line' | 'pie';

interface DateChartConfig {
  chart: { colors?: string[]; legend?: boolean; smooth?: boolean; stack?: boolean; type: ChartType };
  dateField: string;
  description?: string;
  groupBy: GroupBy;
  groupByOptions?: GroupBy[];
  rangePicker: {
    allowClear: boolean;
    format: string;
    initialRange: IsoRange | null;
    label: string;
    placeholder: [string, string];
    size: 'large' | 'middle' | 'small';
  };
  series?: { aggregate: Aggregate; color?: string; field?: string; label: string; type?: Exclude<ChartType, 'pie'> }[];
  splitBy?: { aggregate: Aggregate; field: string; labels?: Record<string, string>; valueField?: string };
  summary?: { enabled: boolean; items: { aggregate: Aggregate; field?: string; label: string; suffix?: string }[] };
  title?: string;
}

type DateChartLoadResult = { config: DateChartConfig; ok: true } | { errors: DocumentIssue[]; ok: false };

/** Validates chart.config.json against its schema and against the dataset's fields. */
function loadDateChart(rows: Record<string, unknown>[], input: unknown, file = 'chart.config.json'): DateChartLoadResult {
  const errors = validateJsonDocument(file, chartSchema, input);
  if (errors.length > 0) return { errors, ok: false };
  const config = input as DateChartConfig;
  const issue = (path: string, message: string) => errors.push({ file, message, path });
  const fields = new Set(rows.flatMap((row) => Object.keys(row)));
  const checkField = (field: string | undefined, path: string, numeric: boolean) => {
    if (field === undefined || rows.length === 0) return;
    if (!fields.has(field)) issue(path, `فیلد «${field}» در داده‌ها وجود ندارد`);
    else if (numeric && !rows.some((row) => typeof row[field] === 'number')) issue(path, `فیلد «${field}» عددی نیست`);
  };

  checkField(config.dateField, 'dateField', false);
  if (!isDatePickerFormat(config.rangePicker.format)) {
    issue('rangePicker.format', 'قالب باید سال چهاررقمی، ماه و روز معتبر داشته باشد');
  }
  const initialRange = config.rangePicker.initialRange;
  initialRange?.forEach((date, index) => {
    if (!parseWorkDate(date)) issue(`rangePicker.initialRange.${index}`, 'تاریخ میلادی معتبر نیست');
  });
  if (initialRange && initialRange[0] > initialRange[1]) {
    issue('rangePicker.initialRange', 'تاریخ آغاز باید پیش از تاریخ پایان یا برابر آن باشد');
  }
  if (config.groupByOptions && !config.groupByOptions.includes(config.groupBy)) {
    issue('groupBy', 'باید یکی از مقادیر groupByOptions باشد');
  }
  if (!config.series && !config.splitBy) issue('(ریشه)', 'یکی از series یا splitBy لازم است');
  if (config.chart.type === 'pie' && !config.splitBy) issue('chart.type', 'نمودار دایره‌ای به splitBy نیاز دارد');
  config.series?.forEach((series, index) => {
    if (series.aggregate !== 'count' && !series.field) issue(`series.${index}.field`, 'برای این تجمیع، فیلد عددی لازم است');
    checkField(series.field, `series.${index}.field`, series.aggregate !== 'count');
  });
  if (config.splitBy) {
    checkField(config.splitBy.field, 'splitBy.field', false);
    if (config.splitBy.aggregate !== 'count' && !config.splitBy.valueField) {
      issue('splitBy.valueField', 'برای این تجمیع، فیلد عددی لازم است');
    }
    checkField(config.splitBy.valueField, 'splitBy.valueField', config.splitBy.aggregate !== 'count');
  }
  config.summary?.items.forEach((item, index) => {
    if (item.aggregate !== 'count' && !item.field) issue(`summary.items.${index}.field`, 'برای این تجمیع، فیلد عددی لازم است');
    checkField(item.field, `summary.items.${index}.field`, item.aggregate !== 'count');
  });

  return errors.length > 0 ? { errors, ok: false } : { config, ok: true };
}

export { loadDateChart };
export type { ChartType, DateChartConfig };
