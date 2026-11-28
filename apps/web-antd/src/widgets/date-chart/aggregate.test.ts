import { describe, expect, it } from 'vitest';

import { aggregate, bucketRows } from './aggregate';

const rows = [
  { date: '2024-03-20', status: 'a', value: 2 },
  { date: '2024-03-21', status: 'b', value: 4 },
  { date: '2024-04-25', status: 'a', value: 6 },
  { date: 'not-a-date', status: 'a', value: 100 },
];

describe('date-chart aggregation', () => {
  it('computes count/sum/avg/min/max and skips non-numeric values', () => {
    expect(aggregate(rows, 'count')).toBe(4);
    expect(aggregate(rows.slice(0, 3), 'sum', 'value')).toBe(12);
    expect(aggregate(rows.slice(0, 3), 'avg', 'value')).toBe(4);
    expect(aggregate([{ value: 'x' }, { value: 3 }], 'max', 'value')).toBe(3);
    expect(aggregate([], 'min', 'value')).toBe(0);
  });

  it('groups by Jalali month without gaps and ignores invalid dates', () => {
    const buckets = bucketRows(rows, 'date', 'month', null);
    expect(buckets.map((bucket) => bucket.label)).toEqual(['فروردین ۱۴۰۳', 'اردیبهشت ۱۴۰۳']);
    expect(buckets.map((bucket) => bucket.rows.length)).toEqual([2, 1]);
  });

  it('covers the whole selected range with empty day buckets', () => {
    const buckets = bucketRows(rows, 'date', 'day', ['2024-03-19', '2024-03-22']);
    expect(buckets.map((bucket) => bucket.rows.length)).toEqual([0, 1, 1, 0]);
    expect(buckets[1]!.label).toBe('۱۴۰۳/۰۱/۰۱');
  });
});
