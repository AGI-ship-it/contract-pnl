/** The four sample contracts of the prototype. Invented figures, in AED thousand. */
import { openBook } from '../lib/pnl/calc.ts';
import { monthAt, round1 } from '../lib/pnl/format.ts';
import type { BudgetLine, Collection, ManpowerRole, PnlData, SubJob, WonBid } from '../types/pnl.ts';
import { MORE_BIDS, MORE_SEEDS } from './moreContracts.ts';
import { postNextMonth } from './postActuals.ts';
import { DEFAULTS, rolesOf, type Seed, type SeedJob } from './seed.ts';

const SEEDS: Seed[] = [
  {
    contract: { ...DEFAULTS, id: 'TFM-27-0012', name: 'Harbour Tower total FM', client: 'Harbour Estates', type: 'Total FM', value: 14400, approvedWorkingCapital: 800, daysToInvoice: 12, daysToCollect: 95, status: 'Active' },
    posted: 2,
    jobs: [
      { code: '01', service: 'Soft services', hod: 'hodSoft', share: 34, approval: 'Approved', costs: { ot: 20, med: 15, visa: 15, mat: 25, sub: 30, camp: 25, trn: 20, oth: 10, dep: 6 }, roles: [['Cleaners', 100, 1.6], ['Supervisors', 6, 4]] },
      { code: '02', service: 'MEP maintenance', hod: 'hodMep', share: 38, approval: 'Approved', costs: { ot: 20, med: 15, visa: 15, mat: 50, sub: 60, camp: 20, trn: 18, oth: 12, dep: 7 }, roles: [['Technicians', 40, 3.5], ['Helpers', 25, 1.6]] },
      { code: '03', service: 'HVAC maintenance', hod: 'hodHvac', share: 28, approval: 'Approved', costs: { ot: 10, med: 8, visa: 8, mat: 20, sub: 30, camp: 12, trn: 10, oth: 8, dep: 5 }, roles: [['HVAC technicians', 30, 4.4]] },
    ],
    log: [
      ['2027-03-03', 'Finance', 'Feb 27 actuals posted from D365, WMS and HCM', 'Actuals'],
      ['2027-02-02', 'Finance', 'Jan 27 actuals posted from D365, WMS and HCM', 'Actuals'],
      ['2026-12-20', 'Commercial team', 'Contract activated. Stage moved to In delivery', 'Stage'],
      ['2026-12-18', 'HOD HVAC', 'Share of 03 HVAC maintenance approved (28%)', 'Approved'],
      ['2026-12-17', 'HOD MEP', 'Share of 02 MEP maintenance approved (38%)', 'Approved'],
      ['2026-12-17', 'HOD Soft services', 'Share of 01 Soft services approved (34%)', 'Approved'],
      ['2026-12-16', 'Commercial team', 'Sent to 3 HODs for approval', 'Sent'],
      ['2026-12-12', 'Commercial team', 'Contract created', 'Created'],
    ],
  },
  {
    contract: { ...DEFAULTS, id: 'SS-27-0031', name: 'Northgate schools cleaning', client: 'Northgate Education', type: 'Single service', value: 3600, approvedWorkingCapital: 300, status: 'Active' },
    posted: 3,
    jobs: [
      { code: '01', service: 'Cleaning', hod: 'hodSoft', share: 100, approval: 'Approved', costs: { ot: 10, med: 6, visa: 6, mat: 15, sub: 0, camp: 15, trn: 12, oth: 5, dep: 3 }, roles: [['Cleaners', 90, 1.6], ['Supervisors', 4, 4]] },
    ],
    log: [
      ['2027-04-02', 'Finance', 'Mar 27 actuals posted', 'Actuals'],
      ['2026-12-20', 'Commercial team', 'Contract activated', 'Stage'],
      ['2026-12-15', 'HOD Soft services', 'Share of 01 Cleaning approved (100%)', 'Approved'],
      ['2026-12-10', 'Commercial team', 'Contract created', 'Created'],
    ],
  },
  {
    contract: { ...DEFAULTS, id: 'TFM-27-0015', name: 'Marina Mall facilities', client: 'Marina Retail Group', type: 'Total FM', value: 9600, months: 24, status: 'Waiting' },
    posted: 0,
    jobs: [
      { code: '01', service: 'Soft services', hod: 'hodSoft', share: 60, approval: 'Waiting', costs: { ot: 8, med: 6, visa: 6, mat: 20, sub: 15, camp: 12, trn: 10, oth: 5, dep: 3 }, roles: [['Cleaners', 60, 1.6]] },
      { code: '02', service: 'MEP maintenance', hod: 'hodMep', share: 40, approval: 'Approved', costs: { ot: 6, med: 5, visa: 5, mat: 30, sub: 25, camp: 8, trn: 6, oth: 4, dep: 2 }, roles: [['Technicians', 25, 3.5]] },
    ],
    log: [
      ['2026-12-18', 'HOD MEP', 'Share of 02 MEP maintenance approved (40%)', 'Approved'],
      ['2026-12-17', 'Commercial team', 'Sent to 2 HODs for approval', 'Sent'],
      ['2026-12-14', 'Commercial team', 'Contract created', 'Created'],
    ],
  },
  {
    // New: its budget is connected from the won bid in the next stage
    contract: { ...DEFAULTS, id: 'TFM-27-0016', name: 'City Hospital MEP', client: 'City Health Care', type: 'Single service', value: 4800, wonBid: 'OPP-26-0412', status: 'New' },
    posted: 0,
    jobs: [{ code: '01', service: 'MEP maintenance', hod: 'hodMep', share: 100, approval: 'Draft' }],
    log: [
      ['2026-12-19', 'Commercial team', 'Contract created', 'Created'],
    ],
  },
];

const WON_BIDS: WonBid[] = [
  { id: 'OPP-26-0412', name: 'City Hospital MEP', client: 'City Health Care', type: 'Single service', startMonth: '2027-01-01', months: 12, value: 4800, wonOn: '2026-12-02', file: 'TFM-27-0016 costing sheet v3 (signed).xlsx', roles: rolesOf([['MEP technician', 55, 3.2], ['Supervisor', 4, 6], ['Engineer', 1, 9]]), costs: { ot: 12, med: 9, visa: 8, mat: 40, sub: 35, oth: 8, camp: 12, trn: 8, dep: 3 } },
  { id: 'OPP-26-0437', name: 'Al Barsha Office Park', client: 'Barsha Properties', type: 'Total FM', startMonth: '2027-01-01', months: 24, value: 13200, wonOn: '2026-12-09', file: 'OPP-26-0437 costing sheet v2 (signed).xlsx', roles: rolesOf([['Cleaner', 70, 2.1], ['MEP technician', 30, 3.4], ['Supervisor', 6, 6]]), costs: { ot: 18, med: 12, visa: 10, mat: 38, sub: 52, oth: 9, camp: 22, trn: 15, dep: 5 } },
  { id: 'OPP-26-0451', name: 'Creek Harbour Residences', client: 'Creek Living', type: 'Single service', startMonth: '2027-01-01', months: 12, value: 3000, wonOn: '2026-12-14', file: 'OPP-26-0451 costing sheet v1 (signed).xlsx', roles: rolesOf([['Cleaner', 75, 2.1], ['Supervisor', 3, 5.5]]), costs: { ot: 6, med: 4, visa: 4, mat: 14, sub: 0, oth: 3, camp: 10, trn: 7, dep: 2 } },
];

/** The four contracts of the prototype, with the first months posted. The tests compare these with it. */
export function createMockData(seeds: Seed[] = SEEDS, bids: WonBid[] = WON_BIDS): PnlData {
  /** The signed budget of a contract made from a bid */
  const signed = (s: Seed) => { const from = bids.find((b) => b.id === s.contract.wonBid); return from && { file: from.file, total: { roles: from.roles, costs: from.costs } }; };
  const jobId = (s: Seed, j: SeedJob) => `${s.contract.id}-${j.code}`;
  const versionId = (s: Seed) => `${s.contract.id}-v1`;
  const withBudget = seeds.filter((s) => s.jobs.some((j) => j.costs));
  let data: PnlData = {
    contracts: seeds.map((s) => ({ ...s.contract })),
    subJobs: seeds.flatMap((s) => s.jobs.map((j): SubJob => ({ id: jobId(s, j), contractId: s.contract.id, code: j.code, service: j.service, hod: j.hod, revenueShare: j.share, approval: j.approval }))),
    budgetVersions: withBudget.map((s) => ({ id: versionId(s), contractId: s.contract.id, version: 1, status: ['Ready', 'Active', 'Completed'].includes(s.contract.status) ? 'Approved' : 'Waiting', needsHeadOfFinance: false, ...signed(s) })),
    budgetLines: seeds.flatMap((s) => s.jobs.flatMap((j) => Object.entries(j.costs ?? {}).map(([costLine, monthlyAmount]) => ({ subJobId: jobId(s, j), costLine: costLine as BudgetLine['costLine'], monthlyAmount, budgetVersionId: versionId(s) })))),
    manpower: seeds.flatMap((s) => s.jobs.flatMap((j) => rolesOf(j.roles ?? []).map((r): ManpowerRole => ({ subJobId: jobId(s, j), ...r })))),
    actuals: [], headcounts: [], forecast: [], collections: [],
    revisions: [{
      id: 'REV-0001', subJobId: 'TFM-27-0012-02', amount: 520, fromMonth: '2027-03-01', reason: 'Chiller parts above budget', effect: 'Above the Commercial limit', status: 'Pending',
      steps: [{ role: 'commercial', status: 'Approved' }, { role: 'headFinance', status: 'Pending' }],
    }],
    workingCapital: [], staff: [],
    wonBids: structuredClone(bids),
    gaps: [], changes: [], alertStatus: {},
    log: seeds.flatMap((s) => s.log.map(([timestamp, actor, summary, type], i) => ({ id: `${s.contract.id}-log-${i}`, recordId: s.contract.id, type, actor, timestamp, summary }))),
  };
  for (const s of seeds) for (let i = 0; i < s.posted; i++) data = postNextMonth(data, s.contract.id);
  return { ...data, collections: lateCollections(data) };
}

/** Harbour Tower's client has not paid February yet. It is expected in March, on top of the March invoice. */
export function lateCollections(data: PnlData): Collection[] {
  const c = data.contracts.find((x) => x.id === 'TFM-27-0012');
  if (c?.monthsPosted !== 2) return [];
  const b = openBook(data, c.id);
  return b.subJobs.flatMap((j) => [
    { subJobId: j.id, month: monthAt(c, 1), amount: 0 },
    { subJobId: j.id, month: monthAt(c, 2), amount: round1(b.actual(j.id, 'rev', 1) + b.budget(j.id, 'rev')) },
  ]);
}

/** What the app starts with: the prototype's four contracts, one ready to activate, five more in delivery and one completed. */
export const createSampleData = () => createMockData([...SEEDS, ...MORE_SEEDS], [...WON_BIDS, ...MORE_BIDS]);

/** One contract of every stage, in stage order: what the Pinned menu starts with */
export const PINNED = ['TFM-27-0016', 'TFM-27-0015', 'TFM-27-0012', 'TFM-26-0008'];

/** Add the extra sample contracts and won bids to data saved before they existed. Everything the user did stays. */
export function addMoreContracts(data: PnlData): PnlData {
  const more = createMockData(MORE_SEEDS.filter((s) => !data.contracts.some((c) => c.id === s.contract.id)), MORE_BIDS);
  return {
    ...data,
    contracts: [...data.contracts, ...more.contracts], subJobs: [...data.subJobs, ...more.subJobs],
    budgetVersions: [...data.budgetVersions, ...more.budgetVersions], budgetLines: [...data.budgetLines, ...more.budgetLines],
    manpower: [...data.manpower, ...more.manpower], actuals: [...data.actuals, ...more.actuals], headcounts: [...data.headcounts, ...more.headcounts],
    wonBids: [...data.wonBids, ...more.wonBids.filter((b) => !data.wonBids.some((x) => x.id === b.id))],
    log: [...data.log, ...more.log],
  };
}
