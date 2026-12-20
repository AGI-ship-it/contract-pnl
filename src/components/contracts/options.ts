import { monthShort } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import type { ContractType, HodKey } from '../../types/pnl';

export const TYPE_OPTIONS = (['Total FM', 'Single service'] as ContractType[]).map((t) => ({ key: t, label: t }));
export const START_OPTIONS = [2026, 2027, 2028].map((y) => ({ key: `${y}-01-01`, label: monthShort(`${y}-01-01`) }));
export const HOD_OPTIONS = (['hodSoft', 'hodMep', 'hodHvac'] as HodKey[]).map((h) => ({ key: h, label: ROLE_NAMES[h] }));
