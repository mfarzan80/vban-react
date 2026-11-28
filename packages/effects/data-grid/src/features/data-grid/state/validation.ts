import { toFaDigits } from '../../../utils/format';

export interface Rule<T = Record<string, unknown>> {
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  integer?: boolean;
  pattern?: RegExp;
  message?: string;
  validator?: (value: unknown, row: T) => string | null;
}

export type Schema<T> = Partial<Record<keyof T & string, Rule<T>[]>>;
export type RowErrors = Record<string, string>;

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

export function validateValue<T>(value: unknown, row: T, rules: Rule<T>[] = []): string | null {
  for (const r of rules) {
    if (r.required && isEmpty(value)) return r.message ?? 'این فیلد الزامی است';
    if (isEmpty(value)) continue;
    if (typeof value === 'number') {
      if (r.integer && !Number.isInteger(value)) return r.message ?? 'باید عدد صحیح باشد';
      if (r.min !== undefined && value < r.min) return r.message ?? `حداقل ${toFaDigits(r.min)}`;
      if (r.max !== undefined && value > r.max) return r.message ?? `حداکثر ${toFaDigits(r.max)}`;
    }
    if (typeof value === 'string') {
      if (r.minLength !== undefined && value.trim().length < r.minLength) return r.message ?? `حداقل ${toFaDigits(r.minLength)} کاراکتر`;
      if (r.maxLength !== undefined && value.length > r.maxLength) return r.message ?? `حداکثر ${toFaDigits(r.maxLength)} کاراکتر`;
      if (r.pattern && !r.pattern.test(value)) return r.message ?? 'قالب نادرست است';
    }
    if (r.validator) {
      const msg = r.validator(value, row);
      if (msg) return msg;
    }
  }
  return null;
}

export function validateRow<T>(row: T, schema: Schema<T>): RowErrors {
  const errors: RowErrors = {};
  for (const [field, rules] of Object.entries(schema) as [string, Rule<T>[]][]) {
    const msg = validateValue((row as Record<string, unknown>)[field], row, rules);
    if (msg) errors[field] = msg;
  }
  return errors;
}
