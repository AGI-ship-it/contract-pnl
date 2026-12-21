/** Changing the forecast (docs/formulas.md, sections 7 and 8). Each function returns new data and leaves the input as it was. */
import type { CostLineKey, ForecastLine, LineKey, PnlData, RoleKey } from '../../types/pnl.ts';
import { computePnl, forecastValue, openBook, subJobIds, type Book, type Pnl, type View } from './calc.ts';
import { monthAt, round1, sum } from './format.ts';
import { DRIVERS } from './reference.ts';

interface Cell { line: LineKey; m: number; value: number }
interface Who { by: RoleKey; reason?: string; /** The user typed this total, so it must read back the same */ typed?: boolean }

const keyOf = (f: Pick<ForecastLine, 'subJobId' | 'line' | 'month'>) => `${f.subJobId}|${f.line}|${f.month}`;

/** Write totals for a view. A parent total is split across sub-jobs by their current values, evenly if all are 0. */
function writeCells(data: PnlData, b: Book, view: View, cells: Cell[], who: Who): PnlData {
  const ids = subJobIds(b, view);
  const rows = cells.flatMap(({ line, m, value }): ForecastLine[] => {
    if (m < b.posted || m >= b.n) throw new Error('Only forecast months can change. Posted months are read only.');
    const now = ids.map((id) => forecastValue(b, id, line, m));
    const total = sum(now);
    // For a typed total the last sub-job takes the rounding difference
    let rest = round1(value);
    return ids.map((subJobId, i) => {
      const share = round1(total > 0 ? (value * now[i]) / total : value / ids.length);
      const amount = who.typed && i === ids.length - 1 ? Math.max(0, round1(rest)) : share;
      rest -= amount;
      return { subJobId, line, month: monthAt(b.contract, m), changedBy: who.by, reason: who.reason, amount };
    });
  });
  const replaced = new Set(rows.map(keyOf));
  return { ...data, forecast: [...data.forecast.filter((f) => !replaced.has(keyOf(f))), ...rows] };
}

const viewTotal = (b: Book, view: View, line: LineKey, m: number) => sum(subJobIds(b, view).map((id) => forecastValue(b, id, line, m)));

/** A cost typed for one month. Revenue changes only through `adjustForecast`. */
export function setMonth(data: PnlData, contractId: string, view: View, line: CostLineKey, m: number, value: number, by: RoleKey): PnlData {
  return writeCells(data, openBook(data, contractId), view, [{ line, m, value }], { by, typed: true });
}

/** A cost total typed for "the months left", split by the current values. */
export function setMonthsLeft(data: PnlData, contractId: string, view: View, line: CostLineKey, total: number, by: RoleKey): PnlData {
  const b = openBook(data, contractId);
  const left = Array.from({ length: b.n - b.posted }, (_, i) => b.posted + i);
  const now = left.map((m) => viewTotal(b, view, line, m));
  const old = sum(now);
  return writeCells(data, b, view, left.map((m, i) => ({ line, m, value: old > 0 ? (total * now[i]) / old : total / left.length })), { by, typed: true });
}

/** What the client is expected to pay in one month. A parent total is split across sub-jobs by their invoice plan. */
export function setCollection(data: PnlData, contractId: string, view: View, m: number, value: number): PnlData {
  const b = openBook(data, contractId);
  if (m < b.posted || m >= b.n) throw new Error('Only months left can change. Posted months are read only.');
  const ids = subJobIds(b, view);
  const plan = ids.map((id) => b.budget(id, 'rev'));
  const total = sum(plan);
  const month = monthAt(b.contract, m);
  let rest = round1(value);
  const rows = ids.map((subJobId, i) => {
    // The last sub-job takes the rounding difference, so the total reads back the same
    const amount = i === ids.length - 1 ? Math.max(0, round1(rest)) : round1(total > 0 ? (value * plan[i]) / total : value / ids.length);
    rest -= amount;
    return { subJobId, month, amount };
  });
  return { ...data, collections: [...(data.collections ?? []).filter((r) => !(r.month === month && ids.includes(r.subJobId))), ...rows] };
}

/** Back to the run rate: remove the typed values. */
export function resetForecast(data: PnlData, contractId: string, view: View): PnlData {
  const ids = new Set(subJobIds(openBook(data, contractId), view));
  return { ...data, forecast: data.forecast.filter((f) => !ids.has(f.subJobId)) };
}

export interface Adjustment {
  view: View;
  /** One line, or all four manpower lines */
  line: LineKey | 'manpower';
  how: 'reduce' | 'increase' | 'budget';
  /** In total, over the months chosen */
  amount: number;
  from: number;
  to: number;
  reason: string;
}

/** What stops this change from being saved, if anything. */
export function adjustmentError(b: Book, a: Adjustment): string | null {
  if (b.posted >= b.n) return 'All months have actuals. There is nothing left to forecast.';
  if (a.from < b.posted || a.to >= b.n || a.to < a.from) return 'Pick months that are still forecast.';
  if (a.how !== 'budget' && !(a.amount > 0)) return 'Enter an amount above 0.';
  if (a.line === 'rev' && !a.reason.trim()) return 'Add a reason. Revenue changes need one.';
  return null;
}

/** What is forecast for this line in these months: the most that can be cut. */
export function canCut(b: Book, a: Pick<Adjustment, 'view' | 'line' | 'from' | 'to'>): number {
  const lines: LineKey[] = a.line === 'manpower' ? DRIVERS[0].lines : [a.line];
  return round1(sum(Array.from({ length: Math.max(0, a.to - a.from + 1) }, (_, i) => sum(lines.map((line) => viewTotal(b, a.view, line, a.from + i))))));
}

/** How much the changes made to the forecast add to the margin, against the plain run rate. */
export function fixedSoFar(data: PnlData, contractId: string, view: View): number {
  const end = (d: PnlData) => computePnl(openBook(d, contractId), view).gapAtEnd;
  return end(data) - end(resetForecast(data, contractId, view));
}
/** Where the margin stands: on target, behind with a fix applied, or behind. */
export function marginState(data: PnlData, contractId: string, view: View): 'good' | 'warn' | 'bad' {
  if (computePnl(openBook(data, contractId), view).gapAtEnd >= -0.5) return 'good';
  return fixedSoFar(data, contractId, view) > 0.5 ? 'warn' : 'bad';
}

/**
 * "Adjust forecast": reduce, increase or set back to budget, in proportion to the current values.
 * The prototype rounds every month by itself, so part of the amount can get lost. With `exact`, as in the app, the rounding is carried over to the next month.
 */
export function adjustForecast(data: PnlData, contractId: string, a: Adjustment, by: RoleKey, exact = false): PnlData {
  const b = openBook(data, contractId);
  const error = adjustmentError(b, a);
  if (error) throw new Error(error);
  const lines: LineKey[] = a.line === 'manpower' ? DRIVERS[0].lines : [a.line];
  const cells = Array.from({ length: a.to - a.from + 1 }, (_, i) => a.from + i)
    .flatMap((m) => lines.map((line) => ({ line, m, value: viewTotal(b, a.view, line, m) })));
  const total = sum(cells.map((c) => c.value));
  let carry = 0;
  const next = cells.map((c) => {
    if (a.how === 'budget') return { ...c, value: sum(subJobIds(b, a.view).map((id) => b.budget(id, c.line))) };
    const change = a.amount * (total > 0 ? c.value / total : 1 / cells.length);
    const wanted = (a.how === 'reduce' ? c.value - change : c.value + change) + carry;
    const value = Math.max(0, round1(wanted));
    if (exact) carry = wanted - value;
    return { ...c, value };
  });
  return writeCells(data, b, a.view, next, { by, reason: a.reason.trim() || undefined, typed: exact });
}

/** The P&L before and after a change, without saving it. */
export function previewAdjustment(data: PnlData, contractId: string, a: Adjustment, by: RoleKey): { before: Pnl; after: Pnl } {
  return {
    before: computePnl(openBook(data, contractId), a.view),
    after: computePnl(openBook(adjustForecast(data, contractId, a, by, true), contractId), a.view),
  };
}

/** The cut that really reaches the target. Months are rounded one by one, so the plain gap can end just short. */
export function cutToTarget(data: PnlData, contractId: string, a: Adjustment, by: RoleKey): number {
  const b = openBook(data, contractId);
  const gap = round1(-computePnl(b, a.view).gapAtEnd);
  const most = canCut(b, a);
  if (gap <= 0 || gap >= most) return Math.max(0, gap);
  let amount = gap;
  for (let i = 0; i < 8; i++) {
    const short = -previewAdjustment(data, contractId, { ...a, how: 'reduce', amount }, by).after.gapAtEnd;
    if (short <= 0) break;
    amount = round1(Math.min(most, amount + Math.max(0.1, short)));
  }
  return amount;
}
