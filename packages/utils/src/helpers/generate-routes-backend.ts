import type {
  ComponentRecordType,
  GenerateMenuAndRoutesOptions,
  RouteRecordRaw,
  RouteRecordStringComponent,
} from '@vben-core/typings';

import { mapTree } from '@vben-core/shared';

import { parseJsonPage } from './json-page-config';

/**
 * تولید مسیرها در حالت backend: منو از سرور گرفته و رشته‌ی کامپوننت به کامپوننت واقعی نگاشت می‌شود
 */
async function generateRoutesByBackend(
  options: GenerateMenuAndRoutesOptions,
): Promise<RouteRecordRaw[]> {
  const { fetchMenuListAsync, forbiddenComponent, layoutMap = {}, pageMap = {} } = options;

  const menuRoutes = await fetchMenuListAsync?.();
  if (!menuRoutes) return [];

  let routes = resolveRouteComponents(menuRoutes, layoutMap, pageMap);
  if (forbiddenComponent) {
    routes = mapTree(routes, (route) => {
      if (route.meta?.menuVisibleWithForbidden) {
        return { ...route, component: forbiddenComponent, page: undefined };
      }
      return route;
    });
  }
  return routes;
}

function resolveRouteComponents(
  routes: RouteRecordStringComponent[],
  layoutMap: ComponentRecordType,
  pageMap: ComponentRecordType,
): RouteRecordRaw[] {
  const normalizePageMap: ComponentRecordType = Object.create(null);
  for (const [key, value] of Object.entries(pageMap)) {
    normalizePageMap[normalizeViewPath(key)] = value;
  }

  return mapTree(routes, (node) => {
    const { children: _children, component, page, ...rest } = node;
    const route: RouteRecordRaw = rest;
    if (!node.name) console.error('route name is required', node);

    if (component && Object.hasOwn(layoutMap, component)) {
      route.component = layoutMap[component];
      if (component === 'JsonPage') route.page = parseJsonPage(page === undefined ? {} : page, `"${node.name}".page`);
    } else if (component) {
      const normalizePath = normalizeViewPath(component);
      const key = findPageKey(normalizePageMap, normalizePath);
      if (key) {
        route.component = normalizePageMap[key];
      } else {
        console.error(`route component is invalid: ${normalizePath}`, node);
        route.component =
          normalizePageMap[findPageKey(normalizePageMap, '/_core/fallback/not-found') ?? ''];
      }
    }
    return route;
  });
}

const PAGE_EXTENSIONS = ['', '.tsx', '/index.tsx', '.jsx', '/index.jsx'];

function findPageKey(pageMap: ComponentRecordType, path: string) {
  const base = path.replace(/\.(tsx|jsx|vue)$/, '');
  for (const ext of PAGE_EXTENSIONS) {
    if (pageMap[`${base}${ext}`]) return `${base}${ext}`;
  }
  return undefined;
}

/**
 * نرمال‌سازی مسیر view: حذف ./ و ../ و پیشوند /views
 */
function normalizeViewPath(path: string): string {
  const normalizedPath = path.replace(/^(\.\/|\.\.\/)+/, '');
  const viewPath = normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
  return viewPath.replace(/^\/views/, '');
}

export { generateRoutesByBackend, normalizeViewPath, resolveRouteComponents };
