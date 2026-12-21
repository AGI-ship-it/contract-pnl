/**
 * Every calculation in docs/formulas.md, as plain functions. Amounts in AED thousand.
 * Month indexes run from 0 to months - 1. The P&L is checked against the reference prototype in tests/.
 * Cash follows the rules agreed on 21 December 2026 instead (section 4).
 */
import type { Contract, CostLineKey, LineKey, PnlData, RoleKey, SubJob } from '../../types/pnl.ts';
import { formatK, formatPercent, monthAt, monthIndex, monthLong, round1, sum } from './format.ts';
import { COMMERCIAL_LIMIT, COST_KEYS, DRIVERS, type DriverKey } from './reference.ts';

/** One sub-job id, or the parent contract (the sum of its sub-jobs). */
export type View = 'all' | (string & {});

// ── One contract, indexed for lookups ─────────────────────────────────────────

export interface Book {
  contract: Contract;
  subJobs: SubJob[];
  /** Contract months */
  n: number;
  /** Months posted */
  posted: number;
  budget: (subJobId: string, line: LineKey) => number;
  /** Posted actual, 0 when there is none */
  actual: (subJobId: string, line: LineKey, m: number) => number;
  /** Forecast typed by a user, if any */
  manual: (subJobId: string, line: LineKey, m: number) => number | undefined;
  /** Collection typed by a user, if any */
  collection: (subJobId: string, m: number) => number | undefined;
  /** Cost a month of the approved extra staff in month `m` */
  extraStaff: (subJobId: string, m: number) => number;
  revisions: { subJobId: string; amount: number; from: number }[];
  /** Base amount plus approved requests */
  approvedWorkingCapital: number;
}

export function openBook(data: PnlData, contractId: string): Book {
  const contract = data.contracts.find((c) => c.id === contractId);
  if (!contract) throw new Error(`No contract ${contractId}`);
  const subJobs = data.subJobs.filter((j) => j.contractId === contractId);
  const ids = new Set(subJobs.map((j) => j.id));
  const n = contract.months;
  const at = (subJobId: string, line: string, m?: number) => `${subJobId}|${line}|${m ?? ''}`;

  const version = data.budgetVersions.filter((v) => v.contractId === contractId).sort((a, b) => b.version - a.version)[0];
  const budget = new Map<string, number>();
  for (const l of data.budgetLines) if (ids.has(l.subJobId) && l.budgetVersionId === version?.id) budget.set(at(l.subJobId, l.costLine), l.monthlyAmount);
  for (const j of subJobs) {
    budget.set(at(j.id, 'sal'), sum(data.manpower.filter((r) => r.subJobId === j.id).map((r) => r.headcount * r.costPerHead)));
    budget.set(at(j.id, 'rev'), (contract.value / n) * (j.revenueShare / 100));
  }
  const index = (rows: { subJobId: string; line: LineKey; month: string; amount: number }[]) =>
    new Map(rows.filter((r) => ids.has(r.subJobId)).map((r) => [at(r.subJobId, r.line, monthIndex(contract, r.month)), r.amount]));
  const actuals = index(data.actuals);
  const manual = index(data.forecast);
  // Data saved before collections existed has none
  const collections = new Map((data.collections ?? []).filter((r) => ids.has(r.subJobId)).map((r) => [at(r.subJobId, 'col', monthIndex(contract, r.month)), r.amount]));
  const staff = data.staff.filter((r) => ids.has(r.subJobId) && r.status === 'Approved');

  return {
    contract, subJobs, n, posted: contract.monthsPosted,
    budget: (j, l) => budget.get(at(j, l)) ?? 0,
    actual: (j, l, m) => actuals.get(at(j, l, m)) ?? 0,
    manual: (j, l, m) => manual.get(at(j, l, m)),
    collection: (j, m) => collections.get(at(j, 'col', m)),
    extraStaff: (j, m) => sum(staff.filter((r) => r.subJobId === j && m >= monthIndex(contract, r.fromMonth)).map((r) => r.headcount * r.costPerHead)),
    revisions: data.revisions.filter((r) => ids.has(r.subJobId) && r.status === 'Approved')
      .map((r) => ({ subJobId: r.subJobId, amount: r.amount, from: monthIndex(contract, r.fromMonth) })),
    approvedWorkingCapital: contract.approvedWorkingCapital
      + sum(data.workingCapital.filter((r) => ids.has(r.subJobId) && r.status === 'Approved').map((r) => r.amount)),
  };
}

const months = (n: number) => Array.from({ length: n }, (_, m) => m);
const running = (a: number[]) => { let t = 0; return a.map((v) => (t += v)); };
export const subJobIds = (b: Book, view: View) => (view === 'all' ? b.subJobs.map((j) => j.id) : [view]);

// ── 2. Actual and forecast ────────────────────────────────────────────────────

/** Average of the posted months. The budget when nothing is posted. */
export function runRate(b: Book, subJobId: string, line: LineKey): number {
  if (!b.posted) return b.budget(subJobId, line);
  return sum(months(b.posted).map((m) => b.actual(subJobId, line, m))) / b.posted;
}

/** Forecast for a month not yet posted: the typed value, else the run rate (plus approved extra staff, for salaries). */
export function forecastValue(b: Book, subJobId: string, line: LineKey, m: number): number {
  const typed = b.manual(subJobId, line, m);
  if (typed !== undefined) return typed;
  let v = runRate(b, subJobId, line);
  // Staff already working in the last posted month are part of the run rate
  if (line === 'sal') v += b.extraStaff(subJobId, m) - (b.posted ? b.extraStaff(subJobId, b.posted - 1) : 0);
  return round1(v);
}

/** The one number for a month and line: posted actual, else forecast. */
export const valueAt = (b: Book, subJobId: string, line: LineKey, m: number) =>
  (m < b.posted ? b.actual(subJobId, line, m) : forecastValue(b, subJobId, line, m));

// ── 1 to 4. The P&L ───────────────────────────────────────────────────────────

export interface Driver {
  key: DriverKey;
  name: string;
  lines: CostLineKey[];
  values: number[];
  budget: number[];
  /** Over budget in the posted months */
  overToDate: number;
  /** Over budget over the whole contract */
  over: number;
}

export interface Pnl {
  view: View;
  n: number;
  posted: number;
  revenue: number[];
  revenueBudget: number[];
  cost: Record<CostLineKey, number[]>;
  costBudget: Record<CostLineKey, number[]>;
  drivers: Driver[];
  totalCost: number[];
  /** Includes approved revisions */
  totalBudget: number[];
  margin: number[];
  marginBudget: number[];
  accMargin: number[];
  accMarginBudget: number[];
  /** Σ over the whole contract */
  sums: { revenue: number; revenueBudget: number; cost: number; costBudget: number };
  /** Margin percentages */
  targetPct: number;
  forecastPct: number;
  /** Null until a month is posted */
  toDatePct: number | null;
  /** Accumulated margin minus accumulated budget, at the end. Below 0 is behind. */
  gapAtEnd: number;
  /** Forecast cost minus cost budget */
  overBudget: number;
  // Cash: what the client pays against the expenses of the month
  /** What is invoiced each month: the contract amount from the budget */
  invoicePlan: number[];
  /** Collected, and expected for the months left */
  collected: number[];
  /** Collected minus the expenses of the month */
  netCash: number[];
  /** Net cash added up, with no working capital added */
  accCash: number[];
  /** What is left at the end of a month when every shortage is covered in the next month */
  balance: number[];
  /** The shortage at the end of a month: what to add in the next month */
  capitalRequired: number[];
  /** Working capital needed over the whole contract */
  workingCapitalNeeded: number;
  /** Month index of the lowest cash point */
  lowestCashAt: number;
  /** Cash left at the end as a share of what is collected */
  cashMarginPct: number;
}

const pct = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

export function computePnl(b: Book, view: View = 'all'): Pnl {
  const { n, posted } = b;
  const ids = subJobIds(b, view);
  const row = (f: (id: string, m: number) => number) => months(n).map((m) => sum(ids.map((id) => f(id, m))));
  const byLine = (f: (id: string, line: CostLineKey, m: number) => number) =>
    Object.fromEntries(COST_KEYS.map((l) => [l, row((id, m) => f(id, l, m))])) as Record<CostLineKey, number[]>;
  const add = (rows: number[][]) => months(n).map((m) => sum(rows.map((r) => r[m])));

  const revenue = row((id, m) => valueAt(b, id, 'rev', m));
  const revenueBudget = row((id) => b.budget(id, 'rev'));
  const cost = byLine((id, l, m) => valueAt(b, id, l, m));
  const costBudget = byLine((id, l) => b.budget(id, l));
  const revised = months(n).map((m) => sum(b.revisions.filter((r) => ids.includes(r.subJobId) && m >= r.from).map((r) => r.amount / Math.max(1, n - r.from))));

  const totalCost = add(Object.values(cost));
  const totalBudget = add([...Object.values(costBudget), revised]);
  const margin = revenue.map((v, m) => v - totalCost[m]);
  const marginBudget = revenueBudget.map((v, m) => v - totalBudget[m]);
  const accMargin = running(margin);
  const accMarginBudget = running(marginBudget);

  const drivers = DRIVERS.map((d): Driver => {
    const values = add(d.lines.map((l) => cost[l]));
    const budget = add(d.lines.map((l) => costBudget[l]));
    return { ...d, values, budget, overToDate: sum(values.slice(0, posted)) - sum(budget.slice(0, posted)), over: sum(values) - sum(budget) };
  });

  const invoicePlan = revenueBudget;
  // Paid in full at the end of the month: what was billed in a posted month, the plan in the months left
  const collected = row((id, m) => b.collection(id, m) ?? (m < posted ? valueAt(b, id, 'rev', m) : b.budget(id, 'rev')));
  const netCash = collected.map((v, m) => v - totalCost[m]);
  const accCash = running(netCash);
  const lowest = Math.min(0, ...accCash);
  const balance: number[] = [];
  // A shortage is covered in the next month, so that month starts from zero
  netCash.forEach((v, m) => balance.push(Math.max(0, balance[m - 1] ?? 0) + v));
  const capitalRequired = balance.map((v) => Math.max(0, -v));

  const sums = { revenue: sum(revenue), revenueBudget: sum(revenueBudget), cost: sum(totalCost), costBudget: sum(totalBudget) };
  const earned = sum(revenue.slice(0, posted));
  return {
    view, n, posted, revenue, revenueBudget, cost, costBudget, drivers, totalCost, totalBudget, margin, marginBudget, accMargin, accMarginBudget, sums,
    targetPct: pct(accMarginBudget[n - 1], sums.revenueBudget),
    forecastPct: pct(accMargin[n - 1], sums.revenue),
    toDatePct: earned ? pct(accMargin[posted - 1], earned) : null,
    gapAtEnd: accMargin[n - 1] - accMarginBudget[n - 1],
    overBudget: sums.cost - sums.costBudget,
    invoicePlan, collected, netCash, accCash, balance, capitalRequired,
    workingCapitalNeeded: Math.abs(lowest),
    lowestCashAt: accCash.indexOf(lowest),
    cashMarginPct: pct(accCash[n - 1], sum(collected)),
  };
}

// ── 4. Billing and cash ───────────────────────────────────────────────────────

export interface Billing {
  invoicedToDate: number;
  collectedToDate: number;
  /** Invoiced and not paid yet */
  toCollect: number;
}

/** Where the months posted stand with the client. Each month is invoiced when it ends. */
export function computeBilling(pnl: Pnl): Billing {
  const invoicedToDate = sum(pnl.revenue.slice(0, pnl.posted));
  const collectedToDate = sum(pnl.collected.slice(0, pnl.posted));
  return { invoicedToDate, collectedToDate, toCollect: Math.max(0, invoicedToDate - collectedToDate) };
}

// ── 5. Alerts ─────────────────────────────────────────────────────────────────

/** Differences up to half a thousand are rounding, not an alert. */
const NOISE = 0.5;

export interface Alert {
  kind: 'margin' | 'workingCapital';
  title: string;
  amount: number;
  text: string;
}

export function computeAlerts(b: Book, pnl: Pnl): Alert[] {
  const alerts: Alert[] = [];
  if (pnl.gapAtEnd < -NOISE) {
    const up = pnl.drivers.filter((d) => d.over > NOISE).sort((x, y) => y.over - x.over);
    const why = up.length
      ? `Cost drivers that went up: ${up.slice(0, 3).map((d) => `${d.name} +${formatK(d.over)}`).join(', ')}. Reduce ${up.length > 1 ? 'them' : 'it'} in the coming months.`
      : 'Revenue is below plan. Check the billing.';
    alerts.push({
      kind: 'margin', title: 'You are not hitting your target margin', amount: -pnl.gapAtEnd,
      text: `Forecast margin ${formatPercent(pnl.forecastPct)} against a target of ${formatPercent(pnl.targetPct)}. ${why}`,
    });
  }
  const approved = b.approvedWorkingCapital;
  const extra = pnl.workingCapitalNeeded - approved;
  if (extra > NOISE) {
    const when = monthLong(monthAt(b.contract, pnl.lowestCashAt));
    alerts.push({
      kind: 'workingCapital', title: 'You need extra working capital', amount: pnl.workingCapitalNeeded,
      text: `Cash is ${formatK(pnl.workingCapitalNeeded)} short at its lowest point, in ${when}. Approved working capital is ${formatK(approved)}, so you need ${formatK(extra)} more. Address it in the next months: bring cost down or collect faster.`,
    });
  }
  return alerts;
}

// ── 6. Budget revision and DOA ────────────────────────────────────────────────

export function revisionRoute(pnl: Pnl): { over: number; limit: number; aboveLimit: boolean; approvers: RoleKey[] } {
  const over = round1(pnl.overBudget);
  const limit = pnl.sums.revenueBudget * COMMERCIAL_LIMIT;
  const aboveLimit = over > limit;
  return { over, limit, aboveLimit, approvers: aboveLimit ? ['commercial', 'headFinance'] : ['commercial'] };
}
