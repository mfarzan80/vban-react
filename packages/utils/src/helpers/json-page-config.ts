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

function blocks(value: unknown, path: string) {
  const ids = new Set<string>();
  return list((block, blockPath) => {
    if (!validateBlock(block, blockPath)) return false;
    if (isObject(block) && typeof block.id === 'string') {
      if (ids.has(block.id)) invalid(`${blockPath}.id`);
      ids.add(block.id);
    }
    return true;
  })(value, path);
}

const actionFields = {
  href: isActionHref,
  icon: optional(isIcon),
  label: isText,
  variant: optional(oneOf('default', 'primary', 'text')),
};

const blockFields: Record<string, Record<string, Validate>> = {
  alert: { description: optional(isString), title: isText, tone: optional(oneOf('error', 'info', 'success', 'warning')) },
  button: actionFields,
  card: { children: blocks, title: optional(isText) },
  custom: { component: isText, props: optional(isObject) },
  grid: { children: blocks, columns: optional(oneOf(1, 2, 3, 4)) },
  input: { defaultValue: optional(isString), label: isText, placeholder: optional(isString) },
  statistic: { icon: optional(isIcon), title: isText, value: (value) => isNumber(value) || isString(value) },
  table: {
    columns: list((value, path) => fields(value, path, {
      field: isText,
      format: optional(oneOf('date', 'dateTime')),
      title: isText,
    })),
    rows: list((value) => isObject(value) && Object.values(value).every(
      (cell) => cell === null || isBoolean(cell) || isNumber(cell) || isString(cell),
    )),
  },
  text: { text: isText, variant: optional(oneOf('heading', 'muted', 'paragraph')) },
};

function validateBlock(value: unknown, path: string) {
  if (!isObject(value) || typeof value.type !== 'string' || !Object.hasOwn(blockFields, value.type)) {
    return invalid(`${path}.type`);
  }
  return fields(value, path, {
    ...blockFields[value.type],
    className: optional(isString),
    id: optional(isText),
    type: isText,
  });
}

function parseJsonPage(value: unknown, path: string): JsonPageConfig {
  if (!fields(value, path, {
    actions: optional(list((item, itemPath) => fields(item, itemPath, actionFields))),
    autoContentHeight: optional(isBoolean),
    blocks: optional(blocks),
    className: optional(isString),
    contentClass: optional(isString),
    description: optional(isString),
    footer: optional(blocks),
    footerClass: optional(isString),
    headerClass: optional(isString),
    icon: optional(isIcon),
    showHeader: optional(isBoolean),
    title: optional(isText),
  })) invalid(path);
  return value as JsonPageConfig;
}

export { parseJsonPage };
