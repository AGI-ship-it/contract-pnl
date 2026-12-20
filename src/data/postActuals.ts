/** Sample actuals, as D365, WMS and HCM would send them. Made up for the prototype: the real tool reads them. */
import { forecastValue, openBook } from '../lib/pnl/calc.ts';
import { monthAt, monthIndex, round1, sum } from '../lib/pnl/format.ts';
import { COST_KEYS } from '../lib/pnl/reference.ts';
import type { CostLineKey, DeployedHeadcount, MonthlyActual, PnlData } from '../types/pnl.ts';

/** How cost and revenue run against budget, by position of the sub-job */
const COST_RUN: Partial<Record<CostLineKey, number>>[] = [{ ot: 1.4, mat: 1.02 }, { mat: 1.15, sub: 1.05, ot: 1.1 }, { trn: 0.95 }];
const REVENUE_RUN = [0.97, 1, 1];
/** Contracts that run to plan: other costs at this share of budget, revenue in full */
const ON_PLAN: Record<string, number> = { 'TFM-27-0018': 0.96, 'SS-27-0034': 0.95, 'TFM-27-0021': 0.99, 'TFM-26-0008': 0.98 };
/** Heads added (or lost) each month against the plan */
const HEAD_DRIFT: Record<string, number> = {
  'TFM-27-0012-01|Cleaners': 2,
  'TFM-27-0012-02|Technicians': 0.5,
  'TFM-27-0012-03|HVAC technicians': -0.4,
  'SS-27-0031-01|Cleaners': 1,
  'TFM-27-0018-01|Cleaners': -0.7,
  'TFM-27-0018-02|Technicians': -0.3,
  'SS-27-0034-01|Gardeners': -0.4,
  'TFM-27-0019-04|Gardeners': 1,
  'TFM-27-0019-05|Pest technicians': -0.5,
  'TFM-27-0021-02|Guards': 0.5,
  'SS-27-0033-01|Guards': 1,
};
/** Actual cost per head against plan */
export const PAY_RUN = 1.01;

/**
 * Post the next month of a contract. Forecast values typed for that month are dropped, as in the prototype.
 * With `follow`, as in the app, a month the user changed comes in as forecast, so a fix still counts after posting.
 */
export function postNextMonth(data: PnlData, contractId: string, follow = false): PnlData {
  const b = openBook(data, contractId);
  const m = b.posted;
  if (m >= b.n) return data;
  const month = monthAt(b.contract, m);
  const onPlan = ON_PLAN[contractId] as number | undefined;
  const actuals: MonthlyActual[] = [];
  const changed = follow && b.subJobs.some((j) => [...COST_KEYS, 'rev' as const].some((line) => b.manual(j.id, line, m) !== undefined));
  const planned = (subJobId: string, line: CostLineKey | 'rev') => (changed ? round1(forecastValue(b, subJobId, line, m)) : undefined);
  const headcounts: DeployedHeadcount[] = [];

  b.subJobs.forEach((job, j) => {
    const subJobId = job.id;
    const roles = data.manpower.filter((r) => r.subJobId === subJobId);
    const extra = data.staff.filter((r) => r.subJobId === subJobId && r.status === 'Approved' && m >= monthIndex(b.contract, r.fromMonth));
    const deployed = roles.map((r) => Math.round(r.headcount + (HEAD_DRIFT[`${subJobId}|${r.role}`] ?? 0) * (m + 1) + sum(extra.filter((x) => x.role === r.role).map((x) => x.headcount))));
    roles.forEach((r, k) => headcounts.push({ subJobId, month, role: r.role, headcount: deployed[k] }));

    COST_KEYS.forEach((line, i) => {
      const wiggle = 1 + (((m * 7 + i * 3 + j * 5) % 5) - 2) * 0.012;
      const amount = line === 'sal'
        ? sum(roles.map((r, k) => deployed[k] * r.costPerHead * PAY_RUN))
          + sum(extra.filter((x) => !roles.some((r) => r.role === x.role)).map((x) => x.headcount * x.costPerHead))
        : b.budget(subJobId, line) * (onPlan ?? COST_RUN[j % 3][line] ?? 1) * wiggle;
      actuals.push({ subJobId, month, line, amount: planned(subJobId, line) ?? round1(amount), source: line === 'sal' ? 'HCM' : 'D365' });
    });
    actuals.push({ subJobId, month, line: 'rev', amount: planned(subJobId, 'rev') ?? round1(b.budget(subJobId, 'rev') * (onPlan ? 1 : REVENUE_RUN[j % 3])), source: 'D365' });
  });

  const ids = new Set(b.subJobs.map((j) => j.id));
  return {
    ...data,
    contracts: data.contracts.map((c) => (c.id === contractId ? { ...c, monthsPosted: m + 1 } : c)),
    actuals: [...data.actuals, ...actuals],
    headcounts: [...data.headcounts, ...headcounts],
    forecast: data.forecast.filter((f) => !(ids.has(f.subJobId) && f.month === month)),
  };
}
