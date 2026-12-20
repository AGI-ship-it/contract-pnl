/** Changing the forecast (docs/formulas.md, sections 7 and 8). Each function returns new data and leaves the input as it was. */
import type { CostLineKey, ForecastLine, LineKey, PnlData, RoleKey } from '../../types/pnl.ts';
import { computePnl, forecastValue, openBook, subJobIds, type Book, type Pnl, type View } from './calc.ts';
import { monthAt, round1, sum } from './format.ts';
import { DRIVERS } from './reference.ts';

interface Cell { line: LineKey; m: number; value: number }
interface Who { by: RoleKey; reason?: string }

const keyOf = (f: Pick<ForecastLine, 'subJobId' | 'line' | 'month'>) => `${f.subJobId}|${f.line}|${f.month}`;

/** Write totals for a view. A parent total is split across sub-jobs by their current values, evenly if all are 0. */
function writeCells(data: PnlData, b: Book, view: View, cells: Cell[], who: Who): PnlData {
  const ids = subJobIds(b, view);
  const rows = cells.flatMap(({ line, m, value }): ForecastLine[] => {
    if (m < b.posted || m >= b.n) throw new Error('Only forecast months can change. Posted months are read only.');
    const now = ids.map((id) => forecastValue(b, id, line, m));
    const total = sum(now);
    return ids.map((subJobId, i) => ({
      subJobId, line, month: monthAt(b.contract, m), changedBy: who.by, reason: who.reason,
      amount: round1(total > 0 ? (value * now[i]) / total : value / ids.length),
    }));
  });
  const replaced = new Set(rows.map(keyOf));
  return { ...data, forecast: [...data.forecast.filter((f) => !replaced.has(keyOf(f))), ...rows] };
}

const viewTotal = (b: Book, view: View, line: LineKey, m: number) => sum(subJobIds(b, view).map((id) => forecastValue(b, id, line, m)));

/** A cost typed for one month. Revenue changes only through `adjustForecast`. */
export function setMonth(data: PnlData, contractId: string, view: View, line: CostLineKey, m: number, value: number, by: RoleKey): PnlData {
  return writeCells(data, openBook(data, contractId), view, [{ line, m, value }], { by });
}

/** A cost total typed for "the months left", split by the current values. */
export function setMonthsLeft(data: PnlData, contractId: string, view: View, line: CostLineKey, total: number, by: RoleKey): PnlData {
  const b = openBook(data, contractId);
  const left = Array.from({ length: b.n - b.posted }, (_, i) => b.posted + i);
  const now = left.map((m) => viewTotal(b, view, line, m));
  const old = sum(now);
  return writeCells(data, b, view, left.map((m, i) => ({ line, m, value: old > 0 ? (total * now[i]) / old : total / left.length })), { by });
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

/** "Adjust forecast": reduce, increase or set back to budget, in proportion to the current values. */
export function adjustForecast(data: PnlData, contractId: string, a: Adjustment, by: RoleKey): PnlData {
  const b = openBook(data, contractId);
  const error = adjustmentError(b, a);
  if (error) throw new Error(error);
  const lines: LineKey[] = a.line === 'manpower' ? DRIVERS[0].lines : [a.line];
  const cells = Array.from({ length: a.to - a.from + 1 }, (_, i) => a.from + i)
    .flatMap((m) => lines.map((line) => ({ line, m, value: viewTotal(b, a.view, line, m) })));
  const total = sum(cells.map((c) => c.value));
  const next = cells.map((c) => {
    if (a.how === 'budget') return { ...c, value: sum(subJobIds(b, a.view).map((id) => b.budget(id, c.line))) };
    const change = a.amount * (total > 0 ? c.value / total : 1 / cells.length);
    return { ...c, value: Math.max(0, round1(a.how === 'reduce' ? c.value - change : c.value + change)) };
  });
  return writeCells(data, b, a.view, next, { by, reason: a.reason.trim() || undefined });
}

/** The P&L before and after a change, without saving it. */
export function previewAdjustment(data: PnlData, contractId: string, a: Adjustment, by: RoleKey): { before: Pnl; after: Pnl } {
  return {
    before: computePnl(openBook(data, contractId), a.view),
    after: computePnl(openBook(adjustForecast(data, contractId, a, by), contractId), a.view),
  };
}
