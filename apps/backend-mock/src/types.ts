import type { MenuEntry } from '../../../packages/utils/src/helpers/menu-config';

export interface MockEnv {
  Bindings: {
    getMenuConfig: () => MenuEntry[];
  };
}
