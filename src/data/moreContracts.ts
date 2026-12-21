/** More sample contracts: one ready to activate, five in delivery, with more services, and one completed. And more won bids. Invented figures, in AED thousand. Not in the HTML prototype. */
import type { WonBid } from '../types/pnl.ts';
import { DEFAULTS, rolesOf, type Costs, type Roles, type Seed, type SeedJob } from './seed.ts';

const job = (code: string, service: string, hod: SeedJob['hod'], share: number, costs: SeedJob['costs'], roles: SeedJob['roles']): SeedJob => ({ code, service, hod, share, approval: 'Approved', costs, roles });
/** The usual story of a contract, newest first */
const story = (posted: number, hods: string[]): Seed['log'] => [
  ...[['2027-04-02', 'Mar 27'], ['2027-03-03', 'Feb 27'], ['2027-02-02', 'Jan 27']].slice(3 - posted).map(([date, month]): Seed['log'][number] => [date, 'Finance', `${month} actuals posted from D365, WMS and HCM`, 'Actuals']),
  ['2026-12-20', 'Commercial team', 'Contract activated. Stage moved to In delivery', 'Stage'],
  ...hods.map((hod): Seed['log'][number] => ['2026-12-17', hod, 'Budget and margin approved', 'Approved']),
  ['2026-12-16', 'Commercial team', `Sent to ${hods.length} HOD${hods.length === 1 ? '' : 's'} for approval`, 'Sent'],
  ['2026-12-11', 'Commercial team', 'Contract created', 'Created'],
];

/** Built from a won bid and approved by every HOD: activate it to show the start of a delivery. Its budget adds up to bid OPP-26-0428. */
const READY: Seed = {
  contract: { ...DEFAULTS, id: 'TFM-27-0023', name: 'Sunrise Medical Centre', client: 'Sunrise Health', type: 'Total FM', value: 7200, wonBid: 'OPP-26-0428', budgetSource: 'Won bid', status: 'Ready' },
  posted: 0,
  jobs: [
    job('01', 'Soft services (cleaning)', 'hodSoft', 45, { ot: 7, med: 6, visa: 6, mat: 18, sub: 15, camp: 14, trn: 11, oth: 5, dep: 3 }, [['Cleaners', 70, 1.6], ['Supervisors', 3, 4]]),
    job('02', 'MEP maintenance', 'hodMep', 35, { ot: 5, med: 5, visa: 5, mat: 28, sub: 24, camp: 7, trn: 6, oth: 4, dep: 3 }, [['Technicians', 20, 3.5], ['Helpers', 10, 1.6]]),
    job('03', 'Security', 'hodSoft', 20, { ot: 4, med: 3, visa: 3, mat: 1, sub: 0, camp: 5, trn: 3, oth: 1, dep: 1 }, [['Guards', 30, 2.4], ['Supervisors', 1, 4]]),
  ],
  log: [
    ['2026-12-20', 'HOD MEP', 'Share of 02 MEP maintenance approved (35%)', 'Approved'],
    ['2026-12-19', 'HOD Soft services', 'Shares of 01 Soft services and 03 Security approved (65%)', 'Approved'],
    ['2026-12-18', 'Commercial team', 'Sent to 2 HODs for approval', 'Sent'],
    ['2026-12-17', 'Commercial team', 'Budget loaded: Won bid in D365 · OPP-26-0428 costing sheet v2 (signed).xlsx', 'Note'],
    ['2026-12-16', 'Commercial team', 'Contract created from won bid OPP-26-0428', 'Created'],
  ],
};

export const MORE_SEEDS: Seed[] = [
  READY,
  {
    contract: { ...DEFAULTS, id: 'TFM-27-0018', name: 'Palm Court Residences', client: 'Palm Court Living', type: 'Total FM', value: 10800, approvedWorkingCapital: 1600, daysToInvoice: 5, daysToCollect: 30, status: 'Active' },
    posted: 3,
    jobs: [
      job('01', 'Soft services', 'hodSoft', 40, { ot: 10, med: 8, visa: 8, mat: 22, sub: 20, camp: 20, trn: 15, oth: 7, dep: 5 }, [['Cleaners', 90, 1.6], ['Supervisors', 4, 4]]),
      job('02', 'MEP maintenance', 'hodMep', 35, { ot: 8, med: 7, visa: 7, mat: 40, sub: 35, camp: 10, trn: 9, oth: 6, dep: 4 }, [['Technicians', 30, 3.5], ['Helpers', 15, 1.6]]),
      job('03', 'Landscaping', 'hodSoft', 25, { ot: 5, med: 5, visa: 5, mat: 35, sub: 15, camp: 12, trn: 10, oth: 5, dep: 3 }, [['Gardeners', 45, 1.7], ['Supervisors', 2, 4]]),
    ],
    log: story(3, ['HOD Soft services', 'HOD MEP']),
  },
  {
    contract: { ...DEFAULTS, id: 'TFM-27-0019', name: 'Lagoon Beach Resort', client: 'Lagoon Hospitality', type: 'Total FM', value: 16800, approvedWorkingCapital: 1200, daysToCollect: 60, status: 'Active' },
    posted: 2,
    jobs: [
      job('01', 'Soft services', 'hodSoft', 30, { ot: 12, med: 10, visa: 10, mat: 28, sub: 25, camp: 24, trn: 18, oth: 8, dep: 5 }, [['Cleaners', 110, 1.6], ['Supervisors', 6, 4]]),
      job('02', 'MEP maintenance', 'hodMep', 25, { ot: 8, med: 8, visa: 8, mat: 45, sub: 38, camp: 12, trn: 10, oth: 7, dep: 4 }, [['Technicians', 36, 3.5], ['Helpers', 18, 1.6]]),
      job('03', 'HVAC maintenance', 'hodHvac', 20, { ot: 8, med: 7, visa: 7, mat: 30, sub: 30, camp: 10, trn: 8, oth: 6, dep: 4 }, [['HVAC technicians', 28, 4.4]]),
      job('04', 'Landscaping', 'hodSoft', 15, { ot: 5, med: 5, visa: 5, mat: 30, sub: 15, camp: 10, trn: 9, oth: 4, dep: 3 }, [['Gardeners', 40, 1.7], ['Supervisors', 2, 4]]),
      job('05', 'Pest control', 'hodSoft', 10, { ot: 3, med: 3, visa: 3, mat: 28, sub: 6, camp: 5, trn: 7, oth: 3, dep: 2 }, [['Pest technicians', 18, 3]]),
    ],
    log: story(2, ['HOD Soft services', 'HOD MEP', 'HOD HVAC']),
  },
  {
    contract: { ...DEFAULTS, id: 'TFM-27-0021', name: 'Metro Logistics Hub', client: 'Metro Warehousing', type: 'Total FM', value: 8400, approvedWorkingCapital: 1300, daysToCollect: 45, status: 'Active' },
    posted: 2,
    jobs: [
      job('01', 'MEP maintenance', 'hodMep', 45, { ot: 8, med: 7, visa: 7, mat: 40, sub: 35, camp: 10, trn: 9, oth: 6, dep: 4 }, [['Technicians', 30, 3.5], ['Helpers', 15, 1.6]]),
      job('02', 'Security', 'hodSoft', 30, { ot: 8, med: 5, visa: 5, mat: 3, sub: 0, camp: 9, trn: 6, oth: 3, dep: 2 }, [['Guards', 50, 2.4], ['Supervisors', 2, 4.5]]),
      job('03', 'Waste management', 'hodSoft', 25, { ot: 4, med: 4, visa: 4, mat: 12, sub: 20, camp: 8, trn: 16, oth: 4, dep: 2 }, [['Waste operatives', 30, 1.7], ['Drivers', 8, 3]]),
    ],
    log: story(2, ['HOD Soft services', 'HOD MEP']),
  },
  {
    contract: { ...DEFAULTS, id: 'SS-27-0033', name: 'Crescent Park security', client: 'Crescent Properties', type: 'Single service', value: 5400, approvedWorkingCapital: 800, daysToCollect: 45, status: 'Active' },
    posted: 3,
    jobs: [job('01', 'Security', 'hodSoft', 100, { ot: 18, med: 11, visa: 11, mat: 5, sub: 0, camp: 18, trn: 12, oth: 4, dep: 4 }, [['Guards', 110, 2.4], ['Supervisors', 6, 4.5]])],
    log: story(3, ['HOD Soft services']),
  },
  {
    contract: { ...DEFAULTS, id: 'SS-27-0034', name: 'Green Valley landscaping', client: 'Green Valley Community', type: 'Single service', value: 2400, approvedWorkingCapital: 400, daysToInvoice: 5, daysToCollect: 30, status: 'Active' },
    posted: 3,
    jobs: [job('01', 'Landscaping', 'hodSoft', 100, { ot: 4, med: 5, visa: 5, mat: 30, sub: 10, camp: 12, trn: 10, oth: 4, dep: 3 }, [['Gardeners', 42, 1.7], ['Supervisors', 1, 4]])],
    log: story(3, ['HOD Soft services']),
  },
  {
    contract: { ...DEFAULTS, id: 'TFM-26-0008', name: 'Riverside Offices', client: 'Riverside Estates', type: 'Total FM', startMonth: '2026-01-01', value: 6000, approvedWorkingCapital: 900, daysToInvoice: 5, daysToCollect: 30, status: 'Completed' },
    posted: 12,
    jobs: [
      job('01', 'Soft services', 'hodSoft', 55, { ot: 7, med: 6, visa: 6, mat: 18, sub: 15, camp: 15, trn: 11, oth: 5, dep: 4 }, [['Cleaners', 75, 1.6], ['Supervisors', 3, 4]]),
      job('02', 'MEP maintenance', 'hodMep', 45, { ot: 6, med: 5, visa: 5, mat: 28, sub: 24, camp: 8, trn: 7, oth: 4, dep: 3 }, [['Technicians', 21, 3.5], ['Helpers', 10, 1.6]]),
    ],
    log: [
      ['2027-01-06', 'Commercial team', 'Contract completed', 'Stage'],
      ['2027-01-04', 'Finance', 'Dec 26 actuals posted. All 12 months have actuals', 'Actuals'],
      ['2025-12-18', 'Commercial team', 'Contract activated. Stage moved to In delivery', 'Stage'],
      ['2025-12-08', 'Commercial team', 'Contract created', 'Created'],
    ],
  },
];

const bid = (id: string, name: string, client: string, months: number, value: number, wonOn: string, sheet: number, services: [string, number][], roles: Roles, costs: Costs): WonBid => ({
  id, name, client, type: services.length > 1 ? 'Total FM' : 'Single service', startMonth: '2027-01-01', months, value, wonOn, file: `${id} costing sheet v${sheet} (signed).xlsx`, services, roles: rolesOf(roles), costs,
});

/** The first belongs to the contract that is ready. The others are free to make contracts from. */
export const MORE_BIDS: WonBid[] = [
  bid('OPP-26-0428', 'Sunrise Medical Centre', 'Sunrise Health', 12, 7200, '2026-12-07', 2, [['Soft services (cleaning)', 45], ['MEP maintenance', 35], ['Security', 20]],
    [['Cleaners', 70, 1.6], ['Technicians', 20, 3.5], ['Helpers', 10, 1.6], ['Guards', 30, 2.4], ['Supervisors', 4, 4]], { ot: 16, med: 14, visa: 14, mat: 47, sub: 39, oth: 10, camp: 26, trn: 20, dep: 7 }),
  bid('OPP-26-0455', 'Skyline Business Tower', 'Skyline Assets', 24, 18000, '2026-12-15', 3, [['Soft services (cleaning)', 40], ['MEP maintenance', 35], ['HVAC maintenance', 25]],
    [['Cleaner', 90, 2.1], ['MEP technician', 45, 3.4], ['HVAC technician', 15, 4.4], ['Supervisor', 8, 6]], { ot: 16, med: 11, visa: 10, mat: 34, sub: 40, oth: 9, camp: 20, trn: 14, dep: 5 }),
  bid('OPP-26-0458', 'Bright Minds School', 'Bright Minds Education', 12, 2400, '2026-12-15', 1, [['Soft services (cleaning)', 100]],
    [['Cleaner', 52, 2.1], ['Supervisor', 2, 5.5]], { ot: 4, med: 3, visa: 3, mat: 12, sub: 0, oth: 3, camp: 9, trn: 7, dep: 2 }),
  bid('OPP-26-0460', 'Harbour Gate Mall security', 'Harbour Gate Retail', 12, 4200, '2026-12-16', 2, [['Security', 100]],
    [['Guard', 85, 2.4], ['Supervisor', 5, 4.5]], { ot: 14, med: 8, visa: 8, mat: 4, sub: 0, oth: 3, camp: 14, trn: 9, dep: 3 }),
  bid('OPP-26-0463', 'Garden Walk landscaping', 'Garden Walk Community', 12, 1800, '2026-12-17', 1, [['Landscaping', 100]],
    [['Gardener', 42, 1.7], ['Supervisor', 1, 4.5]], { ot: 3, med: 3, visa: 3, mat: 18, sub: 8, oth: 2, camp: 7, trn: 6, dep: 2 }),
  bid('OPP-26-0466', 'Coral Bay Hotel', 'Coral Bay Hospitality', 24, 21600, '2026-12-18', 4, [['Soft services (cleaning)', 40], ['MEP maintenance', 30], ['HVAC maintenance', 20], ['Pest control', 10]],
    [['Cleaner', 110, 2.1], ['MEP technician', 40, 3.4], ['HVAC technician', 22, 4.4], ['Pest technician', 6, 3], ['Supervisor', 9, 6]], { ot: 20, med: 14, visa: 12, mat: 52, sub: 58, oth: 12, camp: 26, trn: 17, dep: 6 }),
  bid('OPP-26-0469', 'Northpoint Warehouses', 'Northpoint Logistics', 12, 9000, '2026-12-20', 2, [['Security', 35], ['MEP maintenance', 40], ['Waste management', 25]],
    [['Guard', 60, 2.4], ['MEP technician', 40, 3.4], ['Waste operative', 35, 1.7], ['Driver', 10, 3], ['Supervisor', 6, 6]], { ot: 16, med: 11, visa: 10, mat: 44, sub: 60, oth: 10, camp: 21, trn: 24, dep: 5 }),
];
