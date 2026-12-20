import { Button, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type { Pnl } from '../../lib/pnl/calc';
import { formatNumber, monthAt, monthShort, sum, THOUSAND } from '../../lib/pnl/format';
import { COST_LINES } from '../../lib/pnl/reference';
import type { Contract, CostLineKey } from '../../types/pnl';
import { NumberField } from '../pnl/NumberField';
import { cx, useParts } from '../pnl/parts';

const useStyles = makeStyles({
  wrap: { overflow: 'auto', maxHeight: '70vh', border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: '10px' },
  grid: {
    borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%',
    '& th': { position: 'sticky', top: 0, zIndex: 2, backgroundColor: tokens.colorNeutralBackground3, borderRadius: 0 },
    '& th:first-child, & th:last-child': { borderRadius: 0 },
    '& .c1': { position: 'sticky', left: 0, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1, minWidth: '190px', borderRight: `1px solid ${tokens.colorNeutralStroke2}` },
    '& th.c1': { zIndex: 3, backgroundColor: tokens.colorNeutralBackground3 },
    '& .lk': { backgroundColor: tokens.colorNeutralBackground3 },
    '& td.ed': { padding: 0, width: '82px', minWidth: '82px' },
    '& tr.sec td': { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2, fontWeight: 600 },
  },
});

/** Every month side by side, like the team's Excel month sheet. Forecast costs can be edited in place. */
export function MonthsGrid({ contract: c, p, canEdit, changed, onEdit, onBack }: {
  contract: Contract; p: Pnl; canEdit: boolean; changed: (line: CostLineKey, m: number) => boolean; onEdit: (line: CostLineKey, m: number, v: number) => void; onBack: () => void;
}) {
  const s = useStyles();
  const t = useParts();
  const { n, posted } = p;
  const months = Array.from({ length: n }, (_, m) => m);
  const name = (m: number) => monthShort(monthAt(c, m));
  /** `running` rows have no total; the 13th value is the month after the end */
  const row = (title: string, v: number[], o: { key?: CostLineKey; cls?: string; indent?: boolean; running?: boolean; signed?: boolean } = {}): ReactNode => (
    <tr key={title} className={o.cls}>
      <td className={cx('c1', o.indent && 'ind')}>{title}</td>
      <td className="n"><b>{o.running ? '' : formatNumber(sum(v))}</b></td>
      {months.map((m) => o.key && canEdit && m >= posted
        ? <td key={m} className="ed"><NumberField plain value={v[m]} changed={changed(o.key, m)} label={`${title}, ${name(m)}`} onCommit={(x) => onEdit(o.key!, m, x)} /></td>
        : <td key={m} className={cx('n', m < posted && 'lk', o.signed && v[m] < -0.05 && 'bad')}>{formatNumber(v[m])}</td>)}
      <td className={cx('n', o.signed && (v[n] ?? 0) < -0.05 && 'bad')}>{v[n] === undefined ? '' : formatNumber(v[n])}</td>
    </tr>
  );
  const section = (title: string) => <tr key={title} className="sec"><td className="c1">{title}</td><td colSpan={n + 2} /></tr>;
  return (
    <section className={t.box} aria-label="Every month">
      <div className={t.between}><h3 className={t.title}>Every month</h3><Button onClick={onBack}>Back to full year</Button></div>
      <div className={s.wrap} tabIndex={0} role="region" aria-label="Every month, scrolls sideways">
        <table className={mergeClasses(t.table, s.grid)}>
          <thead><tr><th className="c1">{THOUSAND}</th><th className="n">Total</th>{months.map((m) => <th key={m} className="n">{name(m)}<small>{m < posted ? 'Actual' : 'Forecast'}</small></th>)}<th className="n">{name(n)}<small>After the end</small></th></tr></thead>
          <tbody>
            {section('Budgeted')}
            {row('Budgeted revenue', p.revenueBudget)}{row('Budgeted cost', p.totalBudget)}{row('Budgeted margin', p.marginBudget, { cls: 'tot' })}{row('Accumulated budgeted margin', p.accMarginBudget, { running: true })}
            {section('Actual and forecast')}
            {row('Revenue earned', p.revenue)}
            {p.drivers.flatMap((d) => (d.key === 'mp' ? [row('Manpower', d.values, { cls: 'grp' }), ...d.lines.map((l) => row(COST_LINES.find((x) => x.key === l)!.name, p.cost[l], { key: l, indent: true }))] : [row(d.name, d.values, { key: d.lines[0] })]))}
            {row('Total cost', p.totalCost, { cls: 'tot' })}{row('Margin', p.margin, { cls: 'tot', signed: true })}{row('Accumulated margin', p.accMargin, { running: true, signed: true })}
            {row('Against budget, accumulated', p.accMargin.map((v, m) => v - p.accMarginBudget[m]), { running: true, signed: true })}
            {section('Working capital')}
            {row('Invoiced', p.invoiced)}{row('Cost paid', [...p.totalCost, 0])}{row('Net cash', p.netCash, { signed: true })}{row('Accumulated cash', p.accCash, { cls: 'tot', running: true, signed: true })}{row('Working capital needed', p.accCash.map((v) => Math.max(0, -v)), { running: true })}
          </tbody>
        </table>
      </div>
      <p className={t.muted}>Grey = actuals posted from D365. Coloured = forecast you can edit. Bold = typed by a user. Invoices go out the month after the work, so the last invoice lands after the contract ends.</p>
    </section>
  );
}
