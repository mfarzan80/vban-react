import type { IsoRange } from '../shared/jalali-dates';

import { TZDate } from '@date-fns/tz';
import { addDays, addMonths, format, startOfMonth, startOfWeek } from 'date-fns-jalali';
import { faIR } from 'date-fns-jalali/locale';

import { toFaDigits } from '@vben/data-grid/format';

import { isInDateRange, parseWorkDate, toWorkDate } from '../shared/jalali-dates';

type Aggregate = 'avg' | 'count' | 'max' | 'min' | 'sum';
type GroupBy = 'day' | 'month' | 'week';
type Row = Record<string, unknown>;

const timezone = 'Asia/Tehran';
const inTehran = (date: Date) => new TZDate(date.getTime(), timezone);
const dateOptions = { locale: faIR };

/** Value of an aggregate over rows; rows without a numeric `field` are skipped (except count). */
function aggregate(rows: Row[], kind: Aggregate, field?: string): number {
  if (kind === 'count' || !field) return rows.length;
  const values = rows.map((row) => row[field]).filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  if (values.length === 0) return 0;
  switch (kind) {
    case 'avg':
      return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
    case 'max':
      return Math.max(...values);
    case 'min':
      return Math.min(...values);
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
  }
}

function bucketStart(date: Date, groupBy: GroupBy): Date {
  const tehran = inTehran(date);
  if (groupBy === 'month') return startOfMonth(tehran);
  if (groupBy === 'week') return startOfWeek(tehran, { locale: faIR });
  return tehran;
}

const nextBucket = (date: Date, groupBy: GroupBy) =>
  groupBy === 'month' ? addMonths(inTehran(date), 1) : addDays(inTehran(date), groupBy === 'week' ? 7 : 1);

const bucketLabel = (date: Date, groupBy: GroupBy) =>
  toFaDigits(format(inTehran(date), groupBy === 'month' ? 'MMMM yyyy' : groupBy === 'week' ? 'd MMMM' : 'yyyy/MM/dd', dateOptions));

interface Bucket {
  key: string;
  label: string;
  rows: Row[];
}

/**
 * Splits rows into consecutive Jalali day/week/month buckets covering `range`
 * (or the span of the data when no range is set). Empty buckets are kept so the
 * time axis has no gaps.
 */
function bucketRows(rows: Row[], dateField: string, groupBy: GroupBy, range: IsoRange | null): Bucket[] {
  const inRange = rows.filter((row) => (range ? isInDateRange(row[dateField], range) : parseWorkDate(String(row[dateField] ?? '')) !== null));
  const dates = inRange.map((row) => row[dateField] as string).sort();
  const first = range?.[0] ?? dates[0];
  const last = range?.[1] ?? dates.at(-1);
  if (!first || !last) return [];

  const byKey = new Map<string, Row[]>();
  for (const row of inRange) {
    const key = toWorkDate(bucketStart(parseWorkDate(row[dateField] as string)!, groupBy));
    byKey.set(key, [...(byKey.get(key) ?? []), row]);
  }

  const buckets: Bucket[] = [];
  const end = parseWorkDate(last)!;
  for (let cursor = bucketStart(parseWorkDate(first)!, groupBy); cursor <= end && buckets.length < 1000; cursor = nextBucket(cursor, groupBy)) {
    const key = toWorkDate(cursor);
    buckets.push({ key, label: bucketLabel(cursor, groupBy), rows: byKey.get(key) ?? [] });
  }
  return buckets;
}

export { aggregate, bucketRows };
export type { Aggregate, Bucket, GroupBy, Row };
