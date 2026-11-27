import type { RouteRecordNormalized, TabDefinition } from '@vben/types';

import { resolveRouteLocation } from '@vben/hooks';
import { getTabKey, useTabbarStore } from '@vben/stores';
import { flattenRoutes } from '@vben/utils';

function syncMenuTabs(previous: RouteRecordNormalized[], routes: RouteRecordNormalized[]) {
  const state = useTabbarStore.getState();
  const keys = new Map<string, string>();
  const cachedTabs = new Set<string>();
  const tabs: TabDefinition[] = [];

  for (const tab of state.tabs) {
    const location = new URL(tab.fullPath || tab.path, window.location.origin);
    const next = resolveRouteLocation(location, routes);
    const record = next.matched.at(-1);
    if (!record?.component || next.name !== tab.name || next.matched.some((item) => item.meta.hideInTab)) continue;

    const old = resolveRouteLocation(location, previous);
    const meta = { ...next.meta };
    if (old.meta.affixTab === meta.affixTab) meta.affixTab = tab.meta?.affixTab;
    if (old.meta.newTabTitle === meta.newTabTitle) meta.newTabTitle = tab.meta?.newTabTitle;
    const key = getTabKey(next);
    if (tabs.some((item) => item.key === key)) continue;
    keys.set(tab.key, key);
    if (meta.keepAlive && old.matched.at(-1)?.component === record.component) cachedTabs.add(key);
    tabs.push({ ...tab, key, meta, params: next.params, query: next.query });
  }

  useTabbarStore.setState({
    cachedTabs,
    tabs,
    visitHistory: state.visitHistory.flatMap((key) => keys.get(key) ?? []),
  });

  const affixed = flattenRoutes(routes).filter((route) =>
    route.meta.affixTab && route.component && !route.meta.link && !/[:*?]/.test(route.fullPath) &&
    !tabs.some((tab) => tab.fullPath === route.fullPath),
  );
  state.setAffixTabs(affixed);
}

export { syncMenuTabs };
