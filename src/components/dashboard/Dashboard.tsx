import { Dropdown, Link, Option, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, ToolbarButton, ToolbarDivider, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { BellRing, ChartColumn, ChevronDown, ChevronRight, CircleCheck, ClipboardCheck, HardHat, Plus, ReceiptText, TrendingDown, Wallet } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { isHod, openAlerts, viewName, visibleContracts, isActive, waitingFor, type WaitingItem } from '../../lib/pnl/access';
import { METRICS, dashboardTiles, marginByContract, trend, type Metric } from '../../lib/pnl/dashboard';
import { formatK, formatPercent, monthShort, THOUSAND } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { usePnl } from '../../state/pnlStore';
import { CommandBar } from '../CommandBar';
import { EmptyState } from '../EmptyState';
import { InfoTip } from '../pnl/InfoTip';
import { LineChart } from '../pnl/charts';
import { ViewToggle } from '../pnl/ViewToggle';
import { Chip, PageHeader, useListTableStyles } from '../ui';
import type { DeliveryTab, OpenContract } from '../contracts/ContractForm';
import { Overview } from './Overview';

const useStyles = makeStyles({
  page: { display: 'flex', flexDirection: 'column', gap: '20px' },
  // Grey panels with white cards inside, as on the work order dashboard
  panel: { backgroundColor: 'var(--panel-bg)', borderRadius: '16px', padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 },
  head: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minHeight: '32px' },
  title: { fontSize: '13px', lineHeight: '18px', fontWeight: tokens.fontWeightBold, letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 },
  sub: { fontSize: '13px', color: tokens.colorNeutralForeground3 },
  end: { marginLeft: 'auto' },
  kpis: { display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '10px', '@media (max-width: 1200px)': { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } },
  kpi: { position: 'relative', height: '136px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: '4px', padding: '12px 8px', borderRadius: '12px', backgroundColor: tokens.colorNeutralBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke2}`, minWidth: 0 },
  kpiBad: { backgroundColor: tokens.colorStatusDangerBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorStatusDangerBorder1}` },
  kpiLabel: { fontSize: '12px', lineHeight: '16px', color: tokens.colorNeutralForeground3 },
  kpiValue: { fontSize: '18px', lineHeight: '24px', fontWeight: tokens.fontWeightBold, fontVariantNumeric: 'tabular-nums' },
  kpiSub: { fontSize: '12px', lineHeight: '16px', color: tokens.colorNeutralForeground2 },
  bad: { color: tokens.colorStatusDangerForeground1 },
  good: { color: tokens.colorStatusSuccessForeground1 },
  warn: { color: tokens.colorStatusWarningForeground1 },
  pair: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '16px', alignItems: 'stretch', '@media (max-width: 1000px)': { gridTemplateColumns: 'minmax(0, 1fr)' } },
  task: {
    display: 'grid', gridTemplateColumns: '40px minmax(0, 1fr) auto 16px', gap: '12px', alignItems: 'center', padding: '10px 12px', width: '100%', textAlign: 'left',
    borderRadius: '12px', border: 'none', backgroundColor: tokens.colorNeutralBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke2}`, font: 'inherit', color: 'inherit', cursor: 'pointer',
    ':hover': { boxShadow: `0 0 0 1px ${tokens.colorNeutralStroke1}, ${tokens.shadow4}` },
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '2px' },
  },
  taskIcon: { width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2 },
  taskIconBad: { backgroundColor: tokens.colorStatusDangerBackground1, color: tokens.colorStatusDangerForeground1 },
  taskText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  taskTitle: { fontWeight: tokens.fontWeightSemibold, fontSize: '14px' },
  drop: { minWidth: '160px', width: '180px' },
  card: { backgroundColor: tokens.colorNeutralBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke2}`, borderRadius: '12px', padding: '14px 16px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '10px' },
  cardHead: { display: 'flex', alignItems: 'baseline', gap: '8px', justifyContent: 'space-between', flexWrap: 'wrap' },
  cardTitle: { fontSize: '14px', lineHeight: '20px', fontWeight: tokens.fontWeightSemibold, margin: 0 },
  note: { fontSize: '12px', color: tokens.colorNeutralForeground3 },
  bars: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px 28px' },
  barTop: { display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '13px' },
  track: { position: 'relative', height: '10px', borderRadius: '5px', backgroundColor: 'var(--chart-track)', margin: '8px 0 6px' },
  fill: { height: '100%', borderRadius: '5px', animationName: { from: { transform: 'scaleX(0)' } }, animationDuration: '900ms', animationTimingFunction: 'cubic-bezier(.2,.7,.2,1)', transformOrigin: 'left', transitionProperty: 'width', transitionDuration: '400ms', '@media (prefers-reduced-motion: reduce)': { animationName: 'none', transitionDuration: '0ms' } },
  mark: { position: 'absolute', top: '-3px', bottom: '-3px', width: '2px', backgroundColor: tokens.colorNeutralForeground1 },
});

const SOURCES: [string, string][] = [
  ['Budget and contract', 'D365: won bid costing sheet, contract and job codes'],
  ['Actual cost by category', 'D365 general ledger, by job code'],
  ['Deployed headcount', 'WMS'],
  ['Cost to company (CTC)', 'HCM payroll'],
  ['Invoices and collections', 'D365 accounts receivable'],
  ['Forecast for coming months', 'Entered by the HOD in this tool'],
];

const WAIT_ICON: Record<WaitingItem['kind'], ReactElement> = { budget: <ClipboardCheck />, revision: <ClipboardCheck />, workingCapital: <Wallet />, staff: <HardHat />, gap: <ReceiptText /> };
const WAIT_TAB: Partial<Record<WaitingItem['kind'], DeliveryTab>> = { revision: 'pnl', workingCapital: 'billing', staff: 'manpower', gap: 'billing' };

export function Dashboard({ onOpen, onNew }: { onOpen: OpenContract; onNew: () => void }) {
  const s = useStyles();
  const t = useListTableStyles();
  const { data, role } = usePnl();
  const [metric, setMetric] = useState<Metric>('margin');
  const [asTable, setAsTable] = useState(false);

  const tiles = useMemo(() => dashboardTiles(data, role), [data, role]);
  const waits = useMemo(() => waitingFor(data, role), [data, role]);
  const alerts = useMemo(() => openAlerts(data, role), [data, role]);
  const line = useMemo(() => trend(data, role, metric), [data, role, metric]);
  const margins = useMemo(() => marginByContract(data, role), [data, role]);

  const inWork = visibleContracts(data, role).some(isActive);
  const below = (pct: number, goal: number) => pct < goal - 0.05;
  const barMax = Math.max(20, ...margins.flatMap((m) => [m.forecastPct, m.targetPct])) * 1.1;

  return (
    <>
      <CommandBar shareLabel="Dashboard">
        <ToolbarButton icon={<Plus />} disabled={role !== 'commercial'} title={role === 'commercial' ? undefined : 'Only the commercial team creates contracts'} onClick={onNew}>New contract</ToolbarButton>
        <ToolbarDivider />
      </CommandBar>
      <PageHeader title="Dashboard" count={`${isHod(role) ? `Your contracts as ${ROLE_NAMES[role]}` : 'All contracts'} · ${THOUSAND}`} />
      <div className={s.page}>
        <section className={s.panel} aria-label="Key figures">
          <div className={s.kpis}>
            {([
              { label: 'Contract value', value: formatK(tiles.value), sub: `${tiles.contracts} contract${tiles.contracts === 1 ? '' : 's'} in delivery`, info: isHod(role) ? 'Your share of the value of contracts in delivery.' : 'Value of every contract in delivery.' },
              { label: 'Actual cost to date', value: formatK(tiles.actualCost), sub: 'Posted from D365 and payroll', info: 'Cost of the months with actuals posted.' },
              { label: 'Invoiced to date', value: formatK(tiles.invoiced), sub: `Collected ${formatK(tiles.collected)}`, info: 'Invoices sent, from each contract’s days to invoice.' },
              { label: 'Working capital needed', value: formatK(tiles.workingCapital), sub: 'Lowest cash point, all contracts', tone: tiles.workingCapital > 0.5 ? s.bad : undefined, info: 'The lowest cash point of each contract, added up. Invoices go out the month after the work.' },
              { label: 'Margin to date', value: formatPercent(tiles.toDatePct), sub: `Target ${formatPercent(tiles.targetPct)}`, tone: below(tiles.toDatePct, tiles.targetPct) ? s.bad : s.good, info: 'Margin of the posted months, as a share of the revenue earned.' },
              { label: 'Forecast margin', value: formatPercent(tiles.forecastPct), sub: 'At completion', tone: below(tiles.forecastPct, tiles.targetPct) ? s.bad : s.good, info: 'Actuals plus forecast, over the whole contract.' },
            ] as { label: string; value: string; sub: string; info: string; tone?: string }[]).map((k) => (
              <div key={k.label} className={mergeClasses(s.kpi, k.tone === s.bad && s.kpiBad)}>
                <InfoTip label={k.label}>{k.info}</InfoTip>
                <span className={s.kpiLabel}>{k.label}</span>
                <span className={mergeClasses(s.kpiValue, k.tone)}>{k.value}</span>
                <span className={s.kpiSub}>{k.sub}</span>
              </div>
            ))}
          </div>
        </section>

        {!inWork ? (
          <EmptyState card icon={ChartColumn} title="No contract is in delivery yet">Charts appear once a contract is active.</EmptyState>
        ) : (
          <>
            <Overview />

            {line && (
              <section className={s.panel} aria-label="Trend">
                <div className={s.head}>
                  <h2 className={s.title}>Trend</h2><InfoTip inline label="Trend">{METRICS.find((m) => m.key === metric)!.about} The shaded months are actuals, the months after them are forecast.{line.budget && ' Dashed line: budget.'}</InfoTip><span className={s.sub}>· All contracts in delivery</span>
                  <Dropdown className={mergeClasses(s.drop, s.end)} style={{ width: 230 }} aria-label="Metric" expandIcon={<ChevronDown size={16} />} appearance="filled-darker" value={METRICS.find((m) => m.key === metric)!.label} selectedOptions={[metric]} onOptionSelect={(_, d) => d.optionValue && setMetric(d.optionValue as Metric)}>
                    {METRICS.map((m) => <Option key={m.key} value={m.key}>{m.label}</Option>)}
                  </Dropdown>
                  <ViewToggle chart="Trend" asTable={asTable} onChange={setAsTable} />
                </div>
                <div className={s.card}>
                  <LineChart label={METRICS.find((m) => m.key === metric)!.label} months={line.months.map(monthShort)} posted={line.posted} values={line.values} budget={line.budget} unit={line.unit} asTable={asTable} />
                </div>
              </section>
            )}

            <section className={s.panel} aria-label="Forecast margin by contract">
              <div className={s.head}><h2 className={s.title}>Forecast margin by contract</h2><InfoTip inline label="Forecast margin by contract">The margin each contract is expected to end with, as a share of its revenue: actuals so far plus the forecast. The thin upright mark is the target from the budget. Green meets the target, amber has a fix applied but is not there yet, red is below. Click a name to open it.</InfoTip></div>
              <div className={mergeClasses(s.card, s.bars)} style={{ display: 'grid' }}>
                {margins.map((m) => {
                  return (
                    <div key={`${m.contract.id}${m.view}`}>
                      <div className={s.barTop}><Link onClick={() => onOpen(m.contract.id, { view: m.view })}>{viewName(data, m.contract, m.view)}</Link><b className={s[m.state]}>{formatPercent(m.forecastPct)}</b></div>
                      <div className={s.track} aria-hidden>
                        <div className={s.fill} style={{ width: `${(Math.max(0, m.forecastPct) / barMax) * 100}%`, backgroundColor: `var(--chart-${m.state})` }} />
                        <span className={s.mark} style={{ left: `${(Math.max(0, m.targetPct) / barMax) * 100}%` }} />
                      </div>
                      <span className={s.note}>Target {formatPercent(m.targetPct)}{m.state === 'warn' && ' · fix applied, not there yet'}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <div className={s.pair}>
          <section className={s.panel} aria-label="Waiting for you">
            <div className={s.head}><h2 className={s.title}>Waiting for you</h2><span className={s.sub}>· {waits.length}</span></div>
            {waits.length === 0 && <EmptyState card fill tone="good" icon={CircleCheck} title="Nothing waiting for you">Requests that need your approval appear here.</EmptyState>}
            {waits.map((w) => (
              <button key={w.key} type="button" className={s.task} onClick={() => onOpen(w.contract.id, WAIT_TAB[w.kind] && { tab: WAIT_TAB[w.kind] })}>
                <span className={s.taskIcon} aria-hidden>{WAIT_ICON[w.kind]}</span>
                <span className={s.taskText}><span className={s.taskTitle}>{w.text}</span><span className={s.note}>{w.contract.name}</span></span>
                <Chip tone="warn" dot>Waiting</Chip>
                <ChevronRight size={16} aria-hidden />
              </button>
            ))}
          </section>
          <section className={s.panel} aria-label="Open overrun alerts">
            <div className={s.head}><h2 className={s.title}>Open overrun alerts</h2><span className={s.sub}>· {alerts.length}</span></div>
            {alerts.length === 0 && <EmptyState card fill tone="good" icon={BellRing} title="No open alerts">Margin and working capital are on plan.</EmptyState>}
            {alerts.map((a) => (
              <button key={a.key} type="button" className={s.task} onClick={() => onOpen(a.contract.id, { tab: a.kind === 'margin' ? 'pnl' : 'billing', view: a.view })} title={a.text}>
                <span className={mergeClasses(s.taskIcon, s.taskIconBad)} aria-hidden>{a.kind === 'margin' ? <TrendingDown /> : <Wallet />}</span>
                <span className={s.taskText}><span className={s.taskTitle}>{a.title}</span><span className={s.note}>{viewName(data, a.contract, a.view)}</span></span>
                <Chip tone="bad">{formatK(a.amount)}</Chip>
                <ChevronRight size={16} aria-hidden />
              </button>
            ))}
          </section>
        </div>

        <section className={s.panel} aria-label="Where the data comes from">
          <div className={s.head}><h2 className={s.title}>Where the data comes from</h2></div>
          <div className={t.wrap}>
            <Table size="small" aria-label="Where the data comes from">
              <TableHeader><TableRow><TableHeaderCell className={t.th}>Information</TableHeaderCell><TableHeaderCell className={t.th}>Comes from</TableHeaderCell></TableRow></TableHeader>
              <TableBody>{SOURCES.map(([what, where]) => <TableRow key={what}><TableCell>{what}</TableCell><TableCell>{where}</TableCell></TableRow>)}</TableBody>
            </Table>
          </div>
        </section>
      </div>
    </>
  );
}
