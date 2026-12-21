import { Button } from '@fluentui/react-components';
import { Users } from 'lucide-react';
import { useState } from 'react';
import { isHod } from '../../lib/pnl/access';
import { formatK, formatNumber, monthAt, monthShort, round1, sum, THOUSAND } from '../../lib/pnl/format';
import { manpowerRows } from '../../lib/pnl/manpower';
import { usePnl } from '../../state/pnlStore';
import { KeyFigures } from '../pnl/KeyFigures';
import { RequestTable } from '../pnl/RequestTable';
import { cx, useParts } from '../pnl/parts';
import type { TabProps } from './Delivery';
import { StaffDialog } from './requestDialogs';

export function ManpowerTab({ contract: c, view, picker }: TabProps) {
  const s = useParts();
  const { data, role } = usePnl();
  const [asking, setAsking] = useState(false);
  const ids = view === 'all' ? data.subJobs.filter((j) => j.contractId === c.id).map((j) => j.id) : [view];
  const rows = manpowerRows(data, c, ids);
  const total = (f: (r: (typeof rows)[number]) => number) => sum(rows.map(f));
  const has = c.monthsPosted > 0;
  const deployed = total((r) => r.deployed ?? 0);
  const actual = total((r) => r.actualCost ?? 0);
  const overHeads = has ? deployed - total((r) => r.budget + r.extra) : 0;
  const overCost = has ? actual - total((r) => r.budgetCost) : 0;
  const canAsk = isHod(role) && c.status === 'Active' && c.monthsPosted < c.months;
  return (
    <div className={s.stack}>
      <div className={s.between}>
        <div className={s.row}>{picker}<span className={s.muted}>{has ? `Month ${monthShort(monthAt(c, c.monthsPosted - 1))} · ${THOUSAND} a month` : 'No actuals posted yet'}</span></div>
        <KeyFigures title="Manpower figures" icon={<Users size={16} />} summary={has ? `${formatNumber(deployed)} deployed` : 'nobody deployed yet'} flagged={['over budget', 'over budget']} items={[
          { label: 'Budgeted headcount', value: formatNumber(total((r) => r.budget)), info: 'From the D365 budget.' },
          { label: 'Deployed headcount', value: has ? formatNumber(deployed) : '–', tone: overHeads > 0 ? 'bad' : undefined, status: overHeads > 0 ? 'over budget' : undefined, info: `From WMS.${overHeads > 0 ? ` ${formatNumber(overHeads)} more than budgeted and approved.` : ''}` },
          { label: 'Budgeted cost', value: formatK(total((r) => r.budgetCost)), info: 'From the D365 budget.' },
          { label: 'Actual cost', value: has ? formatK(actual) : '–', tone: overCost > 0 ? 'bad' : undefined, status: overCost > 0 ? 'over budget' : undefined, info: `Cost to company, from HCM.${overCost > 0 ? ` ${formatK(overCost)} over the budget.` : ''}` },
        ]} />
      </div>
      <section className={s.box} aria-label="Headcount by role">
        <div className={s.between}><h3 className={s.title}>Headcount by role</h3>{canAsk && <span className={s.row}><span className={s.muted}>You see the effect on margin before you send it.</span><Button appearance="primary" onClick={() => setAsking(true)}>Request extra staff</Button></span>}</div>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>Sub-job</th><th>Role</th><th className="n">Budget heads</th><th className="n">Approved extra</th><th className="n">Deployed heads</th><th className="n">Over budget</th><th className="n">Cost per head</th><th className="n">Budget cost</th><th className="n">Actual cost</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const over = r.deployed === null ? 0 : r.deployed - r.budget - r.extra;
                return (
                  <tr key={`${r.subJobId}${r.role}`}>
                    <td>{r.subJobId}</td><td>{r.role}</td><td className="n">{r.budget}</td><td className="n">{r.extra || '–'}</td><td className="n">{r.deployed ?? '–'}</td><td className={cx('n', over > 0 && 'bad')}>{over > 0 ? `+${over}` : '–'}</td>
                    <td className="n">{round1(r.costPerHead)}</td><td className="n">{formatNumber(r.budgetCost)}</td><td className={cx('n', r.actualCost !== null && r.actualCost > r.budgetCost && 'bad')}>{r.actualCost === null ? '–' : formatNumber(r.actualCost)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.box} aria-label="Staff requests"><h3 className={s.title}>Staff requests</h3><RequestTable kind="staff" subJobIds={ids} /></section>
      {asking && <StaffDialog contract={c} subJobId={view} onClose={() => setAsking(false)} />}
    </div>
  );
}
