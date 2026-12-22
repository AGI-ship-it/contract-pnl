import { mergeClasses } from '@fluentui/react-components';
import type { Pnl } from '../../lib/pnl/calc';
import { COST_LINES } from '../../lib/pnl/reference';
import type { Contract, CostLineKey } from '../../types/pnl';
import { useParts } from '../pnl/parts';
import { MonthTable, type MonthRow } from './MonthTable';

/** The P&L of every month side by side. Forecast costs can be edited in place. */
export function MonthsGrid({ contract, p, canEdit, changed, onEdit }: {
  contract: Contract; p: Pnl; canEdit: boolean; changed: (line: CostLineKey, m: number) => boolean; onEdit: (line: CostLineKey, m: number, v: number) => void;
}) {
  const t = useParts();
  const cost = (name: string, values: number[], key: CostLineKey, indent?: boolean): MonthRow =>
    ({ name, values, indent, changed: (m) => changed(key, m), onEdit: canEdit ? (m, v) => onEdit(key, m, v) : undefined });
  const rows: MonthRow[] = [
    { name: 'Budgeted' },
    { name: 'Budgeted revenue', values: p.revenueBudget }, { name: 'Budgeted cost', values: p.totalBudget }, { name: 'Budgeted margin', values: p.marginBudget, cls: 'tot' }, { name: 'Accumulated budgeted margin', values: p.accMarginBudget, running: true },
    { name: 'Actual and forecast' },
    { name: 'Revenue earned', values: p.revenue },
    ...p.drivers.flatMap((d) => (d.key === 'mp'
      ? [{ name: 'Manpower', values: d.values, cls: 'grp' }, ...d.lines.map((l) => cost(COST_LINES.find((x) => x.key === l)!.name, p.cost[l], l, true))]
      : [cost(d.name, d.values, d.lines[0])])),
    { name: 'Total cost', values: p.totalCost, cls: 'tot' }, { name: 'Margin', values: p.margin, cls: 'tot', signed: true }, { name: 'Accumulated margin', values: p.accMargin, running: true, signed: true },
    { name: 'Against budget, accumulated', values: p.accMargin.map((v, m) => v - p.accMarginBudget[m]), running: true, signed: true },
  ];
  return (
    <section className={mergeClasses(t.box, t.roomy)} aria-label="Every month">
      <MonthTable contract={contract} label="Every month" posted={p.posted} rows={rows} />
      <p className={t.muted}>Gray = actuals posted from D365. Purple = forecast you can edit. Bold = typed by a user.</p>
    </section>
  );
}
