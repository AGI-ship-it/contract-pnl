import { Button, Input, mergeClasses } from '@fluentui/react-components';
import { Wallet } from 'lucide-react';
import { useState } from 'react';
import { isHod } from '../../lib/pnl/access';
import { askGap, explainGap, gapOf } from '../../lib/pnl/actions';
import { computeBilling, computePnl, openBook, subJobIds } from '../../lib/pnl/calc';
import { setCollection } from '../../lib/pnl/forecast';
import { formatExact, formatK, formatNumber, formatWholeK, monthAt, monthLong, monthShort, THOUSAND } from '../../lib/pnl/format';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import { InfoTip } from '../pnl/InfoTip';
import { KeyFigures } from '../pnl/KeyFigures';
import { NumberField } from '../pnl/NumberField';
import { Diff, Kind, Notice, cx, useParts } from '../pnl/parts';
import { Chip, Toggle } from '../ui';
import { CashChart } from './CashChart';
import type { TabProps } from './Delivery';
import { MonthStrip } from './MonthStrip';
import { MonthTable } from './MonthTable';

type Mode = 'year' | 'month';

/** A number saved when the field is left */
function SmallNumber({ label, value, onSave }: { label: string; value: number; onSave: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const notify = useNotify();
  const leave = () => {
    const v = Number(text);
    if (text !== null && Number(text) !== value) {
      if (text.trim() !== '' && v >= 0) onSave(v);
      else notify(`Type an amount of 0 or more, in ${THOUSAND}.`, undefined, { intent: 'warning' });
    }
    setText(null);
  };
  return <Input aria-label={label} inputMode="decimal" style={{ width: 110 }} value={text ?? String(value)} onChange={(_, d) => setText(d.value)} onBlur={leave} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

/** Plan the cash like the P&L: what the client pays against the expenses, and the working capital that is missing. */
export function BillingTab({ contract: c, view, picker }: TabProps) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const b = openBook(data, c.id);
  const p = computePnl(b, view);
  const bill = computeBilling(p);
  const { n, posted } = p;
  const [mode, setMode] = useState<Mode>('year');
  const [picked, setPicked] = useState<number | null>(null);
  // Without a choice the page follows the first month that is still open
  const month = picked ?? Math.min(posted, n - 1);
  const cap = b.approvedWorkingCapital;
  const need = p.workingCapitalNeeded;
  const over = need > cap + 0.5;
  const active = c.status === 'Active';
  const canEdit = active && posted < n;
  const hod = isHod(role);
  const gap = gapOf(data, c.id);
  const at = (m: number) => monthShort(monthAt(c, m));
  const changed = (m: number) => m >= posted && subJobIds(b, view).some((id) => b.collection(id, m) !== undefined);
  const edit = (m: number, v: number) => update((d) => setCollection(d, c.id, view, m, v));
  const added = (m: number) => (m ? p.capitalRequired[m - 1] : 0);

  const yearView = (
    <>
      <section className={mergeClasses(s.box, s.roomy)} aria-label="Cash by month">
        <h3 className={s.title}>Cash by month</h3>
        <MonthTable contract={c} label="Cash by month" posted={posted} rows={[
          { name: 'Money this month' },
          { name: 'Invoice plan', hint: 'What we bill the client', values: p.invoicePlan },
          { name: 'Collected', hint: 'What the client pays', values: p.collected, onEdit: canEdit ? edit : undefined, changed },
          { name: 'Expenses incurred', sign: '−', hint: 'What we spend', values: p.totalCost },
          { name: 'Net cash this month', sign: '=', values: p.netCash, cls: 'tot', signed: true },
          { name: 'Cash balance' },
          { name: 'Carried over from last month', values: p.balance.map((_, m) => p.balance[m - 1] ?? 0), running: true, signed: true, dash: true },
          { name: 'Working capital added', sign: '+', hint: 'Covers last month’s shortage', values: p.balance.map((_, m) => added(m)), dash: true },
          { name: 'Net cash', sign: '+', hint: 'From the sum above', values: p.netCash, running: true, signed: true },
          { name: 'Cash at month end', sign: '=', values: p.balance, cls: 'tot', running: true, signed: true },
          { name: 'Working capital required', hint: 'Shortage to add next month', values: p.capitalRequired, need: true, dash: true },
        ]} />
        {canEdit && <p className={s.muted}>Client pays late or less? Type the amount in the purple cells.</p>}
      </section>
      <section className={s.box} aria-label="Cash position over the contract">
        <span className={s.row}><h3 className={s.title}>Cash position over the contract</h3><InfoTip inline label="Cash position">Collected minus expenses, added up from the first month, before any working capital is added. Below zero means the contract needs working capital.</InfoTip></span>
        <CashChart values={p.accCash} cap={cap} posted={posted} months={p.revenue.map((_, m) => at(m))} />
        {need < 0.5 ? <Notice tone="good"><b>Collections cover the expenses in every month. No working capital required.</b></Notice>
          : <Notice tone={over ? 'bad' : 'warn'}><span><b>Working capital required: {formatK(need)}.</b> Cash is lowest in {monthLong(monthAt(c, p.lowestCashAt))}. {over ? `That is ${formatK(need - cap)} above the approved ${formatK(cap)}.` : `Within the approved ${formatK(cap)}.`}</span></Notice>}
      </section>
    </>
  );

  const isActual = month < posted;
  const required = p.capitalRequired[month];
  const before = p.balance[month - 1] ?? 0;
  const next = month < n - 1 ? monthLong(monthAt(c, month + 1)) : 'the month after the contract ends';
  const line = (name: string, budget: number, value: number, o: { up?: boolean; cls?: string; edit?: boolean } = {}) => (
    <tr className={o.cls}>
      <td>{name}</td><td className="n">{formatExact(budget)}</td>
      <td className="n">{o.edit && canEdit && !isActual ? <NumberField value={value} changed={changed(month)} label={`${name}, ${monthLong(monthAt(c, month))}`} onCommit={(v) => edit(month, v)} /> : formatExact(value)}</td>
      <Diff exact value={value - budget} goodWhenUp={o.up} />
    </tr>
  );
  const monthView = (
    <>
      <MonthStrip posted={posted} value={month} onChange={setPicked} cards={p.balance.map((v, m) => {
        const short = p.capitalRequired[m] > 0.5;
        return {
          name: at(m), kind: m < posted ? 'Actual' : changed(m) ? 'Forecast' : 'Budget', badge: formatNumber(v), tone: short ? 'bad' : m < posted || changed(m) ? 'good' : 'plan',
          about: short ? `working capital required ${formatK(p.capitalRequired[m])}` : `cash at month end ${formatK(v)}`,
        };
      })} />
      <div className={s.two}>
        <section className={s.box} aria-label={`Cash in ${monthLong(monthAt(c, month))}`}>
          <span className={s.row}><h3 className={s.title}>{monthLong(monthAt(c, month))}</h3><Chip tone={isActual ? 'neutral' : 'info'}>{isActual ? 'Actuals posted' : 'Not posted yet'}</Chip></span>
          <table className={mergeClasses(s.table, s.cols)}>
            <thead><tr><th>{THOUSAND}</th><th className="n"><Kind kind="Budget" /></th><th className="n"><Kind kind={isActual ? 'Actual' : 'Forecast'} /></th><th className="n">Difference</th></tr></thead>
            <tbody>
              {line(isActual ? 'Collected' : 'Expected collection', p.invoicePlan[month], p.collected[month], { up: true, edit: true })}
              {line(isActual ? 'Actual expenses incurred' : 'Expected expenses', p.totalBudget[month], p.totalCost[month])}
              {line('Net cash this month', p.invoicePlan[month] - p.totalBudget[month], p.netCash[month], { up: true, cls: 'tot' })}
            </tbody>
          </table>
          <p className={s.muted}>Budget is the invoice plan and the cost budget of the month.</p>
        </section>
        <section className={s.box} aria-label="Working capital">
          <h3 className={s.title}>Working capital</h3>
          <table className={s.table}><tbody>
            <tr><td>Carried over from last month</td><td className={cx('n', before < -0.05 && 'bad')}>{formatExact(before)}</td></tr>
            <tr><td>Working capital added</td><td className="n">{formatExact(added(month))}</td></tr>
            <tr><td>Net cash this month</td><td className={cx('n', p.netCash[month] < -0.05 && 'bad')}>{formatExact(p.netCash[month])}</td></tr>
            <tr className="tot"><td>Cash at month end</td><td className={cx('n', required > 0.05 ? 'bad' : 'good')}>{formatExact(p.balance[month])}</td></tr>
          </tbody></table>
          {required > 0.05 ? <Notice tone="bad"><span><b>Working capital required: {formatK(required)}.</b> Add it in {next}.</span></Notice>
            : <Notice tone="good"><span><b>Extra cash: {formatK(p.balance[month])}.</b> No working capital required.</span></Notice>}
        </section>
      </div>
    </>
  );

  return (
    <div className={s.stack}>
      <div className={s.between}>
        <span className={s.row}>{picker}<Toggle label="View" value={mode} onChange={setMode} options={[{ key: 'year' as Mode, label: 'Full year' }, { key: 'month' as Mode, label: 'Month' }]} /></span>
        <KeyFigures title="Billing and cash figures" icon={<Wallet size={16} />} summary={need > 0.5 ? `working capital required ${formatWholeK(need)}` : 'no working capital required'} flagged={['alert', 'alerts']} items={[
          { label: 'Invoiced', value: formatWholeK(bill.invoicedToDate), info: 'The months posted so far.' },
          { label: 'Collected', value: formatWholeK(bill.collectedToDate) },
          { label: 'Still to collect', value: formatWholeK(bill.toCollect) },
          { label: 'Working capital required', value: need > 0.5 ? formatWholeK(need) : 'None', sub: need > 0.5 ? at(p.lowestCashAt) : '', tone: over ? 'bad' : undefined, status: over ? 'above the approved amount' : 'within the approved amount', info: `The most this contract needs at one time. Approved: ${formatK(cap)}.` },
        ]} />
      </div>
      {mode === 'year' ? yearView : monthView}
      <section className={s.box} aria-label="Revenue gap">
        <h3 className={s.title}>Revenue gap {gap ? `in ${monthLong(gap.month)}` : 'this month'}</h3>
        {!gap ? <p className={s.muted}>Post a month of actuals to see this.</p> : gap.total < 0.5 ? <Notice tone="good"><b>Billed at full contract value.</b></Notice> : (
          <>
            <p className={s.text}><b>Billed {formatNumber(gap.billed)} against {formatNumber(gap.plan)}</b> · gap {formatNumber(gap.total)} · whole contract</p>
            <table className={s.table}><tbody>
              {([['Service deductions', 'deductions'], ['Credit notes', 'creditNotes']] as const).map(([name, key]) => (
                <tr key={key}><td>{name}</td><td className="n">{hod && active ? <SmallNumber label={name} value={gap[key]} onSave={(v) => update((d) => explainGap(d, c.id, gap.month, { [key]: v }, role))} /> : formatNumber(gap[key])}</td></tr>
              ))}
              <tr className="tot"><td>Not yet explained</td><td className={cx('n', gap.unexplained > 0.05 ? 'bad' : 'good')}>{formatNumber(gap.unexplained)}</td></tr>
            </tbody></table>
            {gap.unexplained <= 0.05 ? <p className={cx(s.text, s.good)}>Gap explained.</p>
              : hod ? <p className={s.muted}>Fill in the deductions and credit notes to explain the gap.</p>
              : gap.asked ? <p className={s.muted}>Asked the HOD to explain.</p>
              : active && <div><Button appearance="primary" onClick={() => { update((d) => askGap(d, c.id, gap.month, role)); notify('Sent to the HOD'); }}>Ask the HOD to explain</Button></div>}
          </>
        )}
      </section>
    </div>
  );
}
