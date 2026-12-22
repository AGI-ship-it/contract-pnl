import { Button, Input, Link, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Check, FileSpreadsheet, LoaderCircle, FileUp, Link2, Plus, X } from 'lucide-react';
import { useContext, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { visibleSubJobs } from '../../lib/pnl/access';
import { addSubJob, budgetCost, clearBudget, connectBid, connectBudget, removeSubJob, sampleExcelBudget, sendBudget, updateSubJob } from '../../lib/pnl/actions';
import { openBook } from '../../lib/pnl/calc';
import { formatK, formatPercent, sum } from '../../lib/pnl/format';
import { OTHER_COST_LINES, ROLE_NAMES, SERVICES, SOURCE_NAMES } from '../../lib/pnl/reference';
import { approvalOrder, contractBudget, financeTurn, jobsOf, subJobBudget, versionOf } from '../../lib/pnl/stages';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract, SubJob } from '../../types/pnl';
import { FileName, Notice, Pick, Route, StageBar, useParts } from '../pnl/parts';
import { NumberField } from '../pnl/NumberField';
import { statusTone } from '../pnl/RequestTable';
import { Chip } from '../ui';
import { AnswerBudget } from './AnswerBudget';
import { BidDialog, CopyDialog, HandDialog, NO_BID_NOTE } from './budgetDialogs';
import { HOD_OPTIONS } from './options';

const useStyles = makeStyles({
  // Figures sit under their left aligned headings, as in the P&L
  left: { '& .n': { textAlign: 'left' } },
  // A small centred stepper: 1 - 2 - 3, close together, joined by short dashed lines
  steps: { listStyle: 'none', margin: 0, padding: '2px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' },
  stepItem: { display: 'flex', alignItems: 'center', gap: '6px' },
  joint: { width: '40px', height: 0, borderTop: `1.5px dashed ${tokens.colorNeutralStroke1}` },
  jointDone: { borderTop: '1.5px solid var(--step-done)' },
  step: {
    display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 14px 6px 6px', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer', borderRadius: '999px', border: '1px solid transparent', backgroundColor: 'transparent',
    transitionProperty: 'background-color, border-color', transitionDuration: '150ms',
    ':hover': { backgroundColor: tokens.colorNeutralBackground3 }, ':disabled': { cursor: 'default', color: tokens.colorNeutralForeground3, backgroundColor: 'transparent' }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  stepOn: { backgroundColor: tokens.colorBrandBackground2, border: `1px solid ${tokens.colorBrandStroke2}`, ':hover': { backgroundColor: tokens.colorBrandBackground2 } },
  no: { width: '28px', height: '28px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '13px', fontWeight: 600, border: `1px solid ${tokens.colorNeutralStroke1}`, backgroundColor: tokens.colorNeutralBackground1 },
  noOn: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand, border: 'none' },
  noDone: { backgroundImage: 'linear-gradient(135deg, #67B583, #44905F)', color: '#fff', border: 'none' },
  stepSub: { fontSize: '12px', lineHeight: '16px', color: tokens.colorNeutralForeground3 },
  stepText: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  sources: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' },
  source: {
    display: 'flex', gap: '12px', alignItems: 'flex-start', textAlign: 'left', padding: '16px', borderRadius: '12px', font: 'inherit', color: 'inherit', cursor: 'pointer',
    border: `1px solid ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1, '& svg': { color: tokens.colorBrandForeground1, flexShrink: 0 },
    ':hover': { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  // Two choice cards, centred: connect to D365 (recommended) or upload Excel
  choose: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px', width: '100%', maxWidth: '760px', margin: '0 auto' },
  option: {
    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '6px', padding: '28px 20px 22px', borderRadius: '14px', font: 'inherit', color: 'inherit', cursor: 'pointer',
    border: `1px solid ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1, boxShadow: tokens.shadow2,
    transitionProperty: 'transform, box-shadow, border-color, background-color', transitionDuration: '200ms',
    ':hover': { transform: 'translateY(-2px)', boxShadow: tokens.shadow8, border: `1px solid ${tokens.colorBrandStroke1}` },
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` }, ':disabled': { cursor: 'default', transform: 'none' },
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms', ':hover': { transform: 'none' } },
  },
  optionMain: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 },
  optionDone: { border: '1px solid var(--step-done)', backgroundColor: 'var(--delta-up)', ':hover': { border: '1px solid var(--step-done)' } },
  optionTitle: { fontSize: '15px', lineHeight: '22px', fontWeight: tokens.fontWeightSemibold, marginTop: '8px' },
  ribbon: { position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%)', padding: '2px 10px', borderRadius: '999px', fontSize: '11px', lineHeight: '16px', fontWeight: tokens.fontWeightSemibold, backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand, whiteSpace: 'nowrap' },
  // The small picture inside the connect card: D365, a dotted line, this contract
  link: { display: 'flex', alignItems: 'center', height: '44px' },
  tile: { width: '44px', height: '44px', borderRadius: '12px', '& > svg': { width: '22px', height: '22px' }, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '0.02em' },
  tileD365: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand },
  tileMine: { backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorNeutralForeground3, border: `1px dashed ${tokens.colorNeutralStroke1}` },
  tileDone: { backgroundImage: 'linear-gradient(135deg, #67B583, #44905F)', color: '#fff', border: 'none', animationName: { from: { transform: 'scale(0.6)' }, to: { transform: 'scale(1)' } }, animationDuration: '300ms', animationTimingFunction: 'cubic-bezier(.3,1.6,.6,1)' },
  tileUp: { backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorBrandForeground1, border: `1.5px dashed ${tokens.colorBrandStroke1}` },
  line: {
    position: 'relative', width: '64px', height: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundImage: `linear-gradient(90deg, ${tokens.colorBrandStroke1} 50%, transparent 50%)`, backgroundSize: '8px 2px',
    animationName: { from: { backgroundPosition: '0 0' }, to: { backgroundPosition: '16px 0' } }, animationDuration: '1s', animationTimingFunction: 'linear', animationIterationCount: 'infinite',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  fillBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: tokens.colorBrandBackground, animationName: { from: { width: '0%' }, to: { width: '100%' } }, animationDuration: '850ms', animationTimingFunction: 'ease-in-out', animationFillMode: 'forwards' },
  fillDone: { width: '100%', backgroundColor: 'var(--step-done)' },
  knot: { position: 'relative', zIndex: 1, width: '24px', height: '24px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorBrandStroke1}`, color: tokens.colorBrandForeground1 },
  knotDone: { border: 'none', backgroundImage: 'linear-gradient(135deg, #67B583, #44905F)', color: '#fff' },
  spin: { animationName: { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } }, animationDuration: '800ms', animationTimingFunction: 'linear', animationIterationCount: 'infinite' },
  foot: { textAlign: 'center' },
  // The sub-job split
  splitHead: { display: 'flex', flexDirection: 'column', gap: '2px' },
  split: { tableLayout: 'fixed', '& td': { verticalAlign: 'middle' }, '& .fui-Dropdown': { position: 'relative' }, '& .fui-Dropdown__button': { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block', textAlign: 'left', paddingRight: '30px' }, '& .fui-Dropdown__expandIcon': { position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' } },
  code: { fontFamily: tokens.fontFamilyMonospace, fontSize: '12px', padding: '3px 8px', borderRadius: '6px', backgroundColor: tokens.colorNeutralBackground3, whiteSpace: 'nowrap' },
  share: { width: '88px' },
  unit: { color: tokens.colorNeutralForeground3, fontSize: '12px' },
  sum: { display: 'inline-flex', alignItems: 'center', gap: '4px' },
  splitFoot: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', paddingTop: '4px', borderTop: `1px solid ${tokens.colorNeutralStroke3}` },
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
  const bar = useContext(StageBar);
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
  const upload = source(<FileUp size={20} />, 'Upload budget Excel', 'Upload the costing sheet, for bids not in D365.', () => file.current?.click());

  // Loading plays in two beats: the line fills, then the contract turns green, then the budget opens
  const [phase, setPhase] = useState<'idle' | 'linking' | 'done'>('idle');
  const load = () => {
    if (!bid || phase !== 'idle') return;
    setPhase('linking');
    window.setTimeout(() => setPhase('done'), 900);
    window.setTimeout(() => { update((d) => connectBid(d, c.id, bid, false, role)); notify('Budget loaded and split by sub-job share'); setPhase('idle'); }, 1600);
  };
  const connect = bid ? (
    <section className={s.box} aria-label="Connect the budget">
      <h3 className={s.title}>Connect the budget</h3>
      <div className={x.choose}>
        <button type="button" className={mergeClasses(x.option, x.optionMain, phase === 'done' && x.optionDone)} onClick={load} disabled={phase !== 'idle'} aria-label={`Connect to D365. Load the costing sheet of ${bid.id}.`}>
          <span className={x.ribbon}>Recommended</span>
          <span className={x.link} aria-hidden>
            <span className={mergeClasses(x.tile, x.tileD365)}>D365</span>
            <span className={x.line}>
              {phase !== 'idle' && <span className={mergeClasses(x.fillBar, phase === 'done' && x.fillDone)} />}
              <span className={mergeClasses(x.knot, phase === 'done' && x.knotDone)}>{phase === 'linking' ? <LoaderCircle size={13} className={x.spin} /> : phase === 'done' ? <Check size={13} /> : <Link2 size={13} />}</span>
            </span>
            <span className={mergeClasses(x.tile, x.tileMine, phase === 'done' && x.tileDone)}>{phase === 'done' ? <Check size={20} /> : <FileSpreadsheet size={20} />}</span>
          </span>
          <span className={x.optionTitle}>{phase === 'linking' ? 'Connecting…' : phase === 'done' ? 'Budget loaded' : 'Connect to D365'}</span>
          <span className={s.muted} role="status">{phase === 'idle' ? <>Load the signed costing sheet of <b>{bid.id}</b> · {formatK(bid.value)}</> : phase === 'linking' ? `Loading the costing sheet of ${bid.id}` : 'Split by sub-job share'}</span>
        </button>
        <button type="button" className={x.option} onClick={() => file.current?.click()} disabled={phase !== 'idle'}>
          <span className={x.link} aria-hidden><span className={mergeClasses(x.tile, x.tileUp)}><FileUp size={20} /></span></span>
          <span className={x.optionTitle}>Upload Excel</span>
          <span className={s.muted}>Use a newer costing sheet instead</span>
        </button>
      </div>
      <p className={mergeClasses(s.muted, x.foot)}>Linked to won bid {bid.id} · <Link onClick={() => setDialog('bid')}>Change bid</Link></p>
    </section>
  ) : (
    <section className={s.box} aria-label="Connect the budget">
      <h3 className={s.title}>Connect the budget</h3>
      <p className={s.muted}>Bring in the signed costing. Pick one.</p>
      <div className={x.sources}>
        {source(<Link2 size={20} />, 'Connect to D365', 'Load the costing sheet of the won bid in D365.', () => setDialog('bid'))}
        {upload}
      </div>
      <p className={s.muted}>Other ways: <Link onClick={() => setDialog('copy')}>copy from a previous contract</Link> · <Link onClick={() => setDialog('hand')}>enter by hand</Link>. A budget with no signed bid also needs the Head of Finance.</p>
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
  const totalMargin = revenue ? ((revenue - jobCosts) / revenue) * 100 : 0;
  const marginChip = (pct: number, has: boolean) => has ? <Chip tone={pct < LOW_MARGIN ? 'bad' : 'good'}>{formatPercent(pct)}</Chip> : <span>–</span>;
  const split = (
    <section className={s.box} aria-label="Split by sub-job">
      <div className={x.splitHead}>
        <h3 className={s.title}>Split by sub-job</h3>
        <p className={s.muted}>Revenue follows each share. Type the cost a month once the team has worked it out.</p>
      </div>
      <div className={s.scroll}>
        <table className={mergeClasses(s.table, x.left, x.split)} style={{ minWidth: 880 }}>
          <colgroup><col style={{ width: 132 }} /><col /><col /><col style={{ width: 112 }} /><col style={{ width: 108 }} /><col style={{ width: 108 }} /><col style={{ width: 80 }} /><col style={{ width: 40 }} /></colgroup>
          <thead><tr><th>Job code</th><th>Service</th><th>HOD</th><th>Share of contract</th><th>Revenue a month</th><th>Cost a month</th><th>Margin</th><th aria-label="Remove" /></tr></thead>
          <tbody>
            {jobs.map((j) => {
              const f = subJobBudget(b, j.id);
              const used = (name: string) => jobs.some((o) => o.id !== j.id && o.service === name);
              return (
                <tr key={j.id}>
                  <td><span className={x.code}>{j.id}</span></td>
                  <td><Pick label={`Service of ${j.id}`} width="100%" value={j.service} options={SERVICES.map((v) => ({ key: v.name, label: used(v.name) ? `${v.name} (already added)` : v.name, disabled: used(v.name) }))}
                    onChange={(service) => { update((d) => updateSubJob(d, c.id, j.id, { service })); notify(`HOD set to ${ROLE_NAMES[SERVICES.find((v) => v.name === service)!.hod]}`, 'Change it if another HOD owns it here.', { intent: 'info' }); }} /></td>
                  <td><Pick label={`HOD of ${j.id}`} width="100%" value={j.hod} options={HOD_OPTIONS} onChange={(hod) => update((d) => updateSubJob(d, c.id, j.id, { hod }))} /></td>
                  <td><Input aria-label={`Revenue share of ${j.id}`} type="number" min={0} max={100} className={x.share} contentAfter={<span className={x.unit}>%</span>} value={String(j.revenueShare)} onFocus={(e) => e.currentTarget.select()} onChange={(_, d) => update((y) => updateSubJob(y, c.id, j.id, { revenueShare: Math.max(0, Number(d.value) || 0) }))} /></td>
                  <td className="n">{formatK(f.revenue)}</td>
                  <td className="n"><NumberField value={f.cost} changed={j.monthlyCost !== undefined} label={`Cost a month of ${j.id}`} onCommit={(monthlyCost) => update((d) => updateSubJob(d, c.id, j.id, { monthlyCost }))} /></td>
                  <td>{marginChip(f.marginPct, !!f.revenue)}</td>
                  <td>{jobs.length > 1 && <Button appearance="subtle" size="small" icon={<X />} aria-label={`Remove ${j.id}`} onClick={() => update((d) => removeSubJob(d, c.id, j.id))} />}</td>
                </tr>
              );
            })}
            {jobs.length > 1 && (
              <tr className="tot">
                <td colSpan={3}>Total</td>
                <td><span role="status" className={mergeClasses(x.sum, shares === 100 ? s.good : s.bad)}>{shares === 100 ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}{shares}%</span></td>
                <td className="n">{formatK(revenue)}</td>
                <td className="n">{formatK(jobCosts)}</td>
                <td>{marginChip(totalMargin, !!revenue)}</td>
                <td />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {shares !== 100 && <Notice tone="bad">Shares add up to {shares}%. {shares > 100 ? `Remove ${shares - 100}` : `Add ${100 - shares}`}% to reach 100%.</Notice>}
      {typedCost && <p className={s.muted}>The costs add up to <b>{formatK(jobCosts)} a month</b>. The budget you connected has {formatK(budgetCost(total))}.</p>}
      <div className={x.splitFoot}>
        {c.type === 'Single service' ? <span className={s.muted}>Single service contract: one sub-job only.</span> : !full ? <Button appearance="secondary" icon={<Plus size={16} />} onClick={() => update((d) => addSubJob(d, c.id))}>Add sub-job</Button> : <span />}
        <span className={s.row}><span className={s.muted}>Approval</span><Route stops={approvers.map((name) => ({ name }))} /></span>
      </div>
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
          <li key={t.name} className={x.stepItem}>
            {i > 0 && <span className={mergeClasses(x.joint, i <= step && x.jointDone)} aria-hidden />}
            <button type="button" className={mergeClasses(x.step, i === step && x.stepOn)} disabled={!t.open} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
              <span className={mergeClasses(x.no, i === step && x.noOn, i < step && x.noDone)}>{i < step ? <Check size={14} aria-label="Done" /> : i + 1}</span>
              <span className={x.stepText}><b>{t.name}</b><span className={x.stepSub}>{t.sub}</span></span>
            </button>
          </li>
        ))}
      </ol>
      {step === 0 ? budget ?? connect : split}
      {bar.slot && createPortal(<>
        {step > 0 ? <Button onClick={() => setStep(step - 1)}>Back</Button> : <Button onClick={bar.backToCreate}>Back to step 1</Button>}
        {step === 0 && <Button appearance="primary" disabled={!total} title={total ? undefined : 'Connect or upload the budget first'} onClick={() => setStep(1)}>Continue to sub-jobs</Button>}
        {step === 1 && <Button appearance="primary" disabled={!splitOk} onClick={send}>Send to {approvers[0]}</Button>}
      </>, bar.slot)}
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
    return <><Notice tone="lock">The commercial team prepares the split and budget, then sends it to the HODs.</Notice><section className={s.box}><BudgetSummary contract={c} jobs={jobs} withStatus /></section></>;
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
