import { Button, CounterBadge, Popover, PopoverSurface, PopoverTrigger, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Check, ChevronLeft, ChevronRight, FileSpreadsheet, Lightbulb, MoveHorizontal, Percent, RotateCcw, ScrollText, SlidersHorizontal, TriangleAlert, Undo2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { exportCsv } from '../../lib/csv';
import { formatDateTime } from '../../lib/format';
import { isHod } from '../../lib/pnl/access';
import { editForecast, requestRevision, resetToRunRate, setOutcome, undoAdjustment } from '../../lib/pnl/actions';
import { computeAlerts, computePnl, openBook, revisionRoute, subJobIds, type Pnl } from '../../lib/pnl/calc';
import { cutToTarget, fixedSoFar, marginState, setMonth, setMonthsLeft, type Adjustment } from '../../lib/pnl/forecast';
import { formatK, formatNumber, formatPercent, formatWholeK, monthAt, monthLong, monthShort, round1, sum, THOUSAND } from '../../lib/pnl/format';
import { COST_LINES, ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { CostLineKey } from '../../types/pnl';
import { NumberField } from '../pnl/NumberField';
import { RequestTable } from '../pnl/RequestTable';
import { Diff, Notice, Route, cx, useParts } from '../pnl/parts';
import { Chip, Toggle } from '../ui';
import { AdjustPanel } from './AdjustPanel';
import type { TabProps } from './Delivery';
import { MarginByMonth } from './MarginByMonth';
import { MonthsGrid } from './MonthsGrid';
import { WorkingCapitalDialog } from './requestDialogs';

const useStyles = makeStyles({
  // Figures sit under their left aligned headings
  left: { '& .n': { textAlign: 'left', whiteSpace: 'nowrap' }, '& .n input': { textAlign: 'left' }, '& .sep': { paddingLeft: '18px' } },
  strip: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(max-content, 1fr)', gap: '14px', overflowX: 'auto', padding: '11px 12px 2px 2px' },
  chip: {
    position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '36px', padding: '0 10px', borderRadius: '10px', border: `1px dashed ${tokens.colorNeutralStroke1}`, backgroundColor: tokens.colorNeutralBackground1, color: 'inherit', font: 'inherit', fontSize: '13px', cursor: 'pointer',
    transitionProperty: 'box-shadow, background-color', transitionDuration: '150ms',
    ':hover': { boxShadow: tokens.shadow4 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  posted: { borderTopStyle: 'solid', borderRightStyle: 'solid', borderBottomStyle: 'solid', borderLeftStyle: 'solid', backgroundColor: tokens.colorNeutralBackground3 },
  chipOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2, ':hover': { backgroundColor: tokens.colorBrandBackground2 } },
  // Margins and cash: an icon button, coloured when there is an alert, with the figures in a popover
  plain: { color: tokens.colorNeutralForeground1 },
  keyBad: { '&.fui-Button, &.fui-Button:hover, &.fui-Button:hover:active': { backgroundColor: tokens.colorStatusDangerBackground1, border: `1px solid ${tokens.colorStatusDangerBorder1}` }, '& .fui-Button__icon': { color: tokens.colorStatusDangerForeground1 } },
  keyWarn: { '&.fui-Button, &.fui-Button:hover, &.fui-Button:hover:active': { backgroundColor: tokens.colorStatusWarningBackground1, border: `1px solid ${tokens.colorStatusWarningBorder1}` }, '& .fui-Button__icon': { color: tokens.colorStatusWarningForeground1 } },
  figures: { width: 'min(460px, calc(100vw - 48px))', maxHeight: 'min(70vh, 640px)', boxSizing: 'border-box', overflowY: 'auto', padding: '4px 20px' },
  figure: { display: 'flex', flexDirection: 'column', gap: '6px', padding: '14px 0', '& + &': { borderTop: `1px solid ${tokens.colorNeutralStroke2}` } },
  figureTop: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', lineHeight: '20px', '& > :nth-last-child(1)': { marginLeft: 'auto' } },
  figureValue: { display: 'inline-flex', alignItems: 'baseline', gap: '6px', whiteSpace: 'nowrap', color: tokens.colorNeutralForeground3, '& b': { fontSize: '15px', fontVariantNumeric: 'tabular-nums' } },
  // The month, with how far it is from the budget in a badge that cuts into the top right corner, like a notification. Posted months are grey with a solid border.
  when: { fontSize: '12px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap' },
  gap: { position: 'absolute', right: '-9px', top: '-9px', display: 'inline-flex', alignItems: 'center', gap: '3px', height: '17px', padding: '0 6px', boxSizing: 'border-box', borderRadius: '999px', boxShadow: '0 0 0 2px var(--panel-bg)', backgroundColor: tokens.colorNeutralBackground1, fontSize: '10px', lineHeight: '17px', fontWeight: tokens.fontWeightSemibold, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: tokens.colorStatusSuccessForeground1 },
  arrow: { fontSize: '7px' },
  gapBad: { color: tokens.colorStatusDangerForeground1 },
  // How to change a cost, drawn like the cost fields themselves
  hint: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: tokens.colorNeutralForeground2, '& > span': { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
  demo: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '3px', height: '22px', minWidth: '40px', padding: '0 7px', boxSizing: 'border-box', borderRadius: '6px', border: `1px solid ${tokens.colorBrandStroke2Contrast}`, backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2, fontWeight: tokens.fontWeightSemibold },
  caret: { width: '1.5px', height: '12px', backgroundColor: 'currentColor', animationName: { '0%, 49%': { opacity: 1 }, '50%, 100%': { opacity: 0 } }, animationDuration: '1.1s', animationIterationCount: 'infinite', '@media (prefers-reduced-motion: reduce)': { animationName: 'none' } },
  slide: { animationName: { '0%, 100%': { transform: 'translateX(-3px)' }, '50%': { transform: 'translateX(3px)' } }, animationDuration: '1.8s', animationTimingFunction: 'ease-in-out', animationIterationCount: 'infinite', '@media (prefers-reduced-motion: reduce)': { animationName: 'none' } },
  cols: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '16px', alignItems: 'start', '@media (max-width: 1370px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
  track: { position: 'relative', height: '18px', borderRadius: '9px', backgroundColor: 'var(--chart-track)', marginTop: '22px' },
  fill: { height: '100%', borderRadius: '9px', animationName: { from: { transform: 'scaleX(0)' } }, animationDuration: '900ms', animationTimingFunction: 'cubic-bezier(.2,.7,.2,1)', transformOrigin: 'left', transitionProperty: 'width', transitionDuration: '400ms', '@media (prefers-reduced-motion: reduce)': { animationName: 'none', transitionDuration: '0ms' } },
  mark: { position: 'absolute', top: '-5px', bottom: '-5px', width: '3px', borderRadius: '2px', backgroundColor: tokens.colorNeutralForeground1 },
  markDate: { backgroundColor: 'var(--chart-1)' },
  markText: { position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontSize: '12px', fontWeight: 600 },
  big: { fontSize: '20px', lineHeight: '28px', fontWeight: 700 },
  pop: { width: 'min(940px, calc(100vw - 48px))', maxHeight: 'min(70vh, 640px)', boxSizing: 'border-box', overflowY: 'auto', padding: '4px 20px' },
  popPart: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px 0', '& + section': { borderTop: `1px solid ${tokens.colorNeutralStroke2}` } },
  count: { position: 'relative', display: 'inline-flex', '& > .fui-CounterBadge': { position: 'absolute', top: '-5px', right: '-5px', pointerEvents: 'none' } },
  figs: { display: 'flex', gap: '18px', flexWrap: 'wrap' },
});

type Mode = 'month' | 'year' | 'grid';
const span = <T,>(n: number, f: (m: number) => T): T[] => Array.from({ length: n }, (_, m) => f(m));

export function PnlTab({ contract: c, view, picker }: TabProps) {
  const s = useStyles();
  const t = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const b = openBook(data, c.id);
  const p = computePnl(b, view);
  const { n, posted } = p;
  const [mode, setMode] = useState<Mode>('month');
  const [month, setMonthOpen] = useState(Math.min(posted, n - 1));
  const [adjust, setAdjust] = useState<Partial<Adjustment> | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const [askCapital, setAskCapital] = useState(false);
  const [figuresOpen, setFiguresOpen] = useState(false);

  const active = c.status === 'Active';
  const canEdit = active && posted < n;
  const at = (m: number) => monthAt(c, m);
  const alerts = computeAlerts(b, p);
  const behind = p.gapAtEnd < -0.5;
  const need = p.workingCapitalNeeded;
  const state = marginState(data, c.id, view);
  const fixed = state === 'warn' ? fixedSoFar(data, c.id, view) : 0;
  const overCapital = alerts.some((a) => a.kind === 'workingCapital');
  // Adjust forecast opens on the driver that went up most, over all the months left
  const startFix = (toTarget: boolean) => {
    const top = [...p.drivers].filter((d) => d.over > 0.5).sort((x, y) => y.over - x.over)[0];
    const a: Adjustment = { view, line: top ? (top.key === 'mp' ? 'manpower' : top.lines[0]) : 'ot', how: 'reduce', amount: 0, from: posted, to: n - 1, reason: '' };
    setAdjust({ ...a, amount: toTarget ? cutToTarget(data, c.id, a, role) : 0 });
  };
  const hodHere = view !== 'all' && b.subJobs.find((j) => j.id === view)?.hod === role;

  const editMonth = (line: CostLineKey, m: number, v: number) => update((d) => editForecast(d, c.id, (x) => setMonth(x, c.id, view, line, m, v, role)));
  const editRest = (line: CostLineKey, v: number) => { update((d) => editForecast(d, c.id, (x) => setMonthsLeft(x, c.id, view, line, v, role))); notify('Spread over the months left'); };
  const changed = (line: CostLineKey, m: number) => subJobIds(b, view).some((id) => b.manual(id, line, m) !== undefined);

  const exportSheet = () => {
    const rows: [string, number[]][] = [
      ['Budgeted revenue', p.revenueBudget], ['Budgeted cost', p.totalBudget], ['Budgeted margin', p.marginBudget], ['Revenue earned', p.revenue], ...COST_LINES.map((l): [string, number[]] => [l.name, p.cost[l.key]]),
      ['Total cost', p.totalCost], ['Margin', p.margin], ['Accumulated margin', p.accMargin], ['Invoiced', p.invoiced], ['Net cash', p.netCash], ['Accumulated cash', p.accCash],
    ];
    const name = `${view === 'all' ? c.id : view} P&L.csv`;
    exportCsv(name, rows.map(([line, v]) => ({ 'AED thousand': line, ...Object.fromEntries(span(n + 1, (m) => [m < n ? `${monthShort(at(m))} ${m < posted ? 'actual' : 'forecast'}` : `${monthShort(at(n))} after the end`, v[m] === undefined ? '' : round1(v[m])])) })));
    notify('Exported to Excel', name);
  };

  /** The rows of the month and full year tables */
  const rows = (line: (name: string, values: number[], budget: number[], o?: { key?: CostLineKey; cls?: string; indent?: boolean; up?: boolean }) => ReactNode) => [
    line('Revenue earned', p.revenue, p.revenueBudget, { up: true }),
    ...p.drivers.flatMap((d) => d.key === 'mp'
      ? [line('Manpower', d.values, d.budget, { cls: 'grp' }), ...d.lines.map((l) => line(COST_LINES.find((x) => x.key === l)!.name, p.cost[l], p.costBudget[l], { key: l, indent: true }))]
      : [line(d.name, d.values, d.budget, { key: d.lines[0] })]),
    line('Total cost', p.totalCost, p.totalBudget, { cls: 'tot' }),
    line('Margin', p.margin, p.marginBudget, { cls: 'tot', up: true }),
  ];

  const isActual = month < posted;
  const monthView = (
    <>
      <div className={s.strip} role="tablist" aria-label="Months">
        {span(n, (m) => {
          const g = p.margin[m] - p.marginBudget[m];
          const bad = g < -0.5;
          const kind = m < posted ? 'Actual' : 'Forecast';
          const gapText = bad ? `${formatNumber(-g)} below budget` : g > 0.5 ? `${formatNumber(g)} above budget` : 'on plan';
          return (
            <button key={m} type="button" role="tab" aria-selected={m === month} title={`${kind}: margin ${gapText}`} aria-label={`${monthShort(at(m))}, ${kind}, margin ${gapText}`} className={mergeClasses(s.chip, m < posted && s.posted, m === month && s.chipOn)} onClick={() => setMonthOpen(m)}>
              <span className={s.when}>{monthShort(at(m))}</span>
              <span className={mergeClasses(s.gap, bad && s.gapBad)}>{bad ? <><span className={s.arrow}>▼</span>{formatNumber(-g)}</> : g > 0.5 ? <><span className={s.arrow}>▲</span>{formatNumber(g)}</> : <Check size={10} strokeWidth={3} />}</span>
            </button>
          );
        })}
      </div>
      <div className={s.cols}>
        <section className={t.box} aria-label={monthLong(at(month))}>
          <div className={t.between}><span className={t.row}><h3 className={t.title}>{monthLong(at(month))}</h3><Chip tone={isActual ? 'neutral' : 'info'}>{isActual ? 'Actuals posted' : 'Forecast'}</Chip></span>{isActual ? <span className={t.muted}>Posted from D365, WMS and HCM. Read only.</span> : canEdit && <EditHint />}</div>
          <div className={t.scroll}>
            <table className={mergeClasses(t.table, s.left)}>
              <thead><tr><th>{THOUSAND}</th><th className="n">Budget</th><th className="n">{isActual ? 'Actual' : 'Forecast'}</th><th className="n">Difference</th><th className="n sep">Contract forecast</th><th className="n">Against contract budget</th></tr></thead>
              <tbody>{rows((name, v, bud, o = {}) => (
                <tr key={name} className={o.cls}>
                  <td className={cx(o.indent && 'ind')}>{name}</td><td className="n">{formatNumber(bud[month])}</td>
                  <td className="n">{o.key && canEdit && !isActual ? <NumberField value={v[month]} changed={changed(o.key, month)} label={`${name}, ${monthLong(at(month))}`} onCommit={(x) => editMonth(o.key!, month, x)} /> : formatNumber(v[month])}</td>
                  <Diff value={v[month] - bud[month]} goodWhenUp={o.up} /><td className="n sep">{formatNumber(sum(v))}</td><Diff value={sum(v) - sum(bud)} goodWhenUp={o.up} />
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className={t.between}>
            <span className={t.row}><Button icon={<ChevronLeft size={16} />} disabled={month === 0} onClick={() => setMonthOpen(month - 1)}>Previous month</Button><Button icon={<ChevronRight size={16} />} iconPosition="after" disabled={month === n - 1} onClick={() => setMonthOpen(month + 1)}>Next month</Button></span>
            <Button onClick={() => setMode('year')}>See the full year</Button>
          </div>
        </section>
        <div className={t.stack}>
          <MarginCard p={p} state={state} />
          <Calc title={`Margin up to ${monthShort(at(month))}`} rows={[['Accumulated budget', p.accMarginBudget[month]], [`Accumulated ${isActual ? 'actual' : 'actual and forecast'}`, p.accMargin[month]]]} total={['Against budget', p.accMargin[month] - p.accMarginBudget[month]]} />
          <Calc title={`Cash in ${monthShort(at(month))}`} note="Invoices go out the month after the work." rows={[['Invoiced', p.invoiced[month]], ['Cost paid', p.totalCost[month]], ['Net cash', p.netCash[month], true]]} total={['Accumulated cash', p.accCash[month]]} after={['Working capital needed', Math.max(0, -p.accCash[month])]} />
        </div>
      </div>
    </>
  );

  const left = n - posted;
  const yearView = (
    <div className={s.cols}>
      <section className={t.box} aria-label="Full contract">
        <span className={t.row}><h3 className={t.title}>Full contract</h3><Chip>{n} months · {posted} posted</Chip></span>
        <div className={t.scroll}>
          <table className={mergeClasses(t.table, s.left)}>
            <thead><tr><th>{THOUSAND}</th><th className="n">Budget</th><th className="n">Actual ({posted} {posted === 1 ? 'month' : 'months'})</th><th className="n">Forecast ({left} {left === 1 ? 'month' : 'months'} left)</th><th className="n sep">Full contract</th><th className="n">Difference</th></tr></thead>
            <tbody>{rows((name, v, bud, o = {}) => (
              <tr key={name} className={o.cls}>
                <td className={cx(o.indent && 'ind')}>{name}</td><td className="n">{formatNumber(sum(bud))}</td><td className="n">{formatNumber(sum(v.slice(0, posted)))}</td>
                <td className="n">{o.key && canEdit ? <NumberField width={104} value={sum(v.slice(posted))} label={`${name}, forecast for the months left`} onCommit={(x) => editRest(o.key!, x)} /> : formatNumber(sum(v.slice(posted)))}</td>
                <td className="n sep"><b>{formatNumber(sum(v))}</b></td><Diff value={sum(v) - sum(bud)} goodWhenUp={o.up} />
              </tr>
            ))}</tbody>
          </table>
        </div>
        <h3 className={t.title}>Margin by month <span className={t.muted}>click a month to open it</span></h3>
        <MarginByMonth p={p} months={span(n, (m) => monthShort(at(m)))} onPick={(m) => { setMonthOpen(m); setMode('month'); }} />
        <div className={t.between}><Button icon={<ChevronLeft size={16} />} onClick={() => setMode('month')}>Month view</Button><Button onClick={() => setMode('grid')}>See every month in a grid</Button></div>
      </section>
      <div className={t.stack}>
        <MarginCard p={p} state={state} />
        <Calc title="Margin over the contract" rows={[['Budgeted margin', p.accMarginBudget[n - 1]], ['Forecast margin', p.accMargin[n - 1]]]} total={['Against budget', p.gapAtEnd]} />
        <Calc title="Cash over the contract" note={`Cash margin ${formatPercent(p.cashMarginPct)} in the contract months, ${formatPercent(p.cashMarginLatePct)} with the late collection.`}
          rows={[['Invoiced, all', sum(p.invoiced)], ['Cost paid', p.sums.cost], ['Net cash at the end', p.accCash[n], true], [`Lowest cash point${need > 0.5 ? ` (${p.lowestCashAt < n ? monthShort(at(p.lowestCashAt)) : 'after the end'})` : ''}`, -need, true]]} after={['Working capital needed', need]} />
      </div>
    </div>
  );

  // The two alerts live in the key figures
  const alertOf = (kind: 'margin' | 'workingCapital') => {
    const a = alerts.find((x) => x.kind === kind);
    const margin = kind === 'margin';
    const status = a ? (margin && state === 'warn' ? `Fix applied, ${formatK(-p.gapAtEnd)} still to close` : a.title) : margin ? 'On target' : 'No extra needed';
    const text = a ? a.text : margin ? 'The forecast reaches the budgeted margin.' : need > 0.5 ? `Cash needs ${formatK(need)} at its lowest point, within the approved working capital of ${formatK(b.approvedWorkingCapital)}.` : 'Accumulated cash never goes below zero.';
    return {
      status,
      info: <><b>{status}.</b> {text}
        {a && margin && state === 'warn' && ` Your changes add ${formatK(fixed)} to the margin.`}
        {a && !margin && p.lowestCashAt < posted && ` ${monthLong(at(p.lowestCashAt))} is already posted, so changing the forecast does not lower this. It clears when more working capital is approved.`}
        {!margin && <><br /><br />This counts invoices going out the month after the work. Billing and cash uses this contract’s own days to invoice and collect, so the two differ.</>}</>,
      action: a && margin && canEdit ? <Button size="small" icon={<Lightbulb size={14} color="#D99A00" fill="#FFD84D" />} onClick={() => { setFiguresOpen(false); startFix(true); }}>{state === 'warn' ? 'Close the rest' : 'Plan a fix'}</Button>
        : a && !margin && hodHere && active ? <Button size="small" onClick={() => { setFiguresOpen(false); setAskCapital(true); }}>Request capital</Button> : undefined,
    };
  };

  // The parent contract's changes can include other HODs' sub-jobs
  const changes = isHod(role) ? data.changes.filter((z) => z.contractId === c.id && z.by === role) : data.changes.filter((z) => z.contractId === c.id);
  const latest = data.changes.findLast((z) => z.contractId === c.id);
  const requests = data.revisions.filter((x) => subJobIds(b, view).includes(x.subJobId));
  const historyCount = changes.length + (active ? requests.length : 0);
  // Over the budget and nobody has asked for a revision yet
  const toRequest = active && revisionRoute(p).over > 0.05 && !requests.some((x) => x.status === 'Pending');
  const historyName = `Forecast changes and budget revision${historyCount ? `, ${historyCount}` : ''}${toRequest ? ', revision needed' : ''}`;
  const history = (active || changes.length > 0) && (
    <span className={s.count}>
    <Popover withArrow trapFocus positioning={{ position: 'below', align: 'end', fallbackPositions: ['below'] }}>
      <PopoverTrigger disableButtonEnhancement>
        <Tooltip content={historyName} relationship="label">
          <Button icon={<ScrollText size={16} />} />
        </Tooltip>
      </PopoverTrigger>
      <PopoverSurface ref={historyRef} tabIndex={-1} className={s.pop} aria-label="Forecast changes and budget revision">
        <section className={s.popPart} aria-label="Forecast changes">
          <h3 className={t.title}>Forecast changes</h3>
          {!changes.length ? <p className={t.muted}>No changes yet.</p> : (
            <div className={t.scroll}><table className={t.table}>
              <thead><tr><th>When</th><th>Change</th><th>Months</th><th className="n">Effect on margin</th><th>How</th><th aria-label="Undo" /></tr></thead>
              <tbody>{[...changes].reverse().map((z) => (
                <tr key={z.id}><td className="soft">{formatDateTime(z.at)} · {ROLE_NAMES[z.by]}</td><td>{z.text}</td><td>{monthShort(z.from)}{z.to > z.from ? `–${monthShort(z.to)}` : ''}</td><Diff value={z.effect} goodWhenUp /><td className="soft">{z.how}</td>
                  <td>{z === latest && z.undo && <Button size="small" icon={<Undo2 size={14} />} onClick={() => { historyRef.current?.focus(); update((d) => undoAdjustment(d, c.id, role)); notify('Change undone'); }}>Undo</Button>}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
        {active && <RevisionBox contractId={c.id} p={p} canAsk={hodHere} outcome={c.commercialOutcome} />}
      </PopoverSurface>
    </Popover>
    {(historyCount > 0 || toRequest) && <CounterBadge size="small" count={historyCount} dot={!historyCount} color={toRequest ? 'danger' : 'brand'} />}
    </span>
  );

  const figures: { label: string; value: string; sub?: string; tone?: 'good' | 'warn' | 'bad'; status?: string; info?: ReactNode; action?: ReactNode }[] = [
    { label: 'Forecast margin', value: formatWholeK(p.accMargin[n - 1]), sub: formatPercent(p.forecastPct), tone: state, ...alertOf('margin') },
    { label: 'Budgeted margin', value: formatWholeK(p.accMarginBudget[n - 1]), sub: formatPercent(p.targetPct) },
    { label: 'Working capital', value: need > 0.5 ? formatWholeK(need) : 'None needed', sub: need > 0.5 ? monthShort(at(p.lowestCashAt)) : '', tone: overCapital ? 'bad' : undefined, ...alertOf('workingCapital') },
    { label: 'Cash margin', value: formatPercent(p.cashMarginPct), info: `In the contract months. With the late collection it is ${formatPercent(p.cashMarginLatePct)}.` },
  ];
  // Red for any alert still open, amber when the only one left is a margin with a fix under way
  const keyTone = overCapital ? 'bad' : state;
  const keyName = `Margins and cash: forecast margin ${formatPercent(p.forecastPct)}${alerts.length ? `, ${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'}` : ''}`;
  const keyFigures = (
    <span className={s.count}>
      <Popover withArrow trapFocus open={figuresOpen} onOpenChange={(_, d) => setFiguresOpen(d.open)} positioning={{ position: 'below', align: 'end', fallbackPositions: ['below'] }}>
        <PopoverTrigger disableButtonEnhancement>
          <Tooltip content={keyName} relationship="label">
            <Button className={mergeClasses(keyTone === 'bad' && s.keyBad, keyTone === 'warn' && s.keyWarn)} icon={<Percent size={16} />} />
          </Tooltip>
        </PopoverTrigger>
        <PopoverSurface className={s.figures} aria-label="Margins and cash">
          {figures.map((f) => (
            <div key={f.label} role="group" aria-label={f.status ? `${f.label}: ${f.status}` : f.label} className={s.figure}>
              <div className={s.figureTop}>
                {(f.tone === 'bad' || f.tone === 'warn') && <TriangleAlert size={15} className={t[f.tone]} aria-hidden />}
                <span>{f.label}</span>{f.action}<span className={s.figureValue}><b className={f.tone ? t[f.tone] : s.plain}>{f.value}</b>{f.sub}</span>
              </div>
              {f.info && <p className={t.muted}>{f.info}</p>}
            </div>
          ))}
        </PopoverSurface>
      </Popover>
      {alerts.length > 0 && <CounterBadge size="small" count={alerts.length} color="danger" />}
    </span>
  );

  return (
    <div className={t.stack}>
      <div className={t.between}>
        <span className={t.row}>
          {picker}
          <Toggle label="View" value={mode === 'grid' ? 'year' : mode} onChange={setMode} options={[{ key: 'month' as Mode, label: 'Month' }, { key: 'year' as Mode, label: 'Full year' }]} />
        </span>
        <span className={t.row}>
          {history}
          {keyFigures}
          <Tooltip content="Reset to run rate" relationship="label"><Button icon={<RotateCcw size={16} />} disabledFocusable={!canEdit} onClick={() => { update((d) => resetToRunRate(d, c.id, view, role)); notify('Forecast back to the run rate', 'For the coming months.'); }} /></Tooltip>
          <Tooltip content="Open in Excel" relationship="label"><Button icon={<FileSpreadsheet size={16} color={tokens.colorStatusSuccessForeground1} />} onClick={exportSheet} /></Tooltip>
          {canEdit && <Button appearance="primary" icon={<SlidersHorizontal size={16} />} onClick={() => startFix(behind)}>Adjust forecast</Button>}
        </span>
      </div>
      {mode === 'month' ? monthView : mode === 'year' ? yearView : <MonthsGrid contract={c} p={p} canEdit={canEdit} changed={changed} onEdit={editMonth} onBack={() => setMode('year')} />}
      {adjust && <AdjustPanel contract={c} view={view} start={adjust} onClose={() => setAdjust(null)} />}
      {askCapital && <WorkingCapitalDialog contract={c} subJobId={view} onClose={() => setAskCapital(false)} />}
    </div>
  );
}

function Calc({ title, rows, total, after, note }: { title: string; rows: [string, number, signed?: boolean][]; total?: [string, number]; after?: [string, number]; note?: string }) {
  const t = useParts();
  return (
    <section className={t.box} aria-label={title}>
      <h3 className={t.title}>{title}</h3>
      <table className={t.table}><tbody>
        {rows.map(([name, v, signed]) => <tr key={name}><td>{name}</td><td className={cx('n', signed && v < -0.05 && 'bad')}>{formatNumber(v)}</td></tr>)}
        {total && <tr className="tot"><td>{total[0]}</td><td className={cx('n', total[1] < -0.5 ? 'bad' : 'good')}>{formatNumber(total[1])}</td></tr>}
        {after && <tr className={cx(!total && 'tot')}><td>{after[0]}</td><td className="n">{formatNumber(after[1])}</td></tr>}
      </tbody></table>
      {note && <p className={t.muted}>{note}</p>}
    </section>
  );
}

function EditHint() {
  const s = useStyles();
  return (
    <span className={s.hint}>
      <span><span className={s.demo} aria-hidden>50<span className={s.caret} /></span>Click to type</span>
      <span><span className={s.demo} aria-hidden>−<MoveHorizontal size={14} className={s.slide} />+</span>Drag to change</span>
    </span>
  );
}

const STATE_FILL = { good: 'var(--chart-good)', warn: tokens.colorStatusWarningForeground1, bad: 'var(--chart-bad)' };
function MarginCard({ p, state }: { p: Pnl; state: 'good' | 'warn' | 'bad' }) {
  const s = useStyles();
  const t = useParts();
  const all = [p.forecastPct, p.targetPct, p.toDatePct ?? p.targetPct];
  const lo = Math.min(...all) - 4;
  const hi = Math.max(...all) + 4;
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100))}%`;
  return (
    <section className={t.box} aria-label="Margin against target">
      <h3 className={t.title}>Margin against target</h3>
      <div className={s.track} aria-hidden>
        <div className={s.fill} style={{ width: pos(p.forecastPct), backgroundColor: STATE_FILL[state] }} />
        <span className={s.mark} style={{ left: pos(p.targetPct) }}><span className={s.markText}>Target {formatPercent(p.targetPct)}</span></span>
        {p.toDatePct !== null && <span className={mergeClasses(s.mark, s.markDate)} style={{ left: pos(p.toDatePct) }} />}
      </div>
      <div className={s.figs}>
        <span><span className={t.muted}>Forecast at completion</span><br /><span className={mergeClasses(s.big, t[state])}>{formatPercent(p.forecastPct)}</span></span>
        <span><span className={t.muted}>Margin to date</span><br /><span className={s.big} style={{ color: 'var(--chart-1)' }}>{p.toDatePct === null ? '–' : formatPercent(p.toDatePct)}</span></span>
      </div>
      <p className={mergeClasses(t.text, t[state])}>{state !== 'good' ? `The forecast is ${formatK(-p.gapAtEnd)} short of the target.` : 'The forecast meets the target margin.'}</p>
    </section>
  );
}

function RevisionBox({ contractId, p, canAsk, outcome }: { contractId: string; p: Pnl; canAsk: boolean; outcome?: string }) {
  const s = useStyles();
  const t = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const { over, limit, aboveLimit, approvers } = revisionRoute(p);
  const ids = p.view === 'all' ? data.subJobs.filter((j) => j.contractId === contractId).map((j) => j.id) : [p.view];
  const all = data.revisions.filter((r) => ids.includes(r.subJobId));
  const open = all.find((r) => r.status === 'Pending');
  const log = (v: string) => { update((d) => setOutcome(d, contractId, v, role)); notify('Outcome logged'); };
  return (
    <section className={s.popPart} aria-label="Budget revision">
      <span className={t.row}><h3 className={t.title}>Budget revision</h3><span className={t.muted}>Limits are sample values until the DOA is confirmed</span></span>
      {over <= 0.05 ? <p className={t.text}>The forecast is within the approved budget. No revision is needed.</p> : (
        <>
          <Notice tone={aboveLimit ? 'bad' : 'info'}><span><b>Forecast exceeds the budget by {formatK(over)}.</b> {aboveLimit ? 'Above' : 'Within'} the Commercial limit of {formatK(limit)}{aboveLimit ? ', so the Head of Finance approves too' : ''}.</span></Notice>
          {open ? <p className={t.text}>Request for {formatK(open.amount)} is waiting for {ROLE_NAMES[open.steps.find((x) => x.status === 'Pending')!.role]}.</p> : (
            <div className={t.row}>
              <Route stops={[{ name: 'HOD' }, ...approvers.map((r) => ({ name: ROLE_NAMES[r] }))]} />
              {canAsk ? <Button appearance="primary" onClick={() => { update((d) => requestRevision(d, contractId, p.view, role)); notify('Revision request sent', 'To the commercial team.'); }}>Request revision in D365</Button> : <span className={t.muted}>The HOD of the sub-job requests the revision.</span>}
            </div>
          )}
        </>
      )}
      {all.length > 0 && <RequestTable kind="revisions" subJobIds={ids} />}
      {over > 0.05 && (
        <div className={t.row}>
          <b>If the revision is not enough</b><span className={t.muted}>Commercial team, with the client</span>
          {outcome ? <Chip tone="warn">{outcome}</Chip> : role === 'commercial' ? <><Button onClick={() => log('Renegotiating rates with the client')}>Renegotiate rates</Button><Button onClick={() => log('Exit of the job under review')}>Exit the job</Button></> : <span className={t.muted}>The commercial team logs the outcome.</span>}
        </div>
      )}
    </section>
  );
}
