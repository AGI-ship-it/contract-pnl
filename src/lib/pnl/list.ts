/** One row of the contracts list. */
import type { Contract, PnlData, RoleKey } from '../../types/pnl.ts';
import { inDelivery, isHod, viewsFor } from './access.ts';
import { computeBilling, computePnl, openBook } from './calc.ts';
import { marginState } from './forecast.ts';
import { sum } from './format.ts';

const share = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

/** Figures in AED thousand. A HOD gets the figures of their own sub-jobs. Null until the contract is in delivery. */
export function contractFigures(data: PnlData, role: RoleKey, c: Contract) {
  if (!inDelivery(c)) return null;
  const b = openBook(data, c.id);
  const rows = viewsFor(data, role, c.id).map((v) => { const p = computePnl(b, v); return { p, bill: computeBilling(b, p) }; });
  const total = (f: (r: (typeof rows)[number]) => number) => sum(rows.map(f));
  const earned = total(({ p }) => sum(p.revenue.slice(0, p.posted)));
  const actualCost = total(({ p }) => sum(p.totalCost.slice(0, p.posted)));
  const revenue = total(({ p }) => p.sums.revenue);
  const cost = total(({ p }) => p.sums.cost);
  const plan = total(({ p }) => p.sums.revenueBudget);
  const workingCapital = total(({ bill }) => bill.workingCapitalRequired);
  const behind = share(revenue - cost, revenue) < share(plan - total(({ p }) => p.sums.costBudget), plan) - 0.05;
  return {
    // Behind, but changes to the forecast already close part of the gap
    fixing: behind && viewsFor(data, role, c.id).some((v) => marginState(data, c.id, v) === 'warn'),
    actualCost, estimateToComplete: cost - actualCost, invoiced: total(({ bill }) => bill.invoicedToDate),
    workingCapital, overWorkingCapital: !isHod(role) && workingCapital > b.approvedWorkingCapital,
    toDatePct: c.monthsPosted ? share(earned - actualCost, earned) : null, forecastPct: share(revenue - cost, revenue), targetPct: share(plan - total(({ p }) => p.sums.costBudget), plan),
  };
}
export const contractValue = (data: PnlData, role: RoleKey, c: Contract) =>
  (isHod(role) ? (c.value * sum(data.subJobs.filter((j) => j.contractId === c.id && j.hod === role).map((j) => j.revenueShare))) / 100 : c.value);
