import { createContext, useContext } from 'react';
import type { PnlData, RoleKey } from '../types/pnl.ts';

export interface PnlStore {
  data: PnlData;
  /** Who is signed in */
  role: RoleKey;
  setRole: (r: RoleKey) => void;
  /** Change the data with one of the functions in lib/pnl/actions */
  update: (change: (data: PnlData) => PnlData) => void;
  pinned: string[];
  setPinned: (id: string, on: boolean) => void;
  /** Back to the sample data */
  reset: () => void;
}

export const PnlContext = createContext<PnlStore | null>(null);

export function usePnl(): PnlStore {
  const store = useContext(PnlContext);
  if (!store) throw new Error('usePnl needs a PnlProvider above it');
  return store;
}
