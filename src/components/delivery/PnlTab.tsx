import { Button, CounterBadge, Popover, PopoverSurface, PopoverTrigger, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { ChevronLeft, ChevronRight, FileSpreadsheet, Lightbulb, MoveHorizontal, Percent, RotateCcw, ScrollText, SlidersHorizontal, Undo2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { exportCsv } from '../../lib/csv';
import { formatDateTime } from '../../lib/format';
import { isHod } from '../../lib/pnl/access';
import { editForecast, requestRevision, resetToRunRate, setOutcome, undoAdjustment } from '../../lib/pnl/actions';
import { computeAlerts, computePnl, openBook, revisionRoute, subJobIds, type Pnl } from '../../lib/pnl/calc';
import { cutToTarget, marginState, setMonth, setMonthsLeft, type Adjustment } from '../../lib/pnl/forecast';
import { formatK, formatNumber, formatPercent, formatWholeK, monthAt, monthLong, monthShort, round1, sum, THOUSAND } from '../../lib/pnl/format';
import { COST_LINES, ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { CostLineKey, LineKey } from '../../types/pnl';
import { KeyFigures } from '../pnl/KeyFigures';
import { NumberField } from '../pnl/NumberField';
import { RequestTable } from '../pnl/RequestTable';
import { Diff, Route, cx, signedK, useParts } from '../pnl/parts';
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
    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '46px', padding: '2px 10px 0', borderRadius: '10px', border: `1px dashed ${tokens.colorNeutralStroke1}`, backgroundColor: tokens.colorNeutralBackground1, color: 'inherit', font: 'inherit', fontSize: '13px', cursor: 'pointer',
    transitionProperty: 'box-shadow, background-color', transitionDuration: '150ms',
    ':hover': { boxShadow: tokens.shadow4 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  posted: { borderTopStyle: 'solid', borderRightStyle: 'solid', borderBottomStyle: 'solid', borderLeftStyle: 'solid', backgroundColor: tokens.colorNeutralBackground3 },
  chipOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2, ':hover': { backgroundColor: tokens.colorBrandBackground2 } },
  // The month and what its figures are: budget, forecast or actual. Its margin is in a badge that cuts into the top right corner, green or red against the budget. Posted months are grey with a solid border.
  kind: { fontSize: '10px', lineHeight: '13px', color: tokens.colorNeutralForeground3, whiteSpace: 'nowrap' },
  when: { fontSize: '12px', lineHeight: '16px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap' },
  gap: { position: 'absolute', right: '-9px', top: '-9px', display: 'inline-flex', alignItems: 'center', gap: '3px', height: '17px', padding: '0 6px', boxSizing: 'border-box', borderRadius: '999px', backgroundColor: 'var(--delta-up)', fontSize: '10px', lineHeight: '17px', fontWeight: tokens.fontWeightSemibold, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: tokens.colorStatusSuccessForeground1 },
  arrow: { fontSize: '7px' },
  gapBad: { backgroundColor: 'var(--delta-down)', color: tokens.colorStatusDangerForeground1 },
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
  pop: { width: 'min(460px, calc(100vw - 48px))', maxHeight: 'min(70vh, 640px)', boxSizing: 'border-box', overflowY: 'auto', padding: '4px 20px', outlineStyle: 'none' },
  hidden: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' },
  popTitle: { fontSize: '13px', lineHeight: '20px', fontWeight: tokens.fontWeightBold, margin: 0 },
  popItem: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: '2px 12px', fontSize: '13px', lineHeight: '20px', '& > :nth-child(even)': { justifySelf: 'end', whiteSpace: 'nowrap' } },
  popPart: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px 0', '& + section': { borderTop: `1px solid ${tokens.colorNeutralStroke2}` } },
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

  const active = c.status === 'Active';
  const canEdit = active && posted < n;
  const at = (m: number) => monthAt(c, m);
  const alerts = computeAlerts(b, p);
  const behind = p.gapAtEnd < -0.5;
  const need = p.workingCapitalNeeded;
  const state = marginState(data, c.id, view);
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
  const changed = (line: LineKey, m: number) => subJobIds(b, view).some((id) => b.manual(id, line, m) !== undefined);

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
  /** A month card shows the budget until someone changes the forecast of that month, and the actuals once they are posted */
  const kindOf = (m: number) => (m < posted ? 'Actual' : changed('rev', m) || COST_LINES.some((l) => changed(l.key, m)) ? 'Forecast' : 'Budget');
  const pctOf = (margin: number, revenue: number) => (revenue ? formatPercent((margin / revenue) * 100) : '–');
  const monthView = (
    <>
      <div className={s.strip} role="tablist" aria-label="Months">
        {span(n, (m) => {
          const kind = kindOf(m);
          const forecast = pctOf(p.margin[m], p.revenue[m]);
          const budget = pctOf(p.marginBudget[m], p.revenueBudget[m]);
          const g = kind === 'Budget' ? 0 : p.margin[m] - p.marginBudget[m];
          const bad = g < -0.5;
          const pct = kind === 'Budget' ? budget : forecast;
          // The run rate can already differ from the budget: the card says so when you point at it
          const about = kind !== 'Budget' ? `margin ${pct}, ${bad ? `${formatNumber(-g)} below budget` : g > 0.5 ? `${formatNumber(g)} above budget` : 'same as the budget'}`
            : `margin ${pct}${forecast === budget ? '' : `, forecast now ${forecast}`}`;
          return (
            <button key={m} type="button" role="tab" aria-selected={m === month} title={`${kind}: ${about}`} aria-label={`${monthShort(at(m))}, ${kind}, ${about}`} className={mergeClasses(s.chip, m < posted && s.posted, m === month && s.chipOn)} onClick={() => setMonthOpen(m)}>
              <span className={s.when}>{monthShort(at(m))}</span>
              <span className={s.kind}>{kind}</span>
              <span className={mergeClasses(s.gap, bad && s.gapBad)}>{Math.abs(g) > 0.5 && <span className={s.arrow}>{bad ? '▼' : '▲'}</span>}{pct}</span>
            </button>
          );
        })}
      </div>
      <div className={s.cols}>
        <section className={t.box} aria-label={monthLong(at(month))}>
          <div className={t.between}><span className={t.row}><h3 className={t.title}>{monthLong(at(month))}</h3><Chip tone={isActual ? 'neutral' : 'info'}>{isActual ? 'Actuals posted' : 'Not posted yet'}</Chip></span>{isActual ? <span className={t.muted}>Posted from D365, WMS and HCM. Read only.</span> : canEdit && <EditHint />}</div>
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
    const up = p.drivers.filter((d) => d.over > 0.5).sort((x, y) => y.over - x.over).slice(0, 3);
    const approved = formatWholeK(b.approvedWorkingCapital);
    // One short line each. The full text is on the Overrun alerts page.
    const status = margin
      ? !a ? 'On target' : state === 'warn' ? `Fix applied, ${formatWholeK(-p.gapAtEnd)} still to close` : `${formatWholeK(-p.gapAtEnd)} below target`
      : a ? `${formatWholeK(need - b.approvedWorkingCapital)} above the approved ${approved}` : need > 0.5 ? `Within the approved ${approved}` : 'Cash never goes below zero';
    const more = !a ? '' : margin
      ? up.map((d) => `${d.name} +${formatWholeK(d.over)}`).join(' · ') || 'Revenue is below plan'
      // A posted month cannot change, so a better forecast does not help
      : p.lowestCashAt < posted ? 'Needs more capital approved' : 'Cut cost or invoice faster';
    return {
      status,
      info: <>{status}{more && <><br />{more}</>}</>,
      action: a && margin && canEdit ? (close: () => void) => <Button size="small" icon={<Lightbulb size={14} color="#D99A00" fill="#FFD84D" />} onClick={() => { close(); startFix(true); }}>{state === 'warn' ? 'Close the rest' : 'Plan a fix'}</Button>
        : a && !margin && hodHere && active ? (close: () => void) => <Button size="small" onClick={() => { close(); setAskCapital(true); }}>Request capital</Button> : undefined,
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
          <h3 className={s.popTitle}>Forecast changes</h3>
          {!changes.length ? <p className={t.muted}>No changes yet</p> : [...changes].reverse().map((z) => (
            <div key={z.id} className={s.popItem}>
              <span>{z.text}</span><b className={z.effect < -0.05 ? t.bad : z.effect > 0.05 ? t.good : undefined} title="Effect on margin">{signedK(z.effect)}<span className={s.hidden}> effect on margin</span></b>
              <span className={t.muted}>{monthShort(z.from)}{z.to > z.from ? ` to ${monthShort(z.to)}` : ''} · {ROLE_NAMES[z.by]}, {formatDateTime(z.at)}{z.how && ` · ${z.how}`}</span>
              <span>{z === latest && z.undo && <Button size="small" icon={<Undo2 size={14} />} onClick={() => { historyRef.current?.focus(); update((d) => undoAdjustment(d, c.id, role)); notify('Change undone'); }}>Undo</Button>}</span>
            </div>
          ))}
        </section>
        {active && <RevisionBox contractId={c.id} p={p} canAsk={hodHere} outcome={c.commercialOutcome} />}
      </PopoverSurface>
    </Popover>
    {(historyCount > 0 || toRequest) && <CounterBadge size="small" count={historyCount} dot={!historyCount} color={toRequest ? 'danger' : 'brand'} />}
    </span>
  );

  const keyFigures = (
    <KeyFigures title="Margins and cash" icon={<Percent size={16} />} summary={`forecast margin ${formatPercent(p.forecastPct)}`} flagged={['alert', 'alerts']} items={[
    { label: 'Forecast margin', value: formatWholeK(p.accMargin[n - 1]), sub: formatPercent(p.forecastPct), tone: state, ...alertOf('margin') },
    { label: 'Budgeted margin', value: formatWholeK(p.accMarginBudget[n - 1]), sub: formatPercent(p.targetPct) },
    { label: 'Working capital', value: need > 0.5 ? formatWholeK(need) : 'None needed', sub: need > 0.5 ? monthShort(at(p.lowestCashAt)) : '', tone: overCapital ? 'bad' : undefined, ...alertOf('workingCapital') },
    { label: 'Cash margin', value: formatPercent(p.cashMarginPct), info: `${formatPercent(p.cashMarginLatePct)} with late collection` },
  ]} />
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

const STATE_FILL = { good: 'var(--chart-good)', warn: 'var(--chart-warn)', bad: 'var(--chart-bad)' };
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
        <span><span className={t.muted}>Margin to date</span><br /><span className={s.big} style={{ color: tokens.colorBrandForeground1 }}>{p.toDatePct === null ? '–' : formatPercent(p.toDatePct)}</span></span>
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
      <div className={t.between}><h3 className={s.popTitle}>Budget revision</h3>{over > 0.05 && <b className={mergeClasses(s.popTitle, t.bad)}>{formatWholeK(over)} over budget</b>}</div>
      {/* The limit is a sample value until the DOA is confirmed */}
      <p className={t.muted}>{over <= 0.05 ? 'Within budget. No revision needed.' : `${aboveLimit ? 'Above' : 'Within'} the Commercial limit of ${formatWholeK(limit)} (sample limit)`}</p>
      {over > 0.05 && !open && (
        <>
          <Route stops={[{ name: 'HOD' }, ...approvers.map((r) => ({ name: ROLE_NAMES[r] }))]} />
          {canAsk ? <span><Button appearance="primary" size="small" onClick={() => { update((d) => requestRevision(d, contractId, p.view, role)); notify('Revision request sent', 'To the commercial team.'); }}>Request revision in D365</Button></span> : <p className={t.muted}>The HOD of the sub-job requests it.</p>}
        </>
      )}
      {all.length > 0 && <RequestTable kind="revisions" subJobIds={ids} compact />}
      {over > 0.05 && (outcome || role === 'commercial') && (
        <div className={t.row}>
          <b className={s.popTitle}>Not enough?</b>
          {outcome ? <Chip tone="warn">{outcome}</Chip> : <><Button size="small" onClick={() => log('Renegotiating rates with the client')}>Renegotiate rates</Button><Button size="small" onClick={() => log('Exit of the job under review')}>Exit the job</Button></>}
        </div>
      )}
    </section>
  );
}
