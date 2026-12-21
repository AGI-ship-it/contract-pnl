import { useState } from 'react';
import { computePnl, openBook } from '../../lib/pnl/calc';
import { METRICS, trend, type Metric } from '../../lib/pnl/dashboard';
import { formatK, monthShort, sum } from '../../lib/pnl/format';
import { usePnl } from '../../state/pnlStore';
import { Overview } from '../dashboard/Overview';
import { LineChart } from '../pnl/charts';
import { InfoTip } from '../pnl/InfoTip';
import { Pick, cx, signedK, useParts } from '../pnl/parts';
import { ViewToggle } from '../pnl/ViewToggle';
import type { TabProps } from './Delivery';

export function ContractDashboard({ contract: c, view, picker }: TabProps) {
  const s = useParts();
  const { data, role } = usePnl();
  const [asTable, setAsTable] = useState(false);
  const [metric, setMetric] = useState<Metric>('manpowerPct');
  const p = computePnl(openBook(data, c.id), view);
  const line = trend(data, role, metric, { contractId: c.id, view })!;
  const toDate = (v: number[]) => sum(v.slice(0, p.posted));
  return (
    <div className={s.stack}>
      <Overview contractId={c.id} />
      <section className={s.box} aria-label="Trend">
        <div className={s.between}><span className={s.row}><h3 className={s.title}>Trend</h3><InfoTip inline label="Trend">{METRICS.find((m) => m.key === metric)!.about} The shaded months are actuals, the months after them are forecast.{line.budget && ' Dashed line: budget.'}</InfoTip></span><span className={s.row}>{picker}<Pick label="Metric" width={230} value={metric} options={METRICS.map((m) => ({ key: m.key, label: m.label }))} onChange={setMetric} /><ViewToggle chart="Trend" asTable={asTable} onChange={setAsTable} /></span></div>
        <LineChart label={METRICS.find((m) => m.key === metric)!.label} months={line.months.map(monthShort)} posted={line.posted} values={line.values} budget={line.budget} unit={line.unit} asTable={asTable} />
      </section>
      <section className={s.box} aria-label="Cost drivers against budget, to date">
        <h3 className={s.title}>Cost drivers against budget, to date</h3>
        <table className={s.table}>
          <thead><tr><th>Driver</th><th className="n">Actual to date</th><th className="n">Budget to date</th><th className="n">Against budget</th></tr></thead>
          <tbody>{p.drivers.map((d) => <tr key={d.key}><td>{d.name}</td><td className="n">{formatK(toDate(d.values))}</td><td className="n">{formatK(toDate(d.budget))}</td><td className={cx('n', d.overToDate > 0.5 && 'bad')}>{signedK(d.overToDate)}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
