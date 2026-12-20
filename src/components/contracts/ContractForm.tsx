import { Button, Popover, PopoverSurface, PopoverTrigger, ProgressBar, Tab, TabList, ToolbarButton, ToolbarDivider, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Info, CalendarCheck, Check, CircleCheckBig, ClipboardList, FileText, GitFork, Lock, Pencil, Pin, Plus, Save, SaveAll, Trash2, type LucideIcon } from 'lucide-react';
import { Fragment, useState } from 'react';
import { HEADING_FONT } from '../../design/type';
import { avatarTone, clientInitials } from '../../lib/avatar';
import { formatDate } from '../../lib/format';
import { isHod, viewsFor } from '../../lib/pnl/access';
import { activate, backToCreate, complete, deleteContract, postActuals, recallBudget, toBudgetStage } from '../../lib/pnl/actions';
import { computePnl, openBook, type View } from '../../lib/pnl/calc';
import { marginState } from '../../lib/pnl/forecast';
import { formatK, formatPercent, monthAt, monthLong, monthShort } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { STAGES, jobsOf, nextStep, stageChecks, stageOf } from '../../lib/pnl/stages';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract, PnlData } from '../../types/pnl';
import { ActivityTimeline } from '../ActivityTimeline';
import { CommandBar } from '../CommandBar';
import { Delivery } from '../delivery/Delivery';
import { Notice, Modal } from '../pnl/parts';
import { Chip, PersonAvatar } from '../ui';
import { AnswerBudget } from './AnswerBudget';
import { BudgetStage } from './BudgetStage';
import { CreateStage } from './CreateStage';
import { LogActivityDialog } from './LogActivityDialog';

export type DeliveryTab = 'pnl' | 'billing' | 'manpower' | 'dashboard';
export interface OpenTarget { tab?: DeliveryTab; view?: View }
export type OpenContract = (contractId: string, target?: OpenTarget) => void;

// The record page of the work order app: header card, stage cards, side card, next step at the bottom
const useStyles = makeStyles({
  page: { display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '16px' },
  card: { backgroundColor: tokens.colorNeutralBackground1, borderRadius: '12px', border: `1px solid ${tokens.colorNeutralStroke2}`, boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.04)', minWidth: 0 },
  header: { display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 20px', flexWrap: 'wrap' },
  identity: { display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 0', minWidth: '280px' },
  avatar: { width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: tokens.fontWeightSemibold },
  idText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: 1 },
  nameRow: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 },
  name: { fontFamily: HEADING_FONT, fontSize: '18px', lineHeight: '24px', fontWeight: tokens.fontWeightSemibold, margin: 0, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  badge: { flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 10px', borderRadius: '999px', backgroundColor: tokens.colorBrandBackground2, fontSize: '11px', fontWeight: tokens.fontWeightSemibold, letterSpacing: '0.06em', textTransform: 'uppercase' },
  facts: { display: 'flex', alignItems: 'center', flexWrap: 'wrap' },
  fact: { display: 'flex', flexDirection: 'column', gap: '1px', padding: '0 16px', borderLeft: `1px solid ${tokens.colorNeutralStroke2}`, ':first-child': { borderLeft: 'none' } },
  factValue: { fontWeight: tokens.fontWeightSemibold, fontSize: '13px', lineHeight: '18px' },
  factLabel: { color: tokens.colorNeutralForeground3, fontSize: '12px', lineHeight: '16px' },
  tabs: { padding: '0 12px', borderTop: `1px solid ${tokens.colorNeutralStroke2}`, '& .fui-Tab': { paddingTop: '8px', paddingBottom: '8px' } },
  main: { padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' },
  stepper: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(150px, 1fr))', gap: '6px', padding: '6px', borderRadius: '16px', backgroundColor: tokens.colorNeutralBackground3, overflowX: 'auto' },
  step: {
    display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '10px', textAlign: 'left', minWidth: 0, padding: '12px 14px 14px', borderRadius: '11px', border: '1px solid transparent', backgroundColor: 'transparent', cursor: 'pointer', font: 'inherit', color: 'inherit',
    ':hover': { backgroundColor: tokens.colorSubtleBackgroundHover }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '-2px' },
  },
  stepOn: { backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorNeutralStroke2}`, boxShadow: '0 1px 2px rgba(24, 24, 27, 0.06), 0 6px 16px rgba(24, 24, 27, 0.07)', ':hover': { backgroundColor: tokens.colorNeutralBackground1 } },
  stepTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' },
  dot: { width: '34px', height: '34px', boxSizing: 'border-box', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: `1px solid ${tokens.colorNeutralStroke1}`, backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorNeutralForeground3 },
  dotDone: { color: tokens.colorStatusSuccessForeground1 },
  dotNow: { border: 'none', backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand },
  state: { display: 'inline-flex', alignItems: 'center', gap: '4px', height: '20px', padding: '0 8px', borderRadius: '999px', fontSize: '11px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap', backgroundColor: tokens.colorNeutralBackground4, color: tokens.colorNeutralForeground3 },
  stateDone: { color: tokens.colorStatusSuccessForeground1 },
  stateNow: { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2 },
  stepText: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 },
  stepNo: { fontSize: '10px', lineHeight: '14px', fontWeight: tokens.fontWeightBold, letterSpacing: '0.08em', textTransform: 'uppercase', color: tokens.colorNeutralForeground3 },
  stepName: { fontSize: '14px', lineHeight: '19px', fontWeight: tokens.fontWeightSemibold },
  hint: { fontSize: '12px', lineHeight: '16px', color: tokens.colorNeutralForeground3 },
  bar: { display: 'block', height: '3px', borderRadius: '999px', backgroundColor: tokens.colorNeutralStroke2, overflow: 'hidden' },
  fill: { display: 'block', height: '100%', backgroundColor: 'var(--chart-1)' },
  fillDone: { backgroundColor: 'var(--chart-good)' },
  pop: { display: 'flex', flexDirection: 'column', gap: '8px', width: '320px' },
  check: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' },
  box: { width: '14px', height: '14px', boxSizing: 'border-box', borderRadius: '4px', border: `1.5px solid ${tokens.colorNeutralStroke1}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  boxDone: { border: 'none', backgroundColor: tokens.colorNeutralBackgroundInverted, color: tokens.colorNeutralForegroundInverted },
  screenTitle: { fontFamily: HEADING_FONT, fontSize: '18px', lineHeight: '26px', fontWeight: tokens.fontWeightBold, margin: 0 },
  summary: { display: 'grid', gridTemplateColumns: 'auto auto', gap: '8px 24px', margin: 0, fontSize: '13px', lineHeight: '20px', '& dt': { color: tokens.colorNeutralForeground3 }, '& dd': { margin: 0, fontWeight: tokens.fontWeightSemibold, maxWidth: '260px' } },
  factBad: { color: tokens.colorStatusDangerForeground1 },
  factWarn: { color: tokens.colorStatusWarningForeground1 },
  next: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', paddingTop: '16px', borderTop: `1px solid ${tokens.colorNeutralStroke2}` },
});

const STAGE_ICON: LucideIcon[] = [FileText, GitFork, CalendarCheck, CircleCheckBig];

export function ContractForm({ contract: c, target, onBack }: { contract: Contract; target?: OpenTarget; onBack: () => void }) {
  const s = useStyles();
  const { data, role, setRole, update, pinned, setPinned } = usePnl();
  const notify = useNotify();
  const now = stageOf(c);
  const [page, setPage] = useState<'main' | 'log'>('main');
  const [looking, setLooking] = useState<number | null>(null);
  const [tab, setTab] = useState<DeliveryTab>(target?.tab ?? 'pnl');
  const [pickedView, setView] = useState<View | undefined>(target?.view);
  const [logOpen, setLogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const jobs = jobsOf(data, c.id);
  // A HOD works on their own sub-jobs. Everyone else on the parent contract or any sub-job.
  const own = viewsFor(data, role, c.id);
  const views: View[] = isHod(role) ? own : ['all', ...jobs.map((j) => j.id)];
  const view = pickedView && views.includes(pickedView) ? pickedView : views[0];

  const shown = looking ?? now;
  const done = (i: number) => i < now || c.status === 'Completed';
  const locked = shown > now;
  const next = nextStep(data, c);
  const checks = stageChecks(data, c, now);
  const doneCount = checks.filter((x) => x.done).length;
  const log = data.log.filter((a) => a.recordId === c.id);
  const on = pinned.includes(c.id);
  const commercial = role === 'commercial';
  const canDelete = commercial && (c.status === 'New' || c.status === 'Draft');
  const owner = now >= 2 && view !== 'all' ? ROLE_NAMES[jobs.find((j) => j.id === view)!.hod] : c.owner;

  const move = (change: (d: PnlData) => PnlData, title: string, body?: string) => { update(change); setLooking(null); notify(title, body); };
  const primary = (label: string, onClick: () => void, disabled?: boolean) => <Button appearance="primary" disabled={disabled} onClick={onClick}>{label}</Button>;
  const action = (() => {
    const month = monthShort(monthAt(c, c.monthsPosted));
    switch (c.status) {
      case 'New': return commercial && primary('Next step', () => move((d) => toBudgetStage(d, c.id, role), 'Stage: Sub-jobs and budget', 'Connect the budget, split it into sub-jobs, then send it.'), doneCount < checks.length);
      case 'Draft': return commercial && <Button onClick={() => move((d) => backToCreate(d, c.id, role), 'Stage: Create')}>Back to step 1</Button>;
      case 'Waiting': return commercial ? <Button onClick={() => move((d) => recallBudget(d, c.id, role), 'Approval request recalled')}>Recall</Button>
        : role === 'headFinance' ? <AnswerBudget contractId={c.id} /> : jobs.filter((j) => j.hod === role).map((j) => <AnswerBudget key={j.id} subJob={j} />);
      case 'Ready': return commercial && primary('Activate contract', () => move((d) => activate(d, c.id, role), 'Contract active', `Next: the finance team posts the ${month} actuals.`));
      case 'Active': return c.monthsPosted < c.months
        ? role === 'finance' && primary(`Post ${month} actuals`, () => move((d) => postActuals(d, c.id, role), `${month} actuals posted`, 'From D365, WMS and HCM.'))
        : commercial && primary('Complete contract', () => move((d) => complete(d, c.id, role), 'Contract completed'));
      default: return null;
    }
  })();
  const myTurn = !!next && (next.role === role || (c.status === 'Waiting' && jobs.some((j) => j.hod === role && j.approval === 'Waiting')) || (role === 'headFinance' && data.budgetVersions.some((v) => v.contractId === c.id && v.financeApproval === 'Pending')));

  const body = locked ? <Notice><span><b>Locked.</b> This step opens when “{STAGES[shown - 1].name}” is done.</span></Notice>
    : shown === 0 ? <CreateStage contract={c} /> : shown === 1 ? <BudgetStage key={role} contract={c} />
    : <Delivery contract={c} views={views} view={view} onView={setView} tab={tab} onTab={setTab} />;

  const main = (
    <section className={mergeClasses(s.card, s.main)} aria-label="Contract">
      <nav className={s.stepper} aria-label="Stages">
        {STAGES.map((x, i) => {
          const isDone = done(i);
          const active = !isDone && i === now;
          const list = stageChecks(data, c, i);
          const Icon = STAGE_ICON[i];
          const ok = list.filter((y) => y.done).length;
          return (
            <Popover key={x.name} openOnHover mouseLeaveDelay={200} withArrow positioning="below">
              <PopoverTrigger disableButtonEnhancement>
                <button type="button" className={mergeClasses(s.step, i === shown && s.stepOn)} aria-current={active ? 'step' : undefined} aria-label={`Step ${i + 1}. ${x.name}, ${isDone ? 'done' : active ? 'in progress' : 'not started'}`} onClick={() => setLooking(i === now ? null : i)}>
                  <span className={s.stepTop}>
                    <span className={mergeClasses(s.dot, isDone && s.dotDone, active && s.dotNow)}>{isDone ? <Check size={17} strokeWidth={3} /> : <Icon size={17} />}</span>
                    <span className={mergeClasses(s.state, isDone && s.stateDone, active && s.stateNow)}>{isDone ? 'Done' : active ? 'In progress' : i === now + 1 ? 'Up next' : <><Lock size={10} />Locked</>}</span>
                  </span>
                  <span className={s.stepText}>
                    <span className={s.stepNo}>Step {i + 1}</span><span className={s.stepName}>{x.name}</span>
                    <span className={s.hint}>{isDone ? 'Completed' : active ? (i === 2 ? `${c.monthsPosted} of ${c.months} months posted` : `${ok} of ${list.length} checks done`) : x.hint}</span>
                  </span>
                  <span className={s.bar} aria-hidden><span className={mergeClasses(s.fill, isDone && s.fillDone)} style={{ width: isDone ? '100%' : active ? `${(i === 2 ? c.monthsPosted / c.months : ok / list.length) * 100}%` : 0 }} /></span>
                </button>
              </PopoverTrigger>
              <PopoverSurface className={s.pop}>
                <b>{i + 1}. {x.name}{active ? '' : isDone ? ' · done' : ' · not started'}</b>
                {active && <ProgressBar value={i === 2 ? c.monthsPosted / c.months : ok / list.length} />}
                {list.map((y) => { const yes = isDone || y.done; return <span key={y.label} className={s.check}><span className={mergeClasses(s.box, yes && s.boxDone)}>{yes && <Check size={10} strokeWidth={4} aria-label="Done" />}</span>{y.label}</span>; })}
              </PopoverSurface>
            </Popover>
          );
        })}
      </nav>
      <div className={s.nameRow}>
        <h2 className={s.screenTitle}>{STAGES[shown].name}</h2>
        <Facts contract={c} view={isHod(role) ? view : 'all'} />
        <Button style={{ marginLeft: 'auto' }} icon={<ClipboardList size={16} />} onClick={() => setLogOpen(true)}>Log activity</Button>
      </div>
      {body}
      <div className={s.next} aria-label="Next step">
        {shown !== now ? (
          <><span className={s.stepText}><b>You are looking at step {shown + 1}.</b><span className={s.hint}>The contract is at step {now + 1}: {STAGES[now].name}.</span></span><span style={{ flex: 1 }} /><Button appearance="primary" onClick={() => setLooking(null)}>Go to the current step</Button></>
        ) : !next ? <span><b>Done.</b> The contract is completed.</span> : (
          <>
            <Chip tone="brand">Next</Chip>
            <span className={s.stepText}><b>{next.text}</b><span className={s.hint}>By {next.by}</span></span>
            <span style={{ flex: 1 }} />
            {myTurn ? action : <>{action}<Button appearance="primary" onClick={() => { setRole(next.role); notify(`Signed in as ${ROLE_NAMES[next.role]}`, undefined, { intent: 'info' }); }}>Act as {ROLE_NAMES[next.role]}</Button></>}
          </>
        )}
      </div>
    </section>
  );

  return (
    <>
      <CommandBar shareLabel={`${c.id} ${c.name}`} onBack={onBack}>
        <ToolbarButton icon={<Save />} disabled={!commercial} onClick={() => notify('Saved')}>Save</ToolbarButton>
        <ToolbarButton icon={<SaveAll />} onClick={() => { notify('Saved'); onBack(); }}>Save and close</ToolbarButton>
        <ToolbarButton icon={<Trash2 />} disabled={!canDelete} title={canDelete ? undefined : 'Only the commercial team deletes, and only new or draft contracts'} onClick={() => setDeleting(true)}>Delete</ToolbarButton>
        <ToolbarDivider />
      </CommandBar>
      <div className={s.page}>
        <section className={s.card} aria-label="Contract header">
          <div className={s.header}>
            <div className={s.identity}>
              <span className={s.avatar} style={avatarTone(c.name)} aria-hidden>{clientInitials(c.name)}</span>
              <div className={s.idText}>
                <div className={s.nameRow}>
                  <h1 className={s.name}>{c.name || 'Untitled contract'}</h1>
                  <span className={s.badge}><Pencil size={11} aria-hidden />{c.type}</span>
                  <Tooltip content={on ? 'Unpin' : 'Pin this contract'} relationship="label"><Button appearance="transparent" size="small" aria-pressed={on} icon={<Pin size={15} fill={on ? 'currentColor' : 'none'} />} onClick={() => setPinned(c.id, !on)} /></Tooltip>
                </div>
                <span className={s.hint}>{c.client}</span>
              </div>
            </div>
            <div className={s.facts}>
              <div className={s.fact}><span className={s.factValue}>{c.id}</span><span className={s.factLabel}>Contract ID</span></div>
              <div className={s.fact}><span className={s.factValue}>{formatK(c.value)}</span><span className={s.factLabel}>Contract value</span></div>
              <div className={s.fact}><PersonAvatar name={owner} size={30} label={<span className={s.stepText}><span className={s.factValue}>{owner}</span><span className={s.factLabel}>Owner</span></span>} /></div>
            </div>
          </div>
          <TabList className={s.tabs} selectedValue={page} onTabSelect={(_, d) => setPage(d.value as 'main' | 'log')}><Tab value="main">Main</Tab><Tab value="log">Log ({log.length})</Tab></TabList>
        </section>
        {page === 'log' ? (
          <section className={mergeClasses(s.card, s.main)} aria-label="Log">
            <div className={s.nameRow}><h2 className={s.screenTitle}>Log</h2><span className={s.hint}>Events on this contract, newest first</span><Button style={{ marginLeft: 'auto' }} icon={<Plus size={16} />} onClick={() => setLogOpen(true)}>Log activity</Button></div>
            <ActivityTimeline activities={log} />
          </section>
        ) : main}
      </div>
      {logOpen && <LogActivityDialog contract={c} view={isHod(role) ? view : undefined} onClose={() => setLogOpen(false)} />}
      {deleting && (
        <Modal title="Delete this contract?" onClose={() => setDeleting(false)} actions={<Button appearance="primary" onClick={() => { onBack(); setPinned(c.id, false); update((d) => deleteContract(d, c.id)); notify('Contract deleted', `${c.id} ${c.name}`); }}>Delete</Button>}>
          <span>{c.id} {c.name}, its sub-jobs and its budget are removed. You cannot undo this.</span>
        </Modal>
      )}
    </>
  );
}

/** Behind the info icon next to the step title: dates and open points during setup, the numbers in delivery. */
function Facts({ contract: c, view }: { contract: Contract; view: View }) {
  const s = useStyles();
  const { data, role } = usePnl();
  const jobs = jobsOf(data, c.id);
  if (stageOf(c) < 2) {
    const created = data.log.findLast((a) => a.recordId === c.id);
    const left = stageChecks(data, c, stageOf(c)).filter((x) => !x.done);
    const waiting = jobs.filter((j) => j.approval === 'Waiting').length;
    const [due, when] = c.status === 'New' ? ['Details due by', '2 working days after creation'] : c.status === 'Draft' ? ['Send to HODs by', '5 working days after creation']
      : c.status === 'Waiting' ? ['HOD approval due by', `3 working days · ${waiting} of ${jobs.length} waiting`] : ['Activation due by', `Before the start, ${monthLong(c.startMonth)}`];
    return (
      <FactsIcon rows={[
        ['Created', created ? formatDate(created.timestamp) : '–'], [due, when],
        ['Still needed', left.length ? left.map((x) => x.label).join(', ') : 'Nothing, ready for the next step'],
      ]} />
    );
  }
  // A HOD gets the numbers of the sub-job on screen
  const pnl = computePnl(openBook(data, c.id), view);
  const behind = pnl.gapAtEnd < -0.5;
  const state = marginState(data, c.id, view);
  const tone = state === 'bad' ? s.factBad : state === 'warn' ? s.factWarn : undefined;
  const mine = new Set(jobs.filter((j) => !isHod(role) || j.hod === role).map((j) => j.id));
  const open = [...data.revisions, ...data.workingCapital, ...data.staff].filter((r) => mine.has(r.subJobId) && r.status === 'Pending').length;
  return (
    <FactsIcon rows={[
      ['Forecast margin', `${formatPercent(pnl.forecastPct)}, target ${formatPercent(pnl.targetPct)}`, tone], ['Behind budget', behind ? formatK(-pnl.gapAtEnd) : 'None', tone],
      ['Working capital needed', pnl.workingCapitalNeeded > 0.5 ? formatK(pnl.workingCapitalNeeded) : 'None'],
      ['Month in work', c.monthsPosted < c.months ? monthShort(monthAt(c, c.monthsPosted)) : 'All posted'], ['Open requests', String(open)],
    ]} />
  );
}

function FactsIcon({ rows }: { rows: [label: string, value: string, tone?: string][] }) {
  const s = useStyles();
  return (
    <Popover withArrow openOnHover mouseLeaveDelay={150} positioning="below-start">
      <PopoverTrigger disableButtonEnhancement><Button appearance="subtle" size="small" icon={<Info size={16} />} aria-label="Contract summary" /></PopoverTrigger>
      <PopoverSurface aria-label="Contract summary">
        <dl className={s.summary}>{rows.map(([label, value, tone]) => <Fragment key={label}><dt>{label}</dt><dd className={tone}>{value}</dd></Fragment>)}</dl>
      </PopoverSurface>
    </Popover>
  );
}
