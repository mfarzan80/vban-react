import type { JsonPageConfig, RouteMeta, RouteRecordStringComponent } from '@vben-core/typings';

import { parseJsonPage } from './json-page-config';
import { joinPath } from './normalize-routes';

type MenuType = 'action' | 'button' | 'catalog' | 'embedded' | 'link' | 'menu';
type MenuAction = 'logout';
type MenuId = number | string;

interface MenuEntry {
  /** Only for type "action": what clicking the item does. */
  action?: MenuAction;
  authCode?: string;
  children?: MenuEntry[];
  component?: string;
  id: MenuId;
  meta: RouteMeta;
  name: string;
  page?: JsonPageConfig;
  path?: string;
  pid?: MenuId;
  redirect?: string;
  status: 0 | 1;
  type: MenuType;
}

const menuTypes = new Set(['action', 'button', 'catalog', 'embedded', 'link', 'menu']);
const menuActions: Record<MenuAction, string> = { logout: 'ActionLogout' };
const stringMeta = ['activeIcon', 'activePath', 'badgeVariants', 'icon'];
const labelMeta = ['badge', 'newTabTitle'];
const booleanMeta = [
  'affixTab', 'breadcrumbUseActivePath', 'fullPathKey', 'hideChildrenInMenu', 'hideInBreadcrumb',
  'hideInMenu', 'hideInTab', 'keepAlive', 'menuVisibleWithForbidden', 'noBasicLayout', 'openInNewWindow',
];
const numberMeta = ['affixTabOrder', 'maxNumOfOpenTab', 'order'];
const metaKeys = new Set([
  ...stringMeta, ...labelMeta, ...booleanMeta, ...numberMeta,
  'authority', 'badgeType', 'iframeSrc', 'link', 'query', 'title',
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() === value && value.length > 0;
}

/** Persian text; Latin letters/digits are allowed alongside Persian (e.g. «گزارش MWT»). */
function isPersianLabel(value: unknown): value is string {
  return isText(value) && /\p{Script=Arabic}/u.test(value) &&
    /^[\p{Script_Extensions=Arabic}\p{Script=Latin}\p{Nd}\p{Punctuation}\p{Separator}\p{Symbol}\u200c\u200d]+$/u.test(value);
}

function isWebUrl(value: unknown): boolean {
  if (!isText(value)) return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isRoutePath(path: unknown): path is string {
  return isText(path) && !/[\s#\\]|\/\/|(^|\/)\.{1,2}(\/|$)/.test(path) &&
    path.split('/').filter(Boolean).every((segment, index, segments) =>
      segment === '*' ? index === segments.length - 1 : /^(?::[\w-]+|[^*:?]+)\??$/.test(segment),
    );
}

function canonicalPath(path: string) {
  return path.replace(/\/$/, '').toLowerCase().replace(/:[\w-]+/g, ':');
}

function getMenuViewCandidates(component: string) {
  if (!/^\/?[\w-]+(?:\/[\w-]+)*(?:\.tsx)?$/.test(component)) return [];
  const path = component.replace(/^\/?(?:views\/)?/, '').replace(/\.tsx$/, '');
  return [`/${path}.tsx`, `/${path}/index.tsx`];
}

function parseMenuConfig(raw: string, hasView: (name: string) => boolean): MenuEntry[] {
  const names = new Set<string>();
  const ids = new Set<string>();
  const paths = new Set<string>();
  const redirects = new Map<string, string>();

  function parseEntries(value: unknown, parent?: MenuEntry): MenuEntry[] {
    if (!Array.isArray(value)) throw new Error(`Expected a menu array at ${parent?.name ?? 'root'}`);
    return value.map((node: unknown) => {
      if (!isObject(node) || !isText(node.name)) throw new Error('Each menu item needs a name');
      const { name } = node;
      const fail = (field: string): never => { throw new Error(`Invalid or duplicate ${field} in "${name}"`); };
      if (names.has(name)) fail('name');
      names.add(name);

      const id = node.id ?? name;
      if ((!isText(id) && !Number.isSafeInteger(id)) || ids.has(String(id))) fail('id');
      ids.add(String(id));

      const type = node.type ?? 'menu';
      if (typeof type !== 'string' || !menuTypes.has(type)) fail('type');
      const status = node.status ?? 1;
      if (status !== 0 && status !== 1) fail('status');
      const { action, authCode, component, page, path, redirect } = node;
      if (authCode !== undefined && !isText(authCode)) fail('authCode');
      if (component !== undefined && (type !== 'menu' || !isText(component) || !hasView(component))) fail('component');
      if (page !== undefined && (type !== 'menu' || component !== undefined || redirect !== undefined)) fail('page');

      if ((type === 'action') !== (action !== undefined)) fail('action');
      if (type === 'action' && (typeof action !== 'string' || !Object.hasOwn(menuActions, action) ||
        component !== undefined || page !== undefined || redirect !== undefined || node.children !== undefined)) fail('action');

      if (type === 'button') {
        if (!authCode || path !== undefined || redirect !== undefined || node.children !== undefined) fail('button');
      } else {
        if (!isRoutePath(path)) return fail('path');
        const fullPath = joinPath(parent?.path ?? '', path);
        const key = canonicalPath(fullPath);
        if (!key || key === '/*' || /^\/auth(?:[/?]|$)/.test(key) || paths.has(key)) fail('path');
        paths.add(key);
        if (redirect !== undefined) {
          if (!isText(redirect) || !redirect.startsWith('/') || !isRoutePath(redirect.split(/[?#]/, 1)[0])) {
            return fail('redirect');
          }
          redirects.set(key, canonicalPath(redirect.split(/[?#]/, 1)[0]!));
        }
      }

      const meta = node.meta ?? {};
      if (!isObject(meta)) return fail('meta');
      const { title } = meta;
      if (!isPersianLabel(title)) return fail('meta.title (عنوان فارسی الزامی است)');
      for (const key of labelMeta) {
        if (meta[key] !== undefined && !isPersianLabel(meta[key])) fail(`meta.${key} (متن فارسی)`);
      }
      for (const key of Object.keys(meta)) {
        if (!metaKeys.has(key)) fail(`meta.${key}`);
      }
      for (const key of stringMeta) {
        if (meta[key] !== undefined && typeof meta[key] !== 'string') fail(`meta.${key}`);
      }
      for (const key of booleanMeta) {
        if (meta[key] !== undefined && typeof meta[key] !== 'boolean') fail(`meta.${key}`);
      }
      for (const key of numberMeta) {
        if (meta[key] !== undefined && !Number.isFinite(meta[key])) fail(`meta.${key}`);
      }
      if (meta.authority !== undefined && (!Array.isArray(meta.authority) || !meta.authority.every(isText))) {
        fail('meta.authority');
      }
      if (meta.badgeType !== undefined && meta.badgeType !== 'normal' && meta.badgeType !== 'dot') fail('meta.badgeType');
      if (meta.query !== undefined && (!isObject(meta.query) || Object.values(meta.query).some(
        (item) => !['boolean', 'number', 'string'].includes(typeof item),
      ))) fail('meta.query');
      if ((type === 'link' || meta.link !== undefined) && !isWebUrl(meta.link)) fail('meta.link');
      if ((type === 'embedded' || meta.iframeSrc !== undefined) && !isWebUrl(meta.iframeSrc)) fail('meta.iframeSrc');
      if (page !== undefined && (meta.link !== undefined || meta.iframeSrc !== undefined)) fail('page');

      const entry: MenuEntry = {
        id: id as MenuId,
        meta: { ...meta, title },
        name,
        status: status as MenuEntry['status'],
        type: type as MenuType,
      };
      if (type === 'action') entry.action = action as MenuAction;
      if (isText(authCode)) entry.authCode = authCode;
      if (isText(component)) entry.component = component;
      if (page !== undefined) entry.page = parseJsonPage(page, `"${name}".page`);
      if (isText(path)) entry.path = joinPath(parent?.path ?? '', path);
      if (isText(redirect)) entry.redirect = redirect;
      if (parent) entry.pid = parent.id;
      if (node.children !== undefined) entry.children = parseEntries(node.children, entry);
      return entry;
    }).sort((a, b) => (a.meta.order ?? 999) - (b.meta.order ?? 999));
  }

  const entries = parseEntries(JSON.parse(raw));
  for (const start of redirects.keys()) {
    const visited = new Set<string>();
    let current: string | undefined = start;
    while (current !== undefined) {
      if (visited.has(current)) throw new Error(`Redirect cycle at "${start}"`);
      visited.add(current);
      current = redirects.get(current);
    }
  }
  return entries;
}

function hasMenuRole(entry: MenuEntry, roles: string[]) {
  const { authority } = entry.meta;
  return !authority || roles.some((role) => authority.includes(role));
}

function toMenuRoutes(entries: MenuEntry[], roles?: string[]): RouteRecordStringComponent[] {
  return entries.flatMap<RouteRecordStringComponent>((entry) => {
    if (!entry.status || !entry.path) return [];
    const { children, meta, name, path, redirect, type } = entry;
    if (roles && !hasMenuRole(entry, roles)) {
      if (!meta.menuVisibleWithForbidden) return [];
      return [{ component: 'MenuForbidden', meta: { ...meta, link: undefined }, name, path }];
    }
    let component: string | undefined;
    if (!redirect) {
      if (type === 'action') component = menuActions[entry.action!];
      else if (type === 'embedded' || meta.iframeSrc) component = 'IFrameView';
      else if (type === 'menu' && !meta.link) component = entry.component ?? 'JsonPage';
      else if (type !== 'catalog') component = entry.component ?? 'EmptyMenuPage';
    }
    const visibleMeta = {
      ...meta,
      ...(roles && { menuVisibleWithForbidden: undefined }),
      ...(type === 'action' && { hideInBreadcrumb: true, hideInTab: true }),
    };
    return [{
      children: toMenuRoutes(children ?? [], roles),
      component,
      meta: visibleMeta,
      name,
      ...(component === 'JsonPage' && { page: entry.page ?? {} }),
      path,
      redirect,
    }];
  });
}

function getMenuCodes(entries: MenuEntry[], roles: string[]): string[] {
  const codes = new Set<string>();
  function collect(items: MenuEntry[]) {
    for (const item of items) {
      if (!item.status || !hasMenuRole(item, roles)) continue;
      if (item.authCode) codes.add(item.authCode);
      if (item.children) collect(item.children);
    }
  }
  collect(entries);
  return [...codes];
}

function getMenuIds(entries: MenuEntry[]): MenuId[] {
  return entries.flatMap((entry) => [entry.id, ...getMenuIds(entry.children ?? [])]);
}

export { getMenuCodes, getMenuIds, getMenuViewCandidates, parseMenuConfig, toMenuRoutes };
export type { MenuAction, MenuEntry, MenuId };
