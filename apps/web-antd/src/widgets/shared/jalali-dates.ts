import { TZDate } from '@date-fns/tz';
import type { DatePicker } from 'antd';
import {
  addDays, addMonths, addYears, endOfMonth, format, getDate, getDay, getMonth, getWeek,
  getYear, isValid, parse, setDate, setMonth, startOfWeek,
} from 'date-fns-jalali';
import { faIR } from 'date-fns-jalali/locale';
import { normalizeDigits, toFaDigits } from '@vben/data-grid/format';

export type IsoRange = [start: string, end: string];

const timezone = 'Asia/Tehran';
const dateOptions = { locale: faIR, useAdditionalWeekYearTokens: true };
const inTehran = (value: Date | number) => new TZDate(typeof value === 'number' ? value : value.getTime(), timezone);
const pad = (value: number) => String(value).padStart(2, '0');

/** A date-only API value is a Gregorian calendar label in Tehran. */
export function toWorkDate(date: Date): string {
  const tehran = inTehran(date);
  return `${String(tehran.getFullYear()).padStart(4, '0')}-${pad(tehran.getMonth() + 1)}-${pad(tehran.getDate())}`;
}

export function parseWorkDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new TZDate(2000, 0, 1, 12, timezone);
  date.setFullYear(year, month - 1, day);
  return toWorkDate(date) === value ? date : null;
}

export function isInDateRange(value: unknown, range: IsoRange): boolean {
  const [start, end] = range;
  return typeof value === 'string' && value >= start && value <= end && parseWorkDate(value) !== null;
}

// Ant Design uses Day.js tokens even with the Farasan date-fns adapter.
function toDateFnsFormat(pattern: string): string {
  return pattern.replace(/'(?:[^']|'')*'|\[[^\]]*\]|gggg|gg|Y+|D{1,2}|Wo|W{1,2}|A/g, (token) => {
    if (token.startsWith("'")) return token;
    if (token.startsWith('[')) return `'${token.slice(1, -1).replace(/'/g, "''")}'`;
    if (token === 'gggg') return 'YYYY';
    if (token === 'gg') return 'YY';
    if (token === 'A') return 'a';
    return token.toLowerCase();
  });
}

function formatJalali(date: Date, pattern: string): string {
  return format(inTehran(date), toDateFnsFormat(pattern), dateOptions);
}

function parseJalali(input: string, pattern: string): Date | null {
  const value = normalizeDigits(input);
  try {
    const date = parse(value, toDateFnsFormat(pattern), inTehran(Date.now()), dateOptions);
    return isValid(date) && normalizeDigits(formatJalali(date, pattern)) === value ? date : null;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

export function isDatePickerFormat(format: string): boolean {
  const pattern = toDateFnsFormat(format).replace(/'(?:[^']|'')*'/g, '');
  if (!/yyyy/.test(pattern) || !/M/.test(pattern) || !/d/.test(pattern)) return false;
  const date = new TZDate(2024, 2, 20, 12, timezone);
  try {
    const parsed = parseJalali(formatJalali(date, format), format);
    return parsed !== null && toWorkDate(parsed) === toWorkDate(date);
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

function setTime(date: Date, method: 'setHours' | 'setMinutes' | 'setSeconds' | 'setMilliseconds', value: number) {
  const result = inTehran(date);
  result[method](value);
  return result;
}

type GenerateConfig = Parameters<typeof DatePicker.generatePicker<Date>>[0];

/** Farasan's Date-based Jalali adapter for Ant Design. */
export const jalaliAdapter: GenerateConfig = {
  getNow: () => inTehran(Date.now()),
  getFixedDate: (value) => parseWorkDate(value) ?? new Date(NaN),
  getEndDate: (date) => endOfMonth(inTehran(date)),
  getWeekDay: (date) => getDay(inTehran(date)),
  getYear: (date) => getYear(inTehran(date)),
  getMonth: (date) => getMonth(inTehran(date)),
  getDate: (date) => getDate(inTehran(date)),
  getHour: (date) => inTehran(date).getHours(),
  getMinute: (date) => inTehran(date).getMinutes(),
  getSecond: (date) => inTehran(date).getSeconds(),
  getMillisecond: (date) => inTehran(date).getMilliseconds(),
  addYear: (date, diff) => addYears(inTehran(date), diff),
  addMonth: (date, diff) => addMonths(inTehran(date), diff),
  addDate: (date, diff) => addDays(inTehran(date), diff),
  // Clamp a leap-day selection when switching to a non-leap year.
  setYear: (date, year) => addYears(inTehran(date), year - getYear(inTehran(date))),
  setMonth: (date, month) => setMonth(inTehran(date), month),
  setDate: (date, day) => setDate(inTehran(date), day),
  setHour: (date, hour) => setTime(date, 'setHours', hour),
  setMinute: (date, minute) => setTime(date, 'setMinutes', minute),
  setSecond: (date, second) => setTime(date, 'setSeconds', second),
  setMillisecond: (date, millisecond) => setTime(date, 'setMilliseconds', millisecond),
  isAfter: (first, second) => first.getTime() > second.getTime(),
  isValidate: isValid,
  locale: {
    getWeekFirstDay: () => 6,
    getWeekFirstDate: (_, date) => startOfWeek(inTehran(date), { locale: faIR }),
    getWeek: (_, date) => getWeek(inTehran(date), { locale: faIR }),
    getShortWeekDays: () => ([0, 1, 2, 3, 4, 5, 6] as const).map((day) => faIR.localize.day(day, { width: 'narrow' })),
    getShortMonths: () => ([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const).map((month) => faIR.localize.month(month, { width: 'wide' })),
    format: (_, date, pattern) => toFaDigits(formatJalali(date, pattern)),
    parse: (_, value, formats) => {
      for (const pattern of formats) {
        const date = parseJalali(value, pattern);
        if (date) return date;
      }
      return null;
    },
  },
};
