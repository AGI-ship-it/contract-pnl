/** Headcount and manpower cost of one month, budget against deployed. */
import type { Contract, PnlData } from '../../types/pnl.ts';
import { PAY_RUN } from '../../data/postActuals.ts';
import { monthAt, sum } from './format.ts';

export function manpowerRows(data: PnlData, c: Contract, subJobIds: string[]) {
  const month = monthAt(c, Math.max(0, c.monthsPosted - 1));
  return subJobIds.flatMap((subJobId) => data.manpower.filter((r) => r.subJobId === subJobId).map((r) => {
    const extra = sum(data.staff.filter((x) => x.subJobId === subJobId && x.role === r.role && x.status === 'Approved' && x.fromMonth <= month).map((x) => x.headcount));
    const deployed = c.monthsPosted ? data.headcounts.find((h) => h.subJobId === subJobId && h.role === r.role && h.month === month)?.headcount ?? null : null;
    return { subJobId, role: r.role, budget: r.headcount, extra, deployed, costPerHead: r.costPerHead, budgetCost: r.headcount * r.costPerHead, actualCost: deployed === null ? null : deployed * r.costPerHead * PAY_RUN };
  }));
}
