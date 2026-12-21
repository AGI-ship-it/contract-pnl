/** The figures behind the Dashboard: tiles, the six charts, the trend and the margin by contract. AED thousand. */
import type { HodKey, PnlData, RoleKey } from '../../types/pnl.ts';
import { inDelivery, isActive, viewsFor, visibleContracts, visibleSubJobs } from './access.ts';
import { computeBilling, computePnl, openBook, type View } from './calc.ts';
import { marginState } from './forecast.ts';
import { monthAt, monthIndex, sum } from './format.ts';
import type { DriverKey } from './reference.ts';

const share = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

/** Contracts in delivery, with the P&Ls this role may see. */
const delivered = (data: PnlData, role: RoleKey, only?: string) => visibleContracts(data, role).filter((c) => (only ? c.id === only && inDelivery(c) : isActive(c))).map((contract) => {
  const b = openBook(data, contract.id);
  return { contract, b, pnls: viewsFor(data, role, contract.id).map((v) => computePnl(b, v)) };
});

export function dashboardTiles(data: PnlData, role: RoleKey) {
  const all = delivered(data, role);
  const rows = all.flatMap(({ b, pnls }) => pnls.map((p) => ({ p, bill: computeBilling(b, p) })));
  const total = (f: (r: (typeof rows)[number]) => number) => sum(rows.map(f));
  const value = total(({ p }) => p.sums.revenueBudget);
  const actualCost = total(({ p }) => sum(p.totalCost.slice(0, p.posted)));
  const earned = total(({ p }) => sum(p.revenue.slice(0, p.posted)));
  const revenue = total(({ p }) => p.sums.revenue);
  return {
    contracts: all.length, value, actualCost,
    invoiced: total(({ bill }) => bill.invoicedToDate),
    collected: total(({ bill }) => bill.collectedToDate),
    workingCapital: total(({ p }) => p.workingCapitalNeeded),
    toDatePct: share(earned - actualCost, earned),
    forecastPct: share(revenue - total(({ p }) => p.sums.cost), revenue),
    targetPct: share(value - total(({ p }) => p.sums.costBudget), value),
  };
}

// ── Overview: six charts, one row per sub-job ────────────────────────────────

export type Compare = 'actual' | 'budget' | 'delta' | 'etc' | 'forecast';
/** `about` ends the description of a chart: what the Compare choice shows */
export const COMPARE: { key: Compare; label: string; note: string; about: string }[] = [
  { key: 'actual', label: 'Actuals', note: 'Months with actuals posted', about: 'Now showing actuals: only the months posted so far.' },
  { key: 'budget', label: 'Budget', note: 'Whole contract', about: 'Now showing the budget for the whole contract.' },
  { key: 'delta', label: 'Delta', note: 'Forecast minus budget', about: 'Now showing the difference: forecast minus budget.' },
  { key: 'etc', label: 'ETC', note: 'Months left', about: 'Now showing the estimate to complete: only the months left.' },
  { key: 'forecast', label: 'Forecast (Actuals + ETC)', note: 'Whole contract', about: 'Now showing the whole contract: actuals so far plus the forecast for the months left.' },
];

export interface Slicers { contracts: string[]; services: string[]; hods: HodKey[] }
export const NO_SLICERS: Slicers = { contracts: [], services: [], hods: [] };

export interface OverviewRow {
  contractId: string;
  service: string;
  revenue: number;
  margin: number;
  marginPct: number;
  manpowerPct: number;
  targetPct: number;
  cost: { manpower: number; sub: number; mat: number; oth: number; shared: number };
  invoices: { collected: number; notDue: number; overdue: number; toInvoice: number };
}

/** Days after sending when an unpaid invoice counts as overdue */
const OVERDUE_DAYS = 90;

export function overviewRows(data: PnlData, role: RoleKey, compare: Compare, pick: Slicers): OverviewRow[] {
  const on = <T,>(list: T[], v: T) => !list.length || list.includes(v);
  const active = new Set(data.contracts.filter((c) => isActive(c) || (inDelivery(c) && pick.contracts.includes(c.id))).map((c) => c.id));
  return visibleSubJobs(data, role)
    .filter((j) => active.has(j.contractId) && on(pick.contracts, j.contractId) && on(pick.services, j.service) && on(pick.hods, j.hod))
    .map((j) => {
      const b = openBook(data, j.contractId);
      const p = computePnl(b, j.id);
      const bill = computeBilling(b, p);
      const take = (values: number[], budget: number[]) => {
        const actual = sum(values.slice(0, p.posted));
        const etc = sum(values.slice(p.posted));
        const plan = sum(budget);
        return { actual, etc, forecast: actual + etc, budget: plan, delta: actual + etc - plan }[compare];
      };
      const drivers = (keys: DriverKey[]) => sum(p.drivers.filter((d) => keys.includes(d.key)).map((d) => take(d.values, d.budget)));
      const revenue = take(p.revenue, p.revenueBudget);
      const margin = revenue - take(p.totalCost, p.totalBudget);
      const manpower = drivers(['mp']);
      const mp = p.drivers[0];
      const overdue = sum(bill.invoices.filter((i) => i.sent && !i.paid && (p.posted - i.sentAt) * 30 > OVERDUE_DAYS).map((i) => i.amount));
      const isDelta = compare === 'delta';
      return {
        contractId: j.contractId, service: j.service, revenue, margin, targetPct: p.targetPct,
        // A difference between percentages is in points, not a share of the revenue difference
        marginPct: isDelta ? p.forecastPct - p.targetPct : share(margin, revenue),
        manpowerPct: isDelta ? share(sum(mp.values), p.sums.revenue) - share(sum(mp.budget), p.sums.revenueBudget) : share(manpower, revenue),
        cost: { manpower, sub: drivers(['sub']), mat: drivers(['mat']), oth: drivers(['oth']), shared: drivers(['camp', 'trn', 'dep']) },
        invoices: { collected: bill.collectedToDate, notDue: Math.max(0, bill.receivables - overdue), overdue, toInvoice: Math.max(0, bill.wip) },
      };
    });
}

/** Average of a percentage, weighted by revenue. */
export function weighted(rows: OverviewRow[], f: (r: OverviewRow) => number): number {
  const revenue = sum(rows.map((r) => r.revenue));
  if (revenue) return sum(rows.map((r) => f(r) * r.revenue)) / revenue;
  return rows.length ? sum(rows.map(f)) / rows.length : 0;
}

// ── Trend and margin by contract ─────────────────────────────────────────────

export type Metric = 'manpowerPct' | 'cost' | 'margin' | 'cash';
export const METRICS: { key: Metric; label: string; about: string }[] = [
  { key: 'manpowerPct', label: 'Manpower as % of revenue', about: 'Manpower cost each month as a share of that month’s revenue. Lower is better.' },
  { key: 'cost', label: 'Total cost a month', about: 'All costs added up for each month.' },
  { key: 'margin', label: 'Accumulated margin', about: 'Revenue minus cost, added up month after month from the start.' },
  { key: 'cash', label: 'Accumulated cash', about: 'Invoices sent minus cost paid, added up month after month from the start. Invoices go out the month after the work. Below zero means working capital is needed.' },
];

export interface Trend { months: string[]; posted: number; values: number[]; budget: number[] | null; unit: '' | '%' }

/** All contracts in delivery added up by calendar month, or one P&L of one contract. */
export function trend(data: PnlData, role: RoleKey, metric: Metric, only?: { contractId: string; view: View }): Trend | null {
  const all = delivered(data, role, only?.contractId).map((d) => (only ? { ...d, pnls: [computePnl(d.b, only.view)] } : d));
  if (!all.length) return null;
  const first = all.map(({ contract }) => contract).reduce((a, c) => (c.startMonth < a.startMonth ? c : a));
  const items = all.flatMap(({ contract, pnls }) => pnls.map((p) => ({ p, at: monthIndex(first, contract.startMonth) })));
  const n = Math.max(...items.map(({ p, at }) => at + p.n));
  const add = (f: (p: (typeof items)[number]['p']) => number[]) =>
    Array.from({ length: n }, (_, m) => sum(items.map(({ p, at }) => f(p)[m - at] ?? 0)));
  const running = (a: number[]) => { let t = 0; return a.map((v) => (t += v)); };
  const ratio = (a: number[], b: number[]) => a.map((v, m) => share(v, b[m]));
  const [values, budget] = ((): [number[], number[] | null] => {
    switch (metric) {
      case 'manpowerPct': return [ratio(add((p) => p.drivers[0].values), add((p) => p.revenue)), ratio(add((p) => p.drivers[0].budget), add((p) => p.revenueBudget))];
      case 'cost': return [add((p) => p.totalCost), add((p) => p.totalBudget)];
      case 'margin': return [running(add((p) => p.margin)), running(add((p) => p.marginBudget))];
      case 'cash': return [running(add((p) => p.netCash)), null];
    }
  })();
  return {
    months: values.map((_, m) => monthAt(first, m)), posted: Math.max(...items.map(({ p, at }) => at + p.posted)),
    values, budget, unit: metric === 'manpowerPct' ? '%' : '',
  };
}

export const marginByContract = (data: PnlData, role: RoleKey) =>
  delivered(data, role).flatMap(({ contract, pnls }) => pnls.map((p) => ({ contract, view: p.view, forecastPct: p.forecastPct, targetPct: p.targetPct, state: marginState(data, contract.id, p.view) })));
