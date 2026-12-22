/** The four stages of a contract, what each one still needs, and who acts next. */
import type { Contract, PnlData, RoleKey, SubJob } from '../../types/pnl.ts';
import { openBook, type Book } from './calc.ts';
import { monthAt, monthShort, sum } from './format.ts';
import { COST_KEYS, ROLE_NAMES } from './reference.ts';

export const STAGES = [
  { name: 'Create', hint: 'Contract details' },
  { name: 'Sub Jobs & Budget', hint: 'Split, budget, HOD approval' },
  { name: 'In delivery', hint: 'Monthly P&L and forecast' },
  { name: 'Completed', hint: 'Final P&L' },
];
const STAGE_OF: Record<Contract['status'], number> = { New: 0, Draft: 1, Waiting: 1, Ready: 1, Active: 2, Completed: 3 };
export const stageOf = (c: Contract) => STAGE_OF[c.status];

export const jobsOf = (data: PnlData, contractId: string) => data.subJobs.filter((j) => j.contractId === contractId);
export const versionOf = (data: PnlData, contractId: string) => data.budgetVersions.find((v) => v.contractId === contractId);

/** The HODs in the order they approve: the order of their sub-jobs. */
export const approvalOrder = (data: PnlData, contractId: string) => [...new Set(jobsOf(data, contractId).map((j) => j.hod))];

/** The Head of Finance answers last, when every HOD has accepted. */
export const financeTurn = (data: PnlData, contractId: string) =>
  versionOf(data, contractId)?.financeApproval === 'Pending' && jobsOf(data, contractId).every((j) => j.approval === 'Approved');

/** A sub-job's monthly revenue, cost and margin in the budget. */
export function subJobBudget(b: Book, subJobId: string) {
  const revenue = b.budget(subJobId, 'rev');
  const manpower = b.budget(subJobId, 'sal');
  const other = sum(COST_KEYS.filter((l) => l !== 'sal').map((l) => b.budget(subJobId, l)));
  const cost = manpower + other;
  return { revenue, manpower, other, cost, marginPct: revenue ? ((revenue - cost) / revenue) * 100 : 0 };
}

export function contractBudget(b: Book) {
  const revenue = b.n ? b.contract.value / b.n : 0;
  const cost = sum(b.subJobs.map((j) => subJobBudget(b, j.id).cost));
  return { revenue, cost, marginPct: revenue && cost ? ((revenue - cost) / revenue) * 100 : null, shares: sum(b.subJobs.map((j) => j.revenueShare)) };
}

export interface Check { label: string; done: boolean }
export function stageChecks(data: PnlData, c: Contract, stage: number): Check[] {
  const b = openBook(data, c.id);
  const jobs = b.subJobs;
  switch (stage) {
    case 0: return [
      { label: 'Contract name', done: !!c.name.trim() }, { label: 'Client', done: !!c.client.trim() },
      { label: 'Contract value', done: c.value > 0 }, { label: 'Start and duration', done: c.months >= 3 && c.months <= 36 },
    ];
    case 1: return [
      { label: 'Sub-jobs with a service', done: jobs.length > 0 && jobs.every((j) => !!j.service) },
      { label: 'Revenue shares add up to 100%', done: contractBudget(b).shares === 100 },
      { label: 'Cost budget entered', done: contractBudget(b).cost > 0 },
      { label: 'Manpower plan entered', done: data.manpower.some((r) => jobs.some((j) => j.id === r.subJobId)) },
      { label: 'Shares approved by every HOD', done: jobs.every((j) => j.approval === 'Approved') && c.status !== 'Draft' },
      ...(versionOf(data, c.id)?.needsHeadOfFinance ? [{ label: 'Budget approved by the Head of Finance', done: versionOf(data, c.id)?.financeApproval === 'Approved' }] : []),
    ];
    case 2: return [{ label: `Months with actuals: ${c.monthsPosted} of ${c.months}`, done: c.monthsPosted >= c.months }];
    default: return [{ label: 'Contract completed', done: c.status === 'Completed' }];
  }
}

/** The one thing to do now, and the role that does it. */
export function nextStep(data: PnlData, c: Contract): { text: string; role: RoleKey; by: string } | null {
  const one = (text: string, role: RoleKey, by = ROLE_NAMES[role]) => ({ text, role, by });
  switch (c.status) {
    case 'New': return one('Fill in the contract details, then move to Sub Jobs & Budget', 'commercial');
    case 'Draft': return one('Connect the budget, split it into sub-jobs, then send it for approval', 'commercial');
    case 'Waiting': {
      const waiting = jobsOf(data, c.id).filter((j: SubJob) => j.approval === 'Waiting');
      return waiting.length
        ? one(`${[...new Set(waiting.map((j) => ROLE_NAMES[j.hod]))].join(' and ')} approves their share`, waiting[0].hod)
        : one('Head of Finance approves the budget. It has no signed bid', 'headFinance');
    }
    case 'Ready': return one('Activate the contract to start delivery', 'commercial');
    case 'Active': return c.monthsPosted < c.months
      ? one(`Post the ${monthShort(monthAt(c, c.monthsPosted))} actuals from D365, WMS and HCM`, 'finance')
      : one('All months have actuals posted. Complete the contract', 'commercial');
    case 'Completed': return null;
  }
}
