import { Button, Input, Link, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Check, FileUp, Link2, Plus, X } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { visibleSubJobs } from '../../lib/pnl/access';
import { addSubJob, budgetCost, clearBudget, connectBid, connectBudget, removeSubJob, sampleExcelBudget, sendBudget, updateSubJob } from '../../lib/pnl/actions';
import { openBook } from '../../lib/pnl/calc';
import { formatK, formatPercent, sum } from '../../lib/pnl/format';
import { OTHER_COST_LINES, ROLE_NAMES, SERVICES, SOURCE_NAMES } from '../../lib/pnl/reference';
import { approvalOrder, contractBudget, financeTurn, jobsOf, subJobBudget, versionOf } from '../../lib/pnl/stages';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract, SubJob } from '../../types/pnl';
import { FileName, Notice, Pick, Route, useParts } from '../pnl/parts';
import { NumberField } from '../pnl/NumberField';
import { statusTone } from '../pnl/RequestTable';
import { Chip } from '../ui';
import { AnswerBudget } from './AnswerBudget';
import { BidDialog, CopyDialog, HandDialog, NO_BID_NOTE } from './budgetDialogs';
import { HOD_OPTIONS } from './options';

const useStyles = makeStyles({
  // Figures sit under their left aligned headings, as in the P&L
  left: { '& .n': { textAlign: 'left' } },
  steps: { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' },
  step: {
    width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer', borderRadius: '10px',
    border: `1px solid ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1,
    ':hover': { backgroundColor: tokens.colorNeutralBackground3 }, ':disabled': { cursor: 'default', color: tokens.colorNeutralForeground3, backgroundColor: tokens.colorNeutralBackground1 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  stepOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 },
  no: { width: '26px', height: '26px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '13px', fontWeight: 600, border: `1px solid ${tokens.colorNeutralStroke1}` },
  noOn: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand, border: 'none' },
  stepText: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  sources: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' },
  source: {
    display: 'flex', gap: '12px', alignItems: 'flex-start', textAlign: 'left', padding: '16px', borderRadius: '12px', font: 'inherit', color: 'inherit', cursor: 'pointer',
    border: `1px solid ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1, '& svg': { color: tokens.colorBrandForeground1, flexShrink: 0 },
    ':hover': { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px', alignItems: 'start' },
  mine: { border: `1px solid ${tokens.colorBrandStroke1}` },
  meter: { height: '8px', borderRadius: '4px', backgroundColor: 'var(--chart-track)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: '4px' },
});
const LOW_MARGIN = 10;

export function BudgetStage({ contract: c }: { contract: Contract }) {
  const { role } = usePnl();
  if (role === 'commercial' && c.status === 'Draft') return <BudgetSteps contract={c} />;
  return <BudgetApproval contract={c} />;
}

/** Step 2 for the commercial team: connect the budget, split it, send it. */
function BudgetSteps({ contract: c }: { contract: Contract }) {
  const s = useParts();
  const x = useStyles();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const file = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<'bid' | 'copy' | 'hand' | null>(null);
  const b = openBook(data, c.id);
  const jobs = b.subJobs;
  const version = versionOf(data, c.id);
  const total = version?.total;
  const { revenue, shares, cost: jobCosts } = contractBudget(b);
  const typedCost = !!total && jobs.some((j) => j.monthlyCost !== undefined);
  const splitOk = !!total && shares === 100 && jobs.every((j) => !!j.service);
  const [picked, setStep] = useState(total ? 1 : 0);
  const step = Math.min(picked, total ? 1 : 0);
  const bid = data.wonBids.find((w) => w.id === c.wonBid);
  const rejected = jobs.filter((j) => j.approval === 'Rejected');

  const source = (icon: ReactNode, title: string, text: string, onClick: () => void) => (
    <button type="button" className={x.source} onClick={onClick}>{icon}<span className={x.stepText}><b>{title}</b><span className={s.muted}>{text}</span></span></button>
  );
  const upload = source(<FileUp size={20} />, 'Upload budget Excel', bid ? 'Use a newer costing sheet instead.' : 'Upload the costing sheet, for bids not in D365.', () => file.current?.click());

  const connect = (
    <section className={s.box} aria-label="Connect the budget">
      <h3 className={s.title}>Connect the budget</h3>
      <p className={s.muted}>{bid ? <>This contract is linked to won bid <b>{bid.id}</b>. Its signed costing sheet is the budget.</> : 'Bring in the signed costing. Pick one.'}</p>
      <div className={x.sources}>
        {bid ? source(<Link2 size={20} />, 'Connect to D365', `Load the costing sheet of ${bid.id}.`, () => { update((d) => connectBid(d, c.id, bid, false, role)); notify('Budget loaded and split by sub-job share'); })
          : source(<Link2 size={20} />, 'Connect to D365', 'Load the costing sheet of the won bid in D365.', () => setDialog('bid'))}
        {upload}
      </div>
      <p className={s.muted}>
        {bid ? <Link onClick={() => setDialog('bid')}>Change bid</Link>
          : <>Other ways: <Link onClick={() => setDialog('copy')}>copy from a previous contract</Link> · <Link onClick={() => setDialog('hand')}>enter by hand</Link>. A budget with no signed bid also needs the Head of Finance.</>}
      </p>
    </section>
  );

  const manpower = sum(total?.roles.map((r) => r.headcount * r.costPerHead) ?? []);
  const cost = manpower + sum(Object.values(total?.costs ?? {}));
  const line = (name: ReactNode, v: number, cls?: string) => <tr className={cls}><td>{name}</td><td className="n">{formatK(v)}</td><td className="n">{formatK(v * c.months)}</td></tr>;
  const budget = total && version && (
    <section className={s.box} aria-label="Budget">
      <div className={s.between}>
        <span className={s.row}><h3 className={s.title}>Budget</h3><Chip tone={version.needsHeadOfFinance ? 'bad' : 'good'}>{version.needsHeadOfFinance ? 'No signed bid' : 'Signed bid'}</Chip></span>
        <span className={s.muted}>{c.budgetSource && SOURCE_NAMES[c.budgetSource]}{version.file && <> · <FileName>{version.file}</FileName></>}</span>
      </div>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>Category</th><th className="n">A month</th><th className="n">Whole contract</th></tr></thead>
          <tbody>
            {line(<>Manpower <span className="soft">{total.roles.map((r) => `${r.headcount} ${r.role}`).join(', ')}</span></>, manpower)}
            {OTHER_COST_LINES.filter((l) => total.costs[l.key]).map((l) => <tr key={l.key}><td>{l.name}</td><td className="n">{formatK(total.costs[l.key])}</td><td className="n">{formatK(total.costs[l.key] * c.months)}</td></tr>)}
            {line('Total cost', cost, 'tot')}
            {line('Revenue', revenue)}
            <tr className="tot"><td>Target margin</td><td className="n" colSpan={2}>{revenue ? formatPercent(((revenue - cost) / revenue) * 100) : '–'}</td></tr>
          </tbody>
        </table>
      </div>
      <div><Button onClick={() => { update((d) => clearBudget(d, c.id)); setStep(0); }}>Change the budget source</Button></div>
    </section>
  );

  const approvers = [...approvalOrder(data, c.id).map((h) => ROLE_NAMES[h]), ...(version?.needsHeadOfFinance ? [ROLE_NAMES.headFinance] : [])];
  const send = () => {
    update((d) => sendBudget(d, c.id, role));
    notify(`Sent to ${approvers[0]}`, approvers[1] ? `${approvers[1]} gets it next.` : undefined);
  };

  const full = c.type === 'Single service' || jobs.length >= SERVICES.length;
  const split = (
    <section className={s.box} aria-label="Split by sub-job">
      <h3 className={s.title}>Split by sub-job</h3>
      <p className={s.muted}>Revenue follows the share of the contract. Cost a month starts from the budget: type your own figure once the team has worked it out. One HOD owns each P&L.</p>
      <div className={s.scroll}>
        <table className={mergeClasses(s.table, x.left)}>
          <thead><tr><th>Job code</th><th>Service</th><th>HOD</th><th className="n" style={{ width: 104, whiteSpace: 'normal' }}>Revenue share of contract %</th><th className="n">Revenue a month</th><th className="n">Cost a month</th><th className="n">Margin</th><th aria-label="Remove" /></tr></thead>
          <tbody>
            {jobs.map((j) => {
              const f = subJobBudget(b, j.id);
              const used = (name: string) => jobs.some((o) => o.id !== j.id && o.service === name);
              return (
                <tr key={j.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{j.id}</td>
                  <td><Pick label={`Service of ${j.id}`} width={196} value={j.service} options={SERVICES.map((v) => ({ key: v.name, label: used(v.name) ? `${v.name} (already added)` : v.name, disabled: used(v.name) }))}
                    onChange={(service) => { update((d) => updateSubJob(d, c.id, j.id, { service })); notify(`HOD set to ${ROLE_NAMES[SERVICES.find((v) => v.name === service)!.hod]}`, 'Change it if another HOD owns it here.', { intent: 'info' }); }} /></td>
                  <td><Pick label={`HOD of ${j.id}`} width={176} value={j.hod} options={HOD_OPTIONS} onChange={(hod) => update((d) => updateSubJob(d, c.id, j.id, { hod }))} /></td>
                  <td className="n"><Input aria-label={`Revenue share of ${j.id}`} type="number" min={0} max={100} style={{ width: 80 }} value={String(j.revenueShare)} onFocus={(e) => e.currentTarget.select()} onChange={(_, d) => update((y) => updateSubJob(y, c.id, j.id, { revenueShare: Math.max(0, Number(d.value) || 0) }))} /></td>
                  <td className="n">{formatK(f.revenue)}</td><td className="n"><NumberField value={f.cost} changed={j.monthlyCost !== undefined} label={`Cost a month of ${j.id}`} onCommit={(monthlyCost) => update((d) => updateSubJob(d, c.id, j.id, { monthlyCost }))} /></td><td className={f.marginPct < LOW_MARGIN ? 'n bad' : 'n'}>{f.revenue ? formatPercent(f.marginPct) : '–'}</td>
                  <td>{jobs.length > 1 && <Button appearance="subtle" size="small" icon={<X />} aria-label={`Remove ${j.id}`} onClick={() => update((d) => removeSubJob(d, c.id, j.id))} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={s.row}>
        {c.type === 'Single service' ? <span className={s.muted}>Single service contract: one sub-job only.</span> : !full && <Button icon={<Plus />} onClick={() => update((d) => addSubJob(d, c.id))}>Add sub-job</Button>}
        <span role="status" className={mergeClasses(s.text, shares === 100 ? s.good : s.bad)}>{shares === 100 ? 'Shares add up to 100%.' : `Shares add up to ${shares}%. ${shares > 100 ? `Remove ${shares - 100}` : `Add ${100 - shares}`}% more.`}</span>
      </div>
      {typedCost && <p className={s.text}>The costs add up to <b>{formatK(jobCosts)} a month</b>. The budget you connected has {formatK(budgetCost(total))}.</p>}
      <div className={s.row}><b className={s.text}>Approval</b><Route stops={approvers.map((name) => ({ name }))} /></div>
    </section>
  );

  // The third step, approval, starts when the budget is sent
  const steps = [
    { name: 'Connect budget', sub: total ? (version?.needsHeadOfFinance ? 'No signed bid' : 'Signed bid') : 'D365 or Excel', open: true },
    { name: 'Sub-jobs', sub: total ? `${jobs.length} sub-job${jobs.length === 1 ? '' : 's'} · ${shares}%` : 'Split and HODs', open: !!total },
    { name: 'Approval', sub: approvers.length > 1 ? 'One approver after the other' : `${approvers[0] ?? 'HOD'} accepts`, open: false },
  ];
  return (
    <>
      {rejected.length > 0 && <Notice tone="bad"><span><b>Rejected by {rejected.map((j) => ROLE_NAMES[j.hod]).join(', ')}.</b> {rejected.map((j) => j.rejectReason).filter(Boolean).join(' · ')}</span><span>Change the split and send again.</span></Notice>}
      <ol className={x.steps} aria-label="Steps to a budget">
        {steps.map((t, i) => (
          <li key={t.name}>
            <button type="button" className={mergeClasses(x.step, i === step && x.stepOn)} disabled={!t.open} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
              <span className={mergeClasses(x.no, i === step && x.noOn)}>{i < step ? <Check size={14} aria-label="Done" /> : i + 1}</span>
              <span className={x.stepText}><b>{t.name}</b><span className={s.muted}>{t.sub}</span></span>
            </button>
          </li>
        ))}
      </ol>
      {step === 0 ? budget ?? connect : split}
      <div className={s.between}>
        {step > 0 ? <Button onClick={() => setStep(step - 1)}>Back</Button> : <span />}
        {step === 0 && total && <Button appearance="primary" onClick={() => setStep(1)}>Continue to sub-jobs</Button>}
        {step === 1 && <Button appearance="primary" disabled={!splitOk} onClick={send}>Send to {approvers[0]}</Button>}
      </div>
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" hidden aria-label="Budget Excel" onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        update((d) => connectBudget(d, c.id, sampleExcelBudget(c), 'Excel upload', `${f.name} (lines read are sample values in this prototype)`, role));
        e.target.value = '';
        notify('Budget loaded', NO_BID_NOTE);
      }} />
      {dialog === 'bid' && <BidDialog contract={c} onClose={() => setDialog(null)} />}
      {dialog === 'copy' && <CopyDialog contract={c} onClose={() => setDialog(null)} />}
      {dialog === 'hand' && <HandDialog contract={c} onClose={() => setDialog(null)} />}
    </>
  );
}

function BudgetSummary({ contract: c, jobs, withStatus }: { contract: Contract; jobs: SubJob[]; withStatus?: boolean }) {
  const s = useParts();
  const { data } = usePnl();
  const b = openBook(data, c.id);
  const rows = jobs.map((j) => ({ j, f: subJobBudget(b, j.id) }));
  const revenue = sum(rows.map((r) => r.f.revenue));
  const cost = sum(rows.map((r) => r.f.cost));
  const pct = (rv: number, cs: number) => (rv && cs ? formatPercent(((rv - cs) / rv) * 100) : '–');
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>Sub-job</th><th>HOD</th><th className="n">Revenue share</th><th className="n">Revenue a month</th><th className="n">Cost a month</th><th className="n">Target margin</th>{withStatus && <th>Approval</th>}</tr></thead>
        <tbody>
          {rows.map(({ j, f }) => (
            <tr key={j.id}>
              <td>{j.id} {j.service}</td><td>{ROLE_NAMES[j.hod]}</td><td className="n">{j.revenueShare}%</td><td className="n">{formatK(f.revenue)}</td><td className="n">{f.cost ? formatK(f.cost) : '–'}</td><td className="n">{pct(f.revenue, f.cost)}</td>
              {withStatus && <td><Chip tone={statusTone(j.approval)}>{j.approval === 'Draft' ? 'Not sent' : j.approval}</Chip></td>}
            </tr>
          ))}
          {jobs.length > 1 && <tr className="tot"><td>Contract</td><td /><td className="n">{sum(jobs.map((j) => j.revenueShare))}%</td><td className="n">{formatK(revenue)}</td><td className="n">{cost ? formatK(cost) : '–'}</td><td className="n">{pct(revenue, cost)}</td>{withStatus && <td />}</tr>}
        </tbody>
      </table>
    </div>
  );
}

/** Step 2 for everyone else, and after it is sent: who accepted what. */
function BudgetApproval({ contract: c }: { contract: Contract }) {
  const s = useParts();
  const x = useStyles();
  const { data, role } = usePnl();
  const b = openBook(data, c.id);
  const version = versionOf(data, c.id);
  const jobs = visibleSubJobs(data, role).filter((j) => j.contractId === c.id);
  const others = jobsOf(data, c.id).length - jobs.length;
  if (c.status === 'New' || c.status === 'Draft') {
    return <><Notice>The commercial team prepares the split and budget, then sends it to the HODs.</Notice><section className={s.box}><BudgetSummary contract={c} jobs={jobs} withStatus /></section></>;
  }
  const meter = (pct: number) => <div className={x.meter} aria-hidden><div className={x.fill} style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: pct < LOW_MARGIN ? 'var(--chart-bad)' : 'var(--chart-good)' }} /></div>;
  const whole = contractBudget(b);
  const finance = version?.financeApproval;
  return (
    <>
      <h3 className={s.title}>Approval by each HOD{others > 0 && <span className={s.muted}> · You see your own sub-jobs</span>}</h3>
      <div className={x.cards}>
        {jobs.map((j) => {
          const f = subJobBudget(b, j.id);
          return (
            <section key={j.id} className={mergeClasses(s.box, j.hod === role && j.approval === 'Waiting' && x.mine)} aria-label={`${j.id} ${j.service}`}>
              <div className={s.between}><b>{j.id}</b><Chip tone={statusTone(j.approval)}>{j.approval === 'Draft' ? 'Not sent yet' : j.approval}</Chip></div>
              <p className={s.muted}>{j.service} · {ROLE_NAMES[j.hod]} · {j.revenueShare}% of the contract</p>
              <table className={s.table}><tbody>
                <tr><td>Revenue a month</td><td className="n">{formatK(f.revenue)}</td></tr><tr><td>Manpower a month</td><td className="n">{formatK(f.manpower)}</td></tr><tr><td>Other cost a month</td><td className="n">{formatK(f.other)}</td></tr>
                <tr className="tot"><td>Target margin</td><td className={f.marginPct < LOW_MARGIN ? 'n bad' : 'n'}>{formatPercent(f.marginPct)}</td></tr>
              </tbody></table>
              {meter(f.marginPct)}
              {j.rejectReason && <p className={mergeClasses(s.text, s.bad)}>Reason: {j.rejectReason}</p>}
              <AnswerBudget subJob={j} />
            </section>
          );
        })}
        {finance && (
          <section className={mergeClasses(s.box, role === 'headFinance' && finance === 'Pending' && x.mine)} aria-label="Head of Finance">
            <div className={s.between}><b>Head of Finance</b><Chip tone={finance === 'Pending' && !financeTurn(data, c.id) ? 'neutral' : statusTone(finance)}>{finance !== 'Pending' ? finance : financeTurn(data, c.id) ? 'Waiting' : 'Not sent yet'}</Chip></div>
            <p className={s.muted}>The budget has no signed bid: {c.budgetSource && SOURCE_NAMES[c.budgetSource].toLowerCase()}.</p>
            {others === 0 && <table className={s.table}><tbody><tr><td>Cost budget a month</td><td className="n">{formatK(whole.cost)}</td></tr><tr className="tot"><td>Target margin</td><td className="n">{whole.marginPct === null ? '–' : formatPercent(whole.marginPct)}</td></tr></tbody></table>}
            <AnswerBudget contractId={c.id} />
          </section>
        )}
      </div>
    </>
  );
}
