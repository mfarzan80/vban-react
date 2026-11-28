import type { MenuEntry } from '@vben/utils';

import { parseMenuConfig } from '@vben/utils';
import { create } from 'zustand';

import { hasMenuView } from './route-components';
import rawMenu from '../config/menu.json?raw';

function readMenu(raw: string): MenuEntry[] | undefined {
  try {
    return parseMenuConfig(raw, hasMenuView);
  } catch (error) {
    console.error('[menu.json]', error);
  }
}

const useMenuConfig = create<{ entries: MenuEntry[] }>()(() => ({ entries: readMenu(rawMenu) ?? [] }));
const getMenuConfig = () => useMenuConfig.getState().entries;

if (import.meta.hot) {
  import.meta.hot.accept('../config/menu.json?raw', (updated) => {
    if (!updated) return;
    const entries = readMenu(updated.default);
    if (entries) useMenuConfig.setState({ entries });
  });
}

export { getMenuConfig, useMenuConfig };
