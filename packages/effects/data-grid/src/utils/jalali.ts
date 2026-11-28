import { DatePicker } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import 'dayjs/locale/fa';
import jalaliday from 'jalaliday/dayjs';
import { normalizeDigits, toFaDigits } from './format';

dayjs.extend(jalaliday);

type GenerateConfig = Parameters<typeof DatePicker.generatePicker<Dayjs>>[0];

const J = (d: Dayjs) => dayjs(d.valueOf()).calendar('jalali').locale('fa');

/** Builds a Jalali dayjs from a Gregorian ISO date (YYYY-MM-DD). */
export const fromIsoDate = (iso: string | null | undefined): Dayjs | null => (iso ? J(dayjs(iso.length === 10 ? `${iso}T12:00:00` : iso)) : null);
/** Converts any dayjs back to a Gregorian ISO date for storage. */
export const toIsoDate = (d: Dayjs | null | undefined): string | null => (d ? dayjs(d.valueOf()).calendar('gregory').format('YYYY-MM-DD') : null);

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
// Sunday-first, as rc-picker expects; the week itself starts on Saturday (getWeekFirstDay = 6).
const WEEKDAYS_MIN = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];

function parseJalali(text: string): Dayjs | null {
  const m = normalizeDigits(text).match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const parsed = dayjs().calendar('jalali').locale('fa').year(y).month(mo - 1).date(d).hour(12);
  return parsed.isValid() && parsed.month() === mo - 1 ? parsed : null;
}

/** rc-picker GenerateConfig for the Jalali calendar on top of dayjs + jalaliday. */
export const jalaliGenerateConfig: GenerateConfig = {
  getNow: () => dayjs().calendar('jalali').locale('fa'),
  getFixedDate: (s) => parseJalali(s) ?? J(dayjs(s)),
  getEndDate: (d) => J(d).endOf('month'),
  getWeekDay: (d) => J(d).day(),
  getYear: (d) => J(d).year(),
  getMonth: (d) => J(d).month(),
  getDate: (d) => J(d).date(),
  getHour: (d) => J(d).hour(),
  getMinute: (d) => J(d).minute(),
  getSecond: (d) => J(d).second(),
  getMillisecond: (d) => J(d).millisecond(),
  addYear: (d, n) => J(d).add(n, 'year'),
  addMonth: (d, n) => J(d).add(n, 'month'),
  addDate: (d, n) => J(d).add(n, 'day'),
  setYear: (d, y) => J(d).year(y),
  setMonth: (d, m) => J(d).month(m),
  setDate: (d, n) => J(d).date(n),
  setHour: (d, h) => J(d).hour(h),
  setMinute: (d, m) => J(d).minute(m),
  setSecond: (d, s) => J(d).second(s),
  setMillisecond: (d, ms) => J(d).millisecond(ms),
  isAfter: (a, b) => a.isAfter(b),
  isValidate: (d) => d.isValid(),
  locale: {
    getWeekFirstDay: () => 6,
    getWeekFirstDate: (_l, d) => {
      const x = J(d);
      return x.subtract((x.day() + 1) % 7, 'day');
    },
    getWeek: (_l, d) => {
      const x = J(d);
      const start = x.startOf('year');
      return Math.floor(x.diff(start, 'day') / 7) + 1;
    },
    getShortWeekDays: () => WEEKDAYS_MIN,
    getShortMonths: () => MONTHS,
    format: (_l, d, fmt) => toFaDigits(J(d).format(fmt)),
    parse: (_l, text) => parseJalali(text),
  },
};

export const JalaliDatePicker = DatePicker.generatePicker<Dayjs>(jalaliGenerateConfig);
export const JALALI_FORMAT = 'YYYY/MM/DD';
