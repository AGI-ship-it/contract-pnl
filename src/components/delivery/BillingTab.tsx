import { Button, Field, Input } from '@fluentui/react-components';
import { ReceiptText, Wallet } from 'lucide-react';
import { useState } from 'react';
import { isHod } from '../../lib/pnl/access';
import { askGap, explainGap, gapOf, updateContract } from '../../lib/pnl/actions';
import { computeBilling, computePnl, openBook } from '../../lib/pnl/calc';
import { formatK, formatNumber, formatWholeK, monthAt, monthLong, monthShort, sum, THOUSAND } from '../../lib/pnl/format';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import { EmptyState } from '../EmptyState';
import { KeyFigures } from '../pnl/KeyFigures';
import { RequestTable } from '../pnl/RequestTable';
import { Notice, cx, useParts } from '../pnl/parts';
import { Chip, type Tone } from '../ui';
import { CashChart } from './CashChart';
import type { TabProps } from './Delivery';
import { WorkingCapitalDialog } from './requestDialogs';

const OVERDUE_DAYS = 90;
const INVOICES_SHOWN = 5;

/** A number saved when the field is left */
function SmallNumber({ label, value, disabled, max, onSave }: { label: string; value: number; disabled?: boolean; max?: number; onSave: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const notify = useNotify();
  const leave = () => {
    const v = Number(text);
    if (text !== null && Number(text) !== value) {
      if (text.trim() !== '' && v >= 0 && (!max || v <= max)) onSave(v);
      else notify(max ? `Type a number from 0 to ${max}.` : `Type an amount of 0 or more, in ${THOUSAND}.`, undefined, { intent: 'warning' });
    }
    setText(null);
  };
  return <Input aria-label={label} inputMode="decimal" style={{ width: 110 }} disabled={disabled} value={text ?? String(value)} onChange={(_, d) => setText(d.value)} onBlur={leave} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}

export function BillingTab({ contract: c, view, picker }: TabProps) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const [asking, setAsking] = useState(false);
  const b = openBook(data, c.id);
  const p = computePnl(b, view);
  const bill = computeBilling(b, p);
  const cap = b.approvedWorkingCapital;
  const extra = Math.max(0, bill.peakCashNeed - cap);
  const posted = c.monthsPosted;
  const at = (m: number) => monthAt(c, m);
  const terms = role === 'commercial' || role === 'finance';
  const active = c.status === 'Active';
  const hod = isHod(role);
  const ids = view === 'all' ? b.subJobs.map((j) => j.id) : [view];
  const gap = gapOf(data, c.id);

  const invoices = bill.invoices.filter((i) => i.m < posted).reverse().slice(0, INVOICES_SHOWN).map((i) => {
    const status: [string, Tone] = i.paid ? ['Collected', 'good'] : !i.sent ? ['Draft for HOD review', 'neutral'] : (posted - i.sentAt) * 30 > OVERDUE_DAYS ? ['Overdue', 'bad'] : ['Sent to client', 'warn'];
    return { ...i, status };
  });
  const cashRows: [string, number[], signed?: boolean][] = [['Invoice plan', p.revenueBudget], ['Earned and forecast', p.revenue], ['Collected and expected', bill.collected], ['Cost paid', bill.paidOut], ['Net cash this month', bill.collected.map((v, m) => v - bill.paidOut[m]), true], ['Cash position built up', bill.accCash, true]];

  return (
    <div className={s.stack}>
      <div className={s.between}>
        <div className={s.row}>{picker}<span className={s.muted}>{posted ? `${monthShort(at(0))} to ${monthShort(at(posted - 1))} posted` : 'No actuals posted yet'} · {THOUSAND}</span></div>
        <KeyFigures title="Billing and cash figures" icon={<Wallet size={16} />} summary={`${formatWholeK(bill.receivables)} to collect`} flagged={['above the cap', 'above the cap']} items={[
          { label: 'Invoiced', value: formatWholeK(bill.invoicedToDate) },
          { label: 'Collected', value: formatWholeK(bill.collectedToDate) },
          { label: 'To collect', value: formatWholeK(bill.receivables), info: `Receivables, expected within ${c.daysToCollect} days.` },
          { label: 'Not invoiced', value: formatWholeK(bill.wip), info: 'Work in progress: earned but not invoiced yet.' },
          { label: 'Working capital', value: formatWholeK(bill.workingCapitalRequired), tone: bill.workingCapitalRequired > cap ? 'bad' : undefined, status: bill.workingCapitalRequired > cap ? 'above the cap' : 'within the cap', info: `Required now: work in progress + receivables − payables of ${formatK(bill.payables)}. The cap is ${formatK(cap)}.` },
          { label: 'Peak cash', value: formatWholeK(bill.peakCashNeed), tone: extra ? 'bad' : undefined, status: extra ? 'above the cap' : 'within the cap', info: `The most cash this contract needs at one time. ${extra ? `${formatK(extra)} above the cap` : 'Within the cap'}. With this contract’s own days to invoice and collect. The P&L tab assumes invoices one month after the work, so the two differ.` },
        ]} />
      </div>
      <div className={s.two}>
        <section className={s.box} aria-label="Cash position over the contract">
          <h3 className={s.title}>Cash position over the contract</h3>
          <CashChart values={bill.accCash} cap={cap} posted={posted} months={p.revenue.map((_, m) => monthShort(at(m)))} />
          <div className={s.row}>
            <Field label="Days to invoice"><SmallNumber label="Days to invoice" max={240} value={c.daysToInvoice} disabled={!terms} onSave={(daysToInvoice) => update((d) => updateContract(d, c.id, { daysToInvoice }))} /></Field>
            <Field label="Days to collect"><SmallNumber label="Days to collect" max={240} value={c.daysToCollect} disabled={!terms} onSave={(daysToCollect) => update((d) => updateContract(d, c.id, { daysToCollect }))} /></Field>
            <Field label="Working capital injection cap"><Input disabled value={formatNumber(cap)} style={{ width: 160 }} /></Field>
          </div>
          {active && (extra > 0 ? (
            <Notice tone="bad" action={hod && view !== 'all' && <Button size="small" onClick={() => setAsking(true)}>Request extra working capital</Button>}>
              <span><b>Peak need of {formatK(bill.peakCashNeed)} is above the cap by {formatK(extra)}.</b> Invoice within {Math.max(0, c.daysToInvoice - 7)} days and collect within {Math.max(30, c.daysToCollect - 30)} days, phase cost, or ask for an injection.</span>
            </Notice>
          ) : <Notice tone="good"><b>Peak need of {formatK(bill.peakCashNeed)} stays within the cap.</b></Notice>)}
        </section>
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
      <section className={s.box} aria-label="Invoices and expected collections">
        <h3 className={s.title}>Invoices and expected collections</h3>
        {invoices.length === 0 ? <EmptyState size="sm" icon={ReceiptText} title="No invoices yet">Invoices appear once the first month is posted.</EmptyState> : (
          <table className={s.table}>
            <thead><tr><th>Invoice</th><th>Month</th><th className="n">Amount</th><th>Status</th><th>Expected receipt</th></tr></thead>
            <tbody>{invoices.map((i) => <tr key={i.m}><td>INV-{c.id}-{String(i.m + 1).padStart(2, '0')}</td><td>{monthLong(at(i.m))}</td><td className="n">{formatNumber(i.amount)}</td><td><Chip tone={i.status[1]}>{i.status[0]}</Chip></td><td>{i.paid ? 'Received' : monthLong(at(Math.floor(i.paidAt)))}</td></tr>)}</tbody>
          </table>
        )}
      </section>
      <section className={s.box} aria-label="Cash by month">
        <h3 className={s.title}>Cash by month</h3>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>Line</th>{p.revenue.map((_, m) => <th key={m} className="n">{monthShort(at(m))}<small>{m < posted ? 'Actual' : 'Forecast'}</small></th>)}<th className="n">Total</th></tr></thead>
            <tbody>{cashRows.map(([name, v, signed], i) => <tr key={name} className={signed ? 'tot' : undefined}><td style={{ whiteSpace: 'nowrap' }}>{name}</td>{v.map((x, m) => <td key={m} className={cx('n', signed && x < -0.05 && 'bad')}>{formatNumber(x)}</td>)}<td className="n"><b>{i === cashRows.length - 1 ? '' : formatNumber(sum(v))}</b></td></tr>)}</tbody>
          </table>
        </div>
        <p className={s.muted}>Invoices go out {c.daysToInvoice} days after the month and are collected {c.daysToCollect} days later. Suppliers (material and subcontractors) are paid 60 days later.</p>
      </section>
      <section className={s.box} aria-label="Working capital requests">
        <div className={s.between}><h3 className={s.title}>Working capital requests</h3>{hod && active && <Button onClick={() => setAsking(true)}>Request extra working capital</Button>}</div>
        <RequestTable kind="workingCapital" subJobIds={ids} />
      </section>
      {asking && <WorkingCapitalDialog contract={c} subJobId={view} onClose={() => setAsking(false)} />}
    </div>
  );
}
