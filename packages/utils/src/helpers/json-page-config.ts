import type { JsonPageConfig } from '@vben-core/typings';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString = (value: unknown) => typeof value === 'string';
const isText = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const isBoolean = (value: unknown) => typeof value === 'boolean';
const isIcon = (value: unknown) => typeof value === 'string' && /^fa-(?:solid|regular|light|thin|duotone|brands):[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

function isActionHref(value: unknown) {
  if (typeof value !== 'string' || /[\u0000-\u0020\\]/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

type Validate = (value: unknown, path: string) => boolean;

function invalid(path: string): never {
  throw new Error(`Invalid JSON page property: ${path}`);
}

function oneOf(...choices: unknown[]): Validate {
  return (value) => choices.includes(value);
}

function optional(validate: Validate): Validate {
  return (value, path) => value === undefined || validate(value, path);
}

function list(validate: Validate): Validate {
  return (value, path) => {
    if (!Array.isArray(value)) return false;
    value.forEach((item, index) => {
      const itemPath = `${path}[${index}]`;
      if (!validate(item, itemPath)) invalid(itemPath);
    });
    return true;
  };
}

function fields(value: unknown, path: string, rules: Record<string, Validate>) {
  if (!isObject(value)) return false;
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(rules, key)) invalid(`${path}.${key}`);
  }
  for (const [key, validate] of Object.entries(rules)) {
    const fieldPath = `${path}.${key}`;
    if (!validate(value[key], fieldPath)) invalid(fieldPath);
  }
  return true;
}

const isSpan = oneOf(1, 2, 3, 4);
const isLength = (value: unknown) => (isNumber(value) && (value as number) > 0) || (isText(value) && /^\d+(?:\.\d+)?(?:px|rem|em|vh|%)$/.test(value as string));
const isSlug = (value: unknown) => typeof value === 'string' && /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i.test(value);

const actionFields = {
  href: isActionHref,
  icon: optional(isIcon),
  label: isText,
  variant: optional(oneOf('default', 'primary', 'text')),
};

const widgetFields: Record<string, Validate> = {
  className: optional(isString),
  data: optional(isSlug),
  height: optional(isLength),
  id: isSlug,
  preset: optional(isSlug),
  props: optional(isObject),
  span: optional(isSpan),
  syncRangeWith: optional(isSlug),
  type: isSlug,
};

function layout(value: unknown, path: string) {
  if (!fields(value, path, {
    column: list((widget, widgetPath) => fields(widget, widgetPath, widgetFields)),
    columns: optional(isSpan),
    gap: optional((gap) => isNumber(gap) && (gap as number) >= 0),
  })) return false;
  const widgets = (value as { column: { id: string; syncRangeWith?: string }[] }).column;
  const ids = new Set<string>();
  widgets.forEach((widget, index) => {
    if (ids.has(widget.id)) invalid(`${path}.column[${index}].id`);
    ids.add(widget.id);
  });
  widgets.forEach((widget, index) => {
    if (widget.syncRangeWith !== undefined && (widget.syncRangeWith === widget.id || !ids.has(widget.syncRangeWith))) {
      invalid(`${path}.column[${index}].syncRangeWith`);
    }
  });
  return true;
}

function parseJsonPage(value: unknown, path: string): JsonPageConfig {
  if (!fields(value, path, {
    actions: optional(list((item, itemPath) => fields(item, itemPath, actionFields))),
    className: optional(isString),
    description: optional(isString),
    icon: optional(isIcon),
    layout: optional(layout),
    showHeader: optional(isBoolean),
    title: optional(isText),
  })) invalid(path);
  return value as JsonPageConfig;
}

export { parseJsonPage };
