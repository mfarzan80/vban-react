const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Converts Persian/Arabic digits and separators to ASCII so values typed or pasted on a Persian keyboard parse correctly. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[٬،,]/g, '')
    .replace(/٫/g, '.')
    .trim();
}

export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** Parses a user-typed number (Persian or Latin digits, with or without separators). Returns null for empty or invalid input. */
export function parseNumber(input: unknown): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  const s = normalizeDigits(String(input)).replace(/\s|تومان|ریال/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const numberFmt = new Intl.NumberFormat('fa-IR');
const compactFmt = new Intl.NumberFormat('fa-IR', { notation: 'compact', maximumFractionDigits: 1 });
const percentFmt = new Intl.NumberFormat('fa-IR', { style: 'percent', maximumFractionDigits: 0 });
const dateFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
const shortDateFmt = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' });

export const formatNumber = (n: number | null | undefined) => (n === null || n === undefined ? '—' : numberFmt.format(n));
export const formatCompact = (n: number) => compactFmt.format(n);
export const formatPercent = (n: number) => percentFmt.format(n);
export const formatPrice = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${numberFmt.format(n)} تومان`);

function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const formatDate = (iso: string | null | undefined) => {
  const d = toDate(iso);
  return d ? dateFmt.format(d) : '—';
};
export const formatShortDate = (iso: string | null | undefined) => {
  const d = toDate(iso);
  return d ? shortDateFmt.format(d) : '—';
};
export const formatTime = (iso: string | null | undefined) => {
  const d = toDate(iso);
  return d ? timeFmt.format(d) : '';
};

/**
 * Structural equality for cell values: primitives, arrays and plain objects (e.g. nested `variants`).
 * Empty string, null and undefined count as the same "empty" value.
 */
export function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  const empty = (v: unknown) => v === null || v === undefined || v === '';
  if (empty(a) && empty(b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => valuesEqual(v, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => valuesEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return false;
}
