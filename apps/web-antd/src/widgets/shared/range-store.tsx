import type { ReactNode } from 'react';
import type { StoreApi } from 'zustand';

import type { IsoRange } from './jalali-dates';

import { createContext, useContext, useState } from 'react';

import { createStore, useStore } from 'zustand';

interface RangeState {
  ranges: Record<string, IsoRange | null>;
  setRange: (key: string, range: IsoRange | null) => void;
}

const createRangeStore = () =>
  createStore<RangeState>()((set) => ({
    ranges: {},
    setRange: (key, range) => set((state) => ({ ranges: { ...state.ranges, [key]: range } })),
  }));

const RangeStoreContext = createContext<StoreApi<RangeState> | null>(null);

/** Date ranges shared by the widgets of one page (see `syncRangeWith`). */
function PageRangeProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createRangeStore);
  return <RangeStoreContext.Provider value={store}>{children}</RangeStoreContext.Provider>;
}

/**
 * Date range of a widget. Widgets using the same key (a widget id and every widget
 * that syncs with it) read and write one range. Until someone changes it, the
 * widget's own `initialRange` applies.
 */
function useSharedRange(key: string, initial: IsoRange | null) {
  const pageStore = useContext(RangeStoreContext);
  const [localStore] = useState(createRangeStore);
  const store = pageStore ?? localStore;
  const range = useStore(store, (state) => (Object.hasOwn(state.ranges, key) ? state.ranges[key]! : initial));
  const setRange = useStore(store, (state) => state.setRange);
  return [range, (next: IsoRange | null) => setRange(key, next)] as const;
}

export { PageRangeProvider, useSharedRange };
