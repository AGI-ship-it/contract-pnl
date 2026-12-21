import { Button, Field, Input, Link } from '@fluentui/react-components';
import { useState } from 'react';
import { budgetCost, createByHand, createFromBid, freeBids } from '../../lib/pnl/actions';
import { formatK, formatPercent, THOUSAND } from '../../lib/pnl/format';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { ContractType, PnlData, WonBid } from '../../types/pnl';
import { Choices, FileName, Modal, Pick, useParts } from '../pnl/parts';
import { START_OPTIONS, TYPE_OPTIONS } from './options';
import { Trophy } from 'lucide-react';
import { EmptyState } from '../EmptyState';

const bidMargin = (b: WonBid) => { const revenue = b.value / b.months; return ((revenue - budgetCost(b)) / revenue) * 100; };

/** New contract from a won bid in D365. A bid that is not there can be typed in. */
export function NewContractDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const bids = freeBids(data);
  const [byHand, setByHand] = useState(false);
  const [bidId, setBidId] = useState(bids[0]?.id ?? '');
  const [d, setD] = useState({ name: '', client: '', type: 'Total FM' as ContractType, startMonth: '2027-01-01', months: '12', value: '' });
  const [tried, setTried] = useState(false);

  const done = (made: { id: string; data: PnlData }, title: string, body: string) => {
    update(() => made.data);
    onCreated(made.id);
    notify(title, body);
  };
  const bid = bids.find((b) => b.id === bidId);

  if (!byHand) {
    return (
      <Modal title="New contract from a won bid" width={620} onClose={onClose} actions={
        <Button appearance="primary" disabled={!bid} onClick={() => bid && done(createFromBid(data, bid, role), 'Contract created from the bid', 'Details are filled in from D365.')}>Create contract</Button>
      }>
        <p className={s.text}>Pick the won bid in D365. The contract and its budget come from it.</p>
        {bids.length ? (
          <Choices name="Won bid" value={bidId} onChange={setBidId} items={bids.map((b) => ({
            key: b.id, title: b.name, tag: `${b.id} · won ${b.wonOn}`,
            lines: [`${b.client} · ${b.type} · ${b.months} months · ${formatK(b.value)} · bid margin ${formatPercent(bidMargin(b))}`, <FileName key="f">{b.file}</FileName>],
          }))} />
        ) : <EmptyState size="sm" icon={Trophy} title="No won bids are waiting">Every won bid in D365 already has a contract.</EmptyState>}
        <p className={s.muted}>Bid not in D365? <Link onClick={() => setByHand(true)}>Create the contract by hand</Link></p>
      </Modal>
    );
  }

  const months = Number(d.months);
  const value = Number(d.value.replace(/,/g, ''));
  const errors = {
    name: d.name.trim() ? '' : 'Enter a contract name.', client: d.client.trim() ? '' : 'Enter the client.',
    months: Number.isInteger(months) && months >= 3 && months <= 36 ? '' : 'Duration is 3 to 36 months.', value: value > 0 ? '' : 'Enter an amount above 0.',
  };
  const create = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    done(createByHand(data, { name: d.name.trim(), client: d.client.trim(), type: d.type, startMonth: d.startMonth, months, value }, role), 'Contract created at stage Create', 'Check the details, then press Next step.');
  };
  const field = (k: keyof typeof errors, label: string) => (
    <Field label={label} required validationMessage={tried && errors[k] ? errors[k] : undefined}>
      <Input value={d[k]} inputMode={k === 'months' || k === 'value' ? 'numeric' : undefined} onChange={(_, x) => setD({ ...d, [k]: x.value })} />
    </Field>
  );
  return (
    <Modal title="Quick create: Contract" onClose={onClose} actions={<Button appearance="primary" onClick={create}>Save and open</Button>}>
      {field('name', 'Contract name')}
      {field('client', 'Client')}
      <div className={s.two}>
        <Pick field label="Contract type" value={d.type} options={TYPE_OPTIONS} onChange={(type) => setD({ ...d, type })} />
        <Pick field label="Start" value={d.startMonth} options={START_OPTIONS} onChange={(startMonth) => setD({ ...d, startMonth })} />
        {field('months', 'Duration (months)')}
        {field('value', `Contract value (${THOUSAND})`)}
      </div>
      <p className={s.muted}>Sub-jobs, budget and manpower plan come next, in the contract form.</p>
    </Modal>
  );
}
