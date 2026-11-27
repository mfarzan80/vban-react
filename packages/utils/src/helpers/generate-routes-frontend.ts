import type { RouteComponent, RouteRecordRaw } from '@vben-core/typings';

/**
 * تولید مسیرها در حالت frontend: فیلتر بر اساس نقش کاربر
 */
async function generateRoutesByFrontend(
  routes: RouteRecordRaw[],
  roles: string[],
  forbiddenComponent?: RouteComponent,
): Promise<RouteRecordRaw[]> {
  function filter(list: RouteRecordRaw[]): RouteRecordRaw[] {
    return list.flatMap((route) => {
      if (!canAccess(route, roles)) {
        if (!menuHasVisibleWithForbidden(route)) return [];
        return [{
          ...route,
          children: [],
          component: forbiddenComponent,
          meta: route.meta && { ...route.meta, link: undefined },
          page: undefined,
          redirect: undefined,
        }];
      }
      return [{ ...route, children: filter(route.children ?? []) }];
    });
  }
  return filter(routes);
}

function canAccess(route: RouteRecordRaw, access: string[]) {
  const authority = route.meta?.authority;
  if (!authority) return true;
  return access.some((value) => authority.includes(value));
}

/**
 * آیا مسیر قابل دسترسی است
 */
function hasAuthority(route: RouteRecordRaw, access: string[]) {
  return canAccess(route, access) || menuHasVisibleWithForbidden(route);
}

function menuHasVisibleWithForbidden(route: RouteRecordRaw) {
  return !!route.meta?.authority && !!route.meta?.menuVisibleWithForbidden;
}

export { generateRoutesByFrontend, hasAuthority };
