import { Button, Dropdown, Option, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { ChartColumn, ChevronDown, Table2 } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { SERIES } from '../../design/chart';
import { inDelivery, isActive, isHod, visibleSubJobs } from '../../lib/pnl/access';
import { COMPARE, NO_SLICERS, overviewRows, weighted, type Compare, type OverviewRow, type Slicers } from '../../lib/pnl/dashboard';
import { formatPercent, sum } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { usePnl } from '../../state/pnlStore';
import type { HodKey } from '../../types/pnl';
import { EmptyState } from '../EmptyState';
import { BarChart, Legend } from '../pnl/charts';
import { Pills } from '../ui';

const useStyles = makeStyles({
  panel: { backgroundColor: tokens.colorNeutralBackground3, borderRadius: '16px', padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 },
  head: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minHeight: '32px' },
  title: { fontFamily: 'inherit', fontSize: '13px', lineHeight: '18px', fontWeight: tokens.fontWeightBold, letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 },
  end: { marginLeft: 'auto' },
  filters: { display: 'flex', alignItems: 'center', gap: '10px 14px', flexWrap: 'wrap' },
  drop: { minWidth: '160px', width: '180px' },
  charts: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px', '@media (max-width: 1200px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' } },
  // Many services need wider charts for their names
  wide: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  card: { backgroundColor: tokens.colorNeutralBackground1, borderRadius: '12px', padding: '14px 16px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '10px' },
  cardHead: { display: 'flex', alignItems: 'baseline', gap: '8px', justifyContent: 'space-between', flexWrap: 'wrap' },
  cardTitle: { fontFamily: 'inherit', fontSize: '14px', lineHeight: '20px', fontWeight: tokens.fontWeightSemibold, margin: 0 },
  note: { fontSize: '12px', color: tokens.colorNeutralForeground3 },
});

const shortService = (v: string) => v.replace(/ (services|maintenance|control|management)| \(.*\)/g, '').replace('Landscaping', 'Landscape');
const OTHER = 'Other services';

function Slicer<T extends string>({ label, all, options, value, onChange }: { label: string; all: string; options: { key: T; label: string }[]; value: T[]; onChange: (v: T[]) => void }) {
  const s = useStyles();
  const text = value.length === 0 ? all : value.length === 1 ? options.find((o) => o.key === value[0])?.label : `${value.length} selected`;
  return (
    <Dropdown className={s.drop} multiselect aria-label={label} expandIcon={<ChevronDown size={16} />} appearance="filled-darker" value={text ?? all} selectedOptions={value} onOptionSelect={(_, d) => onChange(d.selectedOptions as T[])}>
      {options.map((o) => <Option key={o.key} value={o.key}>{o.label}</Option>)}
    </Dropdown>
  );
}

/** The six charts with Compare and filters: every contract in delivery, or just one. */
export function Overview({ contractId, asTable, onAsTable }: { contractId?: string; asTable: boolean; onAsTable: (v: boolean) => void }) {
  const s = useStyles();
  const { data, role } = usePnl();
  const [compare, setCompare] = useState<Compare>('forecast');
  const [pick, setPick] = useState<Slicers>(NO_SLICERS);

  const jobs = useMemo(() => {
    const active = new Set(data.contracts.filter(contractId ? inDelivery : isActive).map((c) => c.id));
    return visibleSubJobs(data, role).filter((j) => active.has(j.contractId) && (!contractId || j.contractId === contractId));
  }, [data, role, contractId]);
  // Each service keeps its place and colour whatever the filters show
  const services = [...new Set(data.subJobs.filter((j) => (!contractId || j.contractId === contractId) && data.contracts.some((c) => c.id === j.contractId && (contractId ? inDelivery : isActive)(c))).map((j) => shortService(j.service)))];
  // There are four colours. The four largest services get one, the others share one grey group.
  const size = (service: string) => sum(data.subJobs.filter((j) => shortService(j.service) === service).map((j) => { const c = data.contracts.find((x) => x.id === j.contractId); return c && (contractId ? c.id === contractId : isActive(c)) ? (c.value / c.months) * j.revenueShare : 0; }));
  const largest = [...services].sort((a, b) => size(b) - size(a)).slice(0, SERIES.length);
  const groups = services.length > SERIES.length ? [...services.filter((v) => largest.includes(v)), OTHER] : services;
  const groupOf = (service: string) => (groups.includes(shortService(service)) ? shortService(service) : OTHER);
  const colorOf = (group: string) => (group === OTHER ? tokens.colorNeutralForeground3 : SERIES[groups.indexOf(group)]);
  const options = {
    contracts: [...new Set(jobs.map((j) => j.contractId))].map((id) => ({ key: id, label: data.contracts.find((c) => c.id === id)!.name })),
    services: [...new Set(jobs.map((j) => j.service))].map((v) => ({ key: v, label: v })),
    hods: [...new Set(jobs.map((j) => j.hod))].map((h: HodKey) => ({ key: h, label: ROLE_NAMES[h] })),
  };
  const rows = useMemo(() => overviewRows(data, role, compare, contractId ? { ...pick, contracts: [contractId] } : pick), [data, role, compare, pick, contractId]);
  // One measure: a bar for every service. Stacked: one colour a group.
  const shown = services.filter((v) => rows.some((r) => shortService(r.service) === v));
  const stacks = groups.filter((v) => rows.some((r) => groupOf(r.service) === v));
  const of = (service: string) => rows.filter((r) => shortService(r.service) === service);
  const ofGroup = (group: string) => rows.filter((r) => groupOf(r.service) === group);
  const note = COMPARE.find((c) => c.key === compare)!.note;
  const pctNote = compare === 'delta' ? 'Points against budget' : note;
  const target = weighted(rows, (r) => r.targetPct);
  const byService = (f: (r: OverviewRow[]) => number, name: string, color = 'var(--chart-1)') => [{ name, color, values: shown.map((v) => f(of(v))) }];
  const stacked = (fs: ((r: OverviewRow) => number)[]) => stacks.map((v) => ({ name: v, color: colorOf(v), values: fs.map((f) => sum(ofGroup(v).map(f))) }));
  const signColor = (v: number) => (v < 0 ? 'var(--chart-bad)' : 'var(--chart-1)');
  const legend = <Legend items={stacks.map((v) => ({ name: v, color: colorOf(v) }))} />;
  const filtered = pick.contracts.length + pick.services.length + pick.hods.length > 0;
  const below = (pct: number, goal: number) => pct < goal - 0.05;
  const chart = (title: string, sub: string, body: ReactNode, extra?: ReactNode) => (
    <section className={s.card} aria-label={title}>
      <div className={s.cardHead}><h3 className={s.cardTitle}>{title}</h3><span className={s.note}>{sub}</span></div>
      {body}
      {!asTable && extra}
    </section>
  );
  return (
    <section className={s.panel} aria-label="Overview">
      <div className={s.head}>
        <h2 className={s.title}>Overview</h2>
        <Button className={s.end} size="small" icon={asTable ? <ChartColumn /> : <Table2 />} onClick={() => onAsTable(!asTable)}>{asTable ? 'Show charts' : 'Show tables'}</Button>
      </div>
      <div className={s.filters}>
        <Pills label="Compare" options={COMPARE.map(({ key, label }) => ({ key, label }))} value={compare} onChange={setCompare} />
        {!contractId && <Slicer label="Contract" all="All contracts" options={options.contracts} value={pick.contracts} onChange={(contracts) => setPick({ ...pick, contracts })} />}
        <Slicer label="Service" all="All services" options={options.services} value={pick.services} onChange={(v) => setPick({ ...pick, services: v })} />
        {!isHod(role) && <Slicer label="HOD" all="All HODs" options={options.hods} value={pick.hods} onChange={(hods) => setPick({ ...pick, hods })} />}
        {filtered && <Button appearance="subtle" size="small" onClick={() => setPick(NO_SLICERS)}>Clear</Button>}
      </div>
      {rows.length === 0 ? (
        <EmptyState card announce icon={ChartColumn} title="No sub-job matches these filters" actions={<Button onClick={() => setPick(NO_SLICERS)}>Clear filters</Button>} />
      ) : (
        <div className={mergeClasses(s.charts, shown.length > 5 && s.wide)}>
          {chart('Revenue', note, <BarChart label="Revenue" asTable={asTable} categories={shown} series={byService((r) => sum(r.map((x) => x.revenue)), 'Revenue')} colorFor={signColor} />)}
          {chart('Costs by driver', note, <BarChart label="Costs by driver" asTable={asTable} categories={['Manpower', 'Subcon.', 'Material', 'Other', 'Shared']} series={stacked([(r) => r.cost.manpower, (r) => r.cost.sub, (r) => r.cost.mat, (r) => r.cost.oth, (r) => r.cost.shared])} />, legend)}
          {chart('Margin', note, <BarChart label="Margin" asTable={asTable} categories={shown} series={byService((r) => sum(r.map((x) => x.margin)), 'Margin')} colorFor={signColor} />)}
          {chart('Margin %', pctNote, <BarChart label="Margin %" unit="%" asTable={asTable} categories={shown} series={byService((r) => weighted(r, (x) => x.marginPct), 'Margin %')}
            target={compare === 'delta' ? undefined : { value: target, name: 'Target' }} colorFor={(v) => (below(v, compare === 'delta' ? 0 : target) ? 'var(--chart-bad)' : 'var(--chart-good)')} />,
            compare === 'delta' ? undefined : <Legend items={[{ name: 'On target', color: 'var(--chart-good)' }, { name: 'Below target', color: 'var(--chart-bad)' }, { name: `Target ${formatPercent(target)}`, color: tokens.colorNeutralForeground3, dashed: true }]} />)}
          {chart('Client invoices', 'Today, whatever the Compare choice', <BarChart label="Client invoices" asTable={asTable} categories={['Collected', 'Not yet due', 'Overdue', 'To invoice']} series={stacked([(r) => r.invoices.collected, (r) => r.invoices.notDue, (r) => r.invoices.overdue, (r) => r.invoices.toInvoice])} />, legend)}
          {chart('Manpower % of revenue', pctNote, <BarChart label="Manpower % of revenue" unit="%" asTable={asTable} categories={shown} series={byService((r) => weighted(r, (x) => x.manpowerPct), 'Manpower %')} />)}
        </div>
      )}
    </section>
  );
}
