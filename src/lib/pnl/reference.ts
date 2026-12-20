/** Fixed lists: cost lines, cost drivers, roles and services. */
import type { BudgetSource, CostLineKey, HodKey, RoleKey } from '../../types/pnl.ts';

export const COST_LINES: { key: CostLineKey; name: string; group?: 'Manpower'; type: 'Direct' | 'Shared' }[] = [
  { key: 'sal', name: 'Salaries', group: 'Manpower', type: 'Direct' },
  { key: 'ot', name: 'Overtime', group: 'Manpower', type: 'Direct' },
  { key: 'med', name: 'Medical and leave', group: 'Manpower', type: 'Direct' },
  { key: 'visa', name: 'Visa and insurance', group: 'Manpower', type: 'Direct' },
  { key: 'sub', name: 'Subcontractors', type: 'Direct' },
  { key: 'mat', name: 'Material', type: 'Direct' },
  { key: 'oth', name: 'Other direct cost', type: 'Direct' },
  { key: 'camp', name: 'Camps', type: 'Shared' },
  { key: 'trn', name: 'Transport', type: 'Shared' },
  { key: 'dep', name: 'Department cost', type: 'Shared' },
];
export const COST_KEYS = COST_LINES.map((l) => l.key);

export type DriverKey = 'mp' | Exclude<CostLineKey, 'sal' | 'ot' | 'med' | 'visa'>;
/** Rows of the P&L: the four manpower lines count as one driver. */
export const DRIVERS: { key: DriverKey; name: string; lines: CostLineKey[] }[] = [
  { key: 'mp', name: 'Manpower', lines: ['sal', 'ot', 'med', 'visa'] },
  ...COST_LINES.filter((l) => !l.group).map((l) => ({ key: l.key as DriverKey, name: l.name, lines: [l.key] })),
];

export const ROLE_NAMES: Record<RoleKey, string> = {
  commercial: 'Commercial team',
  hodSoft: 'HOD Soft services',
  hodMep: 'HOD MEP',
  hodHvac: 'HOD HVAC',
  headOps: 'Head of Operations',
  finance: 'AGFS finance team',
  headFinance: 'Head of Finance',
};

/** Sample list, to confirm. Picking a service fills in the HOD. */
export const SERVICES: { name: string; hod: HodKey }[] = [
  { name: 'Soft services (cleaning)', hod: 'hodSoft' },
  { name: 'MEP maintenance', hod: 'hodMep' },
  { name: 'HVAC maintenance', hod: 'hodHvac' },
  { name: 'Pest control', hod: 'hodSoft' },
  { name: 'Landscaping', hod: 'hodSoft' },
  { name: 'Security', hod: 'hodSoft' },
  { name: 'Waste management', hod: 'hodSoft' },
  { name: 'Helpers pool', hod: 'hodMep' },
];

/** Share of the revenue budget Commercial can approve alone. Sample value until the DOA is confirmed. */
export const COMMERCIAL_LIMIT = 0.03;

/** Cost lines typed as amounts. Salaries come from the manpower plan instead. */
export const OTHER_COST_LINES = COST_LINES.filter((l): l is typeof l & { key: Exclude<CostLineKey, 'sal'> } => l.key !== 'sal');

export const SOURCE_NAMES: Record<BudgetSource, string> = {
  'Won bid': 'Won bid in D365',
  'Copy of contract': 'Copied from a previous contract',
  'Excel upload': 'Uploaded costing sheet',
  'By hand': 'Entered by hand',
};
