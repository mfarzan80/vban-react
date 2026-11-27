import type { MenuEntry } from '@vben/utils';

import { generateAccessible } from '@vben/access';
import { preferences } from '@vben/preferences';
import { getMenuCodes, resolveRouteComponents, toMenuRoutes } from '@vben/utils';

import { getAccessCodesApi, getAllMenusApi } from '#/api';

import { forbiddenComponent, layoutMap, pageMap } from './route-components';

async function generateAccess(entries: MenuEntry[], roles: string[]) {
  const mode = preferences.app.accessMode;
  const routes = mode === 'backend' ? [] : resolveRouteComponents(toMenuRoutes(entries), layoutMap, pageMap);
  const [accessible, accessCodes] = await Promise.all([
    generateAccessible(mode, {
      fetchMenuListAsync: getAllMenusApi,
      forbiddenComponent,
      layoutMap,
      pageMap,
      roles,
      routes,
    }),
    mode === 'frontend' ? getMenuCodes(entries, roles) : getAccessCodesApi(),
  ]);
  return { ...accessible, accessCodes };
}

export { generateAccess };
