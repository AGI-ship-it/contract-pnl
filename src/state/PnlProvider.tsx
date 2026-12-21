import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PINNED, addMoreContracts, createSampleData, lateCollections } from '../data/mockData';
import type { PnlData, RoleKey } from '../types/pnl';
import { PnlContext, type PnlStore } from './pnlStore';

/** Change the number when the saved shape changes: older saved data is then ignored. */
const STORAGE_KEY = 'contract-pnl:v6';
/** Saved before the cash plan: the collections are added once, and open working capital requests go */
const V5_KEY = 'contract-pnl:v5';
/** Saved before the contract that is ready and the extra won bids: those are added to it once */
const V4_KEY = 'contract-pnl:v4';
/** Saved before any of the extra sample contracts: those and the pins are added to it once */
const OLDER_KEYS = ['contract-pnl:v3', 'contract-pnl:v2'];
const OLDER_PINS = ['TFM-27-0012', 'SS-27-0031'];

interface Saved { data: PnlData; role: RoleKey; pinned: string[] }
const fresh = (): Saved => ({ data: createSampleData(), role: 'commercial', pinned: PINNED });

const withCash = (data: PnlData): PnlData => ({ ...data, collections: lateCollections(data), workingCapital: data.workingCapital.filter((r) => r.status === 'Approved') });

function load(): Saved {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Saved;
    const v5 = localStorage.getItem(V5_KEY);
    if (v5) {
      const saved = JSON.parse(v5) as Saved;
      return { ...saved, data: withCash(saved.data) };
    }
    const v4 = localStorage.getItem(V4_KEY);
    if (v4) {
      const saved = JSON.parse(v4) as Saved;
      return { ...saved, data: withCash(addMoreContracts(saved.data)) };
    }
    const older = OLDER_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
    if (older) {
      const saved = JSON.parse(older) as Saved;
      // Contracts the user pinned stay pinned
      return { ...saved, data: withCash(addMoreContracts(saved.data)), pinned: [...PINNED, ...saved.pinned.filter((id) => !PINNED.includes(id) && !OLDER_PINS.includes(id))] };
    }
  } catch { /* unreadable or blocked: start from the sample data */ }
  return fresh();
}

export function PnlProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>(load);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage is off: keep in memory */ }
  }, [state]);

  const setRole = useCallback((role: RoleKey) => setState((s) => ({ ...s, role })), []);
  const update = useCallback((change: (d: PnlData) => PnlData) => setState((s) => ({ ...s, data: change(s.data) })), []);
  const setPinned = useCallback((id: string, on: boolean) => setState((s) => ({ ...s, pinned: on ? [...s.pinned.filter((x) => x !== id), id] : s.pinned.filter((x) => x !== id) })), []);
  const reset = useCallback(() => setState(fresh()), []);
  const store = useMemo<PnlStore>(() => ({ ...state, setRole, update, setPinned, reset }), [state, setRole, update, setPinned, reset]);
  return <PnlContext.Provider value={store}>{children}</PnlContext.Provider>;
}
