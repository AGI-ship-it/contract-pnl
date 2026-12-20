import { Button, SearchBox, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, ToolbarButton, ToolbarDivider, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { FileSearch, FileSpreadsheet, Pin, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportCsv } from '../../lib/csv';
import { isHod, visibleContracts } from '../../lib/pnl/access';
import { formatWholeK, formatPercent, round1, THOUSAND } from '../../lib/pnl/format';
import { contractFigures, contractValue } from '../../lib/pnl/list';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { STAGES, stageOf } from '../../lib/pnl/stages';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import { CommandBar } from '../CommandBar';
import { EmptyState } from '../EmptyState';
import { Chip, PageHeader, PersonAvatar, Pills, useListTableStyles, type Tone } from '../ui';

type ListView = 'all' | 'mine' | 'wait' | 'active' | 'pinned';
const VIEWS: { key: ListView; label: string }[] = [
  { key: 'all', label: 'All contracts' }, { key: 'mine', label: 'My open contracts' }, { key: 'wait', label: 'Waiting for HOD approval' }, { key: 'active', label: 'In delivery' }, { key: 'pinned', label: 'Pinned contracts' },
];
const STAGE_TONE: Tone[] = ['neutral', 'info', 'good', 'neutral'];
/** The stage, or what it waits for */
const stageText = (c: Contract) => (c.status === 'Waiting' ? 'Waiting for HODs' : c.status === 'Ready' ? 'Ready to activate' : STAGES[stageOf(c)].name);
const useStyles = makeStyles({
  // One line a row, everything left aligned
  table: { minWidth: '1120px', tableLayout: 'auto', '& td, & th': { whiteSpace: 'nowrap', paddingLeft: '12px', paddingRight: '12px' }, '& td': { height: '52px', fontSize: '13px' }, '& td:first-child': { paddingLeft: '8px' }, '& th:first-child': { paddingLeft: '36px' } },
  num: { fontVariantNumeric: 'tabular-nums' },
  bad: { color: tokens.colorStatusDangerForeground1, fontWeight: tokens.fontWeightSemibold },
  warn: { color: tokens.colorStatusWarningForeground1, fontWeight: tokens.fontWeightSemibold },
  soft: { color: tokens.colorNeutralForeground3 },
  id: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: tokens.fontWeightSemibold },
});

export function ContractsList({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const s = useStyles();
  const t = useListTableStyles();
  const { data, role, pinned, setPinned } = usePnl();
  const notify = useNotify();
  const [view, setView] = useState<ListView>('all');
  const [q, setQ] = useState('');

  const all = useMemo(() => visibleContracts(data, role), [data, role]);
  const inView = (v: ListView, c: Contract) => ({ all: true, mine: c.status !== 'Completed', wait: c.status === 'Waiting', active: c.status === 'Active', pinned: pinned.includes(c.id) })[v];
  const text = q.trim().toLowerCase();
  const rows = all.filter((c) => inView(view, c) && `${c.id} ${c.name} ${c.client}`.toLowerCase().includes(text)).map((c) => ({ c, f: contractFigures(data, role, c), value: contractValue(data, role, c) }));
  const progress = (c: Contract, started: boolean) => (started ? `${c.monthsPosted} of ${c.months}` : 'Not started');

  const exportList = () => {
    const k = (v?: number | null) => (v === undefined || v === null ? '' : round1(v));
    exportCsv('contracts.csv', rows.map(({ c, f, value }) => ({
      Contract: c.id, Name: c.name, Client: c.client, Stage: STAGES[stageOf(c)].name, 'Months posted': progress(c, !!f), 'Contract value (AED thousand)': k(value), 'Actual cost': k(f?.actualCost), 'Estimate to complete': k(f?.estimateToComplete),
      Invoiced: k(f?.invoiced), 'Working capital': k(f?.workingCapital), 'Margin to date %': k(f?.toDatePct), 'Forecast margin %': k(f?.forecastPct), 'Target %': k(f?.targetPct), Owner: c.owner,
    })));
    notify('Exported to Excel', 'contracts.csv');
  };
  const num = (body: string, bad?: boolean, fixing?: boolean) => <TableCell title={bad && fixing ? 'Fix applied, still below target' : undefined} className={mergeClasses(s.num, bad && (fixing ? s.warn : s.bad), body === '–' && s.soft)}>{body}</TableCell>;

  return (
    <>
      <CommandBar shareLabel="Contracts list">
        <ToolbarButton icon={<Plus />} disabled={role !== 'commercial'} title={role === 'commercial' ? undefined : 'Only the commercial team creates contracts'} onClick={onNew}>New</ToolbarButton>
        <ToolbarButton icon={<FileSpreadsheet />} disabled={!rows.length} onClick={exportList}>Export to Excel</ToolbarButton>
        <ToolbarDivider />
      </CommandBar>
      <PageHeader title="Contracts" count={`${isHod(role) ? `Your sub-jobs as ${ROLE_NAMES[role]}` : 'All contracts'} · ${THOUSAND}`} />
      <div className={t.toolbar}>
        <Pills label="View" options={VIEWS.map((v) => ({ ...v, count: all.filter((c) => inView(v.key, c)).length }))} value={view} onChange={setView} />
        <div className={t.tools}><SearchBox aria-label="Search this view" placeholder="Search this view" value={q} onChange={(_, d) => setQ(d.value)} /></div>
      </div>
      <div className={t.wrap}>
        {rows.length === 0 ? (
          <EmptyState announce size="lg" icon={FileSearch} title="No contracts in this view" actions={(text || view !== 'all') && <Button onClick={() => { setQ(''); setView('all'); }}>Show all contracts</Button>}>{text ? 'Try another name, client or contract ID.' : 'Pick another view to see more contracts.'}</EmptyState>
        ) : (
          <Table className={s.table} aria-label="Contracts">
            <TableHeader>
              <TableRow>
                {['Contract', 'Name', 'Client', 'Stage', 'Posted', 'Value', 'Forecast', 'Target', 'Owner'].map((h) => <TableHeaderCell key={h} className={t.th}>{h}</TableHeaderCell>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ c, f, value }) => {
                const on = pinned.includes(c.id);
                const k = stageOf(c);
                return (
                  <TableRow key={c.id} className={t.row} tabIndex={0} aria-label={`Open ${c.id} ${c.name}`} onClick={() => onOpen(c.id)} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onOpen(c.id); }}>
                    <TableCell>
                      <span className={s.id}>
                        <Tooltip content={on ? 'Unpin' : 'Pin this contract'} relationship="label">
                          <Button appearance="transparent" size="small" aria-pressed={on} icon={<Pin size={15} fill={on ? 'currentColor' : 'none'} />} onClick={(e) => { e.stopPropagation(); setPinned(c.id, !on); notify(on ? 'Unpinned' : 'Pinned', on ? undefined : 'It shows under Pinned.', { intent: 'info' }); }} />
                        </Tooltip>
                        {c.id}
                      </span>
                    </TableCell>
                    <TableCell><span className={t.name}>{c.name}</span></TableCell>
                    <TableCell className={s.soft}>{c.client}</TableCell>
                    <TableCell><Chip tone={c.status === 'Waiting' ? 'warn' : STAGE_TONE[k]}>{stageText(c)}</Chip></TableCell>
                    <TableCell className={f ? undefined : s.soft}>{progress(c, !!f)}</TableCell>
                    {num(formatWholeK(value))}
                    {num(f ? formatPercent(f.forecastPct) : '–', !!f && f.forecastPct < f.targetPct - 0.05, f?.fixing)}
                    {num(f ? formatPercent(f.targetPct) : '–')}
                    <TableCell><PersonAvatar name={c.owner} label={c.owner} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        <div className={t.footer}><span className={s.soft}>{rows.length} of {all.length} contracts</span></div>
      </div>
    </>
  );
}
