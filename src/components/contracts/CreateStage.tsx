import { Field, Input } from '@fluentui/react-components';
import { useState, type ReactNode } from 'react';
import { updateContract } from '../../lib/pnl/actions';
import { openBook } from '../../lib/pnl/calc';
import { formatNumber, formatPercent, THOUSAND } from '../../lib/pnl/format';
import { contractBudget } from '../../lib/pnl/stages';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import { Notice, Pick, useParts } from '../pnl/parts';
import { START_OPTIONS, TYPE_OPTIONS } from './options';

/** Keeps what is typed until the field is left, then saves it. */
function TextField({ label, value, disabled, onSave }: { label: string; value: string; disabled?: boolean; onSave?: (v: string) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Field label={label}>
      <Input value={text ?? value} disabled={disabled} onChange={(_, d) => setText(d.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onBlur={() => { if (text !== null && text !== value) onSave?.(text); setText(null); }} />
    </Field>
  );
}

const INVOICING = (['Monthly, equal', 'Quarterly'] as Contract['invoicing'][]).map((k) => ({ key: k, label: k }));

export function CreateStage({ contract: c }: { contract: Contract }) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const can = role === 'commercial' && (c.status === 'New' || c.status === 'Draft');
  const free = can && !c.wonBid;
  const save = (patch: Partial<Contract>) => update((d) => updateContract(d, c.id, patch));
  const b = contractBudget(openBook(data, c.id));
  const later = c.status === 'New' ? 'Set in step 2' : 'Fill in the cost budget in step 2';

  const number = (label: string, key: 'months' | 'value' | 'daysToCollect' | 'approvedWorkingCapital', editable: boolean) => (
    <TextField label={label} value={String(c[key])} disabled={!editable} onSave={(t) => {
      const v = Number(t.replace(/,/g, ''));
      if (key === 'months' && !(Number.isInteger(v) && v >= 3 && v <= 36)) return notify('Duration must be 3 to 36 months.', undefined, { intent: 'warning' });
      if (t.trim() === '' || !(v >= 0)) return notify('Type a number of 0 or more.', undefined, { intent: 'warning' });
      save({ [key]: v });
    }} />
  );
  const section = (title: string, note: string, body: ReactNode) => (
    <section className={s.box} aria-label={title}><div className={s.row}><h3 className={s.title}>{title}</h3><span className={s.muted}>{note}</span></div>{body}</section>
  );
  return (
    <>
      {role !== 'commercial' ? <Notice>Only the commercial team edits the setup.</Notice>
        : c.status === 'Active' ? <Notice>The contract is active. Changes now go through a budget revision.</Notice> : null}
      {section('General', '', (
        <>
          {c.wonBid
            ? <Notice><span>Linked to won bid <b>{c.wonBid}</b> in D365. Name, client, value and duration come from the bid.</span></Notice>
            : <Notice tone={c.status === 'New' || c.status === 'Draft' ? 'bad' : 'info'}>Not linked to a bid in D365. You connect the budget in step 2.</Notice>}
          <div className={s.fields}>
            {c.wonBid && <TextField label="Won bid (D365)" value={c.wonBid} disabled />}
            <TextField label="Contract ID" value={c.id} disabled />
            <TextField label="Contract name" value={c.name} disabled={!free} onSave={(name) => save({ name: name.trim() })} />
            <TextField label="Client" value={c.client} disabled={!free} onSave={(client) => save({ client: client.trim() })} />
            <Pick field label="Contract type" value={c.type} options={TYPE_OPTIONS} disabled={!free} onChange={(type) => save({ type })} />
            <Pick field label="Start" value={c.startMonth} options={START_OPTIONS} disabled={!free} onChange={(startMonth) => save({ startMonth })} />
            {number('Duration (months)', 'months', free)}
          </div>
        </>
      ))}
      {section('Revenue and margin', THOUSAND, (
        <div className={s.fields}>
          {number('Contract value', 'value', free)}
          <TextField label="Revenue a month" value={formatNumber(b.revenue)} disabled />
          <TextField label="Cost budget a month" value={b.cost ? formatNumber(b.cost) : later} disabled />
          <TextField label="Target margin" value={b.marginPct === null ? later : formatPercent(b.marginPct)} disabled />
          <Pick field label="Invoicing plan" value={c.invoicing} options={INVOICING} disabled={!can} onChange={(invoicing) => save({ invoicing })} />
          {number('Days to collect', 'daysToCollect', can)}
          {number('Approved working capital', 'approvedWorkingCapital', can)}
        </div>
      ))}
      {c.status === 'New' && <Notice><span>Sub-jobs, revenue split, cost budget and manpower plan come in the next stage: <b>Sub-jobs and budget</b>. Fill in the details above, then press Next step.</span></Notice>}
    </>
  );
}
