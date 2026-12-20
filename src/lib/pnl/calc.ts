/**
 * Every calculation in docs/formulas.md, as plain functions. Amounts in AED thousand.
 * Month indexes run from 0 to months - 1. Checked against the reference prototype in tests/.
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
  const staff = data.staff.filter((r) => ids.has(r.subJobId) && r.status === 'Approved');

  return {
    contract, subJobs, n, posted: contract.monthsPosted,
    budget: (j, l) => budget.get(at(j, l)) ?? 0,
    actual: (j, l, m) => actuals.get(at(j, l, m)) ?? 0,
    manual: (j, l, m) => manual.get(at(j, l, m)),
    extraStaff: (j, m) => sum(staff.filter((r) => r.subJobId === j && m >= monthIndex(contract, r.fromMonth)).map((r) => r.headcount * r.costPerHead)),
    revisions: data.revisions.filter((r) => ids.has(r.subJobId) && r.status === 'Approved')
      .map((r) => ({ subJobId: r.subJobId, amount: r.amount, from: monthIndex(contract, r.fromMonth) })),
    approvedWorkingCapital: contract.approvedWorkingCapital
      + sum(data.workingCapital.filter((r) => r.contractId === contractId && r.status === 'Approved').map((r) => r.amount)),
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
  // Cash, with invoices one month after the work. One extra column: "After the end".
  invoiced: number[];
  netCash: number[];
  accCash: number[];
  workingCapitalNeeded: number;
  /** Month index of the lowest cash point; `n` is "After the end" */
  lowestCashAt: number;
  cashMarginPct: number;
  cashMarginLatePct: number;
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

  const invoiced = [0, ...revenue];
  const netCash = invoiced.map((v, m) => v - (totalCost[m] ?? 0));
  const accCash = running(netCash);
  const lowest = Math.min(0, ...accCash);

  const sums = { revenue: sum(revenue), revenueBudget: sum(revenueBudget), cost: sum(totalCost), costBudget: sum(totalBudget) };
  const earned = sum(revenue.slice(0, posted));
  return {
    view, n, posted, revenue, revenueBudget, cost, costBudget, drivers, totalCost, totalBudget, margin, marginBudget, accMargin, accMarginBudget, sums,
    targetPct: pct(accMarginBudget[n - 1], sums.revenueBudget),
    forecastPct: pct(accMargin[n - 1], sums.revenue),
    toDatePct: earned ? pct(accMargin[posted - 1], earned) : null,
    gapAtEnd: accMargin[n - 1] - accMarginBudget[n - 1],
    overBudget: sums.cost - sums.costBudget,
    invoiced, netCash, accCash,
    workingCapitalNeeded: Math.abs(lowest),
    lowestCashAt: accCash.indexOf(lowest),
    cashMarginPct: pct(sum(netCash.slice(0, n)), sums.revenue),
    cashMarginLatePct: pct(accCash[n], sums.revenue),
  };
}

// ── 4. Billing and cash tab: the contract's own invoice and collection days ───

/** Suppliers (material and subcontractors) are paid this many months later. */
const SUPPLIER_MONTHS = 2;

export interface Billing {
  invoicedToDate: number;
  collectedToDate: number;
  receivables: number;
  /** Earned, not invoiced */
  wip: number;
  payables: number;
  /** WIP + receivables − payables */
  workingCapitalRequired: number;
  collected: number[];
  paidOut: number[];
  accCash: number[];
  peakCashNeed: number;
  invoices: { m: number; amount: number; sentAt: number; paidAt: number; sent: boolean; paid: boolean }[];
}

export function computeBilling(b: Book, pnl: Pnl): Billing {
  const { n, posted } = b;
  const toInvoice = b.contract.daysToInvoice / 30;
  const toCollect = b.contract.daysToCollect / 30;
  const reached = (at: number) => at <= posted + 1e-9;

  const invoices = pnl.revenue.map((amount, m) => {
    const sentAt = m + 1 + toInvoice;
    const paidAt = sentAt + toCollect;
    return { m, amount, sentAt, paidAt, sent: m < posted && reached(sentAt), paid: m < posted && reached(paidAt) };
  });
  const invoicedToDate = sum(invoices.filter((i) => i.sent).map((i) => i.amount));
  const collectedToDate = sum(invoices.filter((i) => i.paid).map((i) => i.amount));
  const earned = sum(pnl.revenue.slice(0, posted));
  const suppliers = (m: number) => pnl.cost.sub[m] + pnl.cost.mat[m];
  const payables = sum([posted - 1, posted - 2].filter((m) => m >= 0).map(suppliers));
  const receivables = invoicedToDate - collectedToDate;
  const wip = earned - invoicedToDate;

  const collected: number[] = Array(n).fill(0);
  // Money due after the contract ends is shown in its last month
  for (const i of invoices) collected[Math.min(n - 1, Math.floor(i.paidAt + 1e-9))] += i.amount;
  const paidOut = pnl.totalCost.map((v, m) => v - suppliers(m) + (m >= SUPPLIER_MONTHS ? suppliers(m - SUPPLIER_MONTHS) : 0));
  const accCash = running(collected.map((v, m) => v - paidOut[m]));
  return {
    invoicedToDate, collectedToDate, receivables, wip, payables, workingCapitalRequired: wip + receivables - payables,
    collected, paidOut, accCash, peakCashNeed: Math.abs(Math.min(0, ...accCash)), invoices,
  };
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
    const when = pnl.lowestCashAt < pnl.n ? monthLong(monthAt(b.contract, pnl.lowestCashAt)) : 'the late collection month';
    alerts.push({
      kind: 'workingCapital', title: 'You need extra working capital', amount: pnl.workingCapitalNeeded,
      text: `Cash is ${formatK(pnl.workingCapitalNeeded)} short at its lowest point, in ${when}. Approved working capital is ${formatK(approved)}, so you need ${formatK(extra)} more. Address it in the next months: bring cost down or invoice faster.`,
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
