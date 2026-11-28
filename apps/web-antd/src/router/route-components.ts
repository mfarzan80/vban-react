import type { ComponentRecordType, RouteComponent } from '@vben/types';

import { lazy } from 'react';

import { IFrameView } from '@vben/layouts';
import { getMenuViewCandidates } from '@vben/utils';

const forbiddenComponent = lazy(() => import('#/views/_core/fallback/forbidden'));
const pageLoaders = import.meta.glob<{ default: RouteComponent }>('../views/**/*.tsx');
const pageMap: ComponentRecordType = Object.fromEntries(
  Object.entries(pageLoaders).map(([path, loader]) => [path, lazy(loader)]),
);

const layoutMap: ComponentRecordType = {
  ActionLogout: lazy(() => import('#/components/menu-action/logout')),
  EmptyMenuPage: () => null,
  IFrameView,
  JsonPage: lazy(() => import('#/components/page-renderer')),
  MenuForbidden: forbiddenComponent,
};

function hasMenuView(component: string) {
  return getMenuViewCandidates(component).some((file) => Object.hasOwn(pageMap, `../views${file}`));
}

export { forbiddenComponent, hasMenuView, layoutMap, pageMap };
