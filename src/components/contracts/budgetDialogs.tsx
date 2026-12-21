import { Button, Checkbox, Field, Input } from '@fluentui/react-components';
import { Copy, Plus, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { budgetCost, budgetFromContract, connectBid, connectBudget, freeBids } from '../../lib/pnl/actions';
import { inDelivery } from '../../lib/pnl/access';
import { formatK, THOUSAND } from '../../lib/pnl/format';
import { OTHER_COST_LINES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { BudgetTotal, Contract } from '../../types/pnl';
import { Choices, Modal, Pick, useParts } from '../pnl/parts';
import { EmptyState } from '../EmptyState';

interface Props { contract: Contract; onClose: () => void }
export const NO_BID_NOTE = 'It has no signed bid, so the Head of Finance approves it too.';

export function BidDialog({ contract: c, onClose }: Props) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const bids = freeBids(data, c.id);
  const [id, setId] = useState((bids.find((b) => b.id === c.wonBid) ?? bids[0])?.id ?? '');
  const [terms, setTerms] = useState(true);
  const bid = bids.find((b) => b.id === id);
  const differs = (b: (typeof bids)[number]) => b.value !== c.value || b.months !== c.months;
  return (
    <Modal title="Pick the won bid" onClose={onClose} actions={
      <Button appearance="primary" disabled={!bid} onClick={() => { if (!bid) return; update((d) => connectBid(d, c.id, bid, terms && differs(bid), role)); onClose(); notify('Budget loaded from the bid', 'It is split by sub-job share.'); }}>Load this bid</Button>
    }>
      {bids.length ? <Choices name="Won bid" value={id} onChange={setId} items={bids.map((b) => ({
        key: b.id, title: b.name, tag: b.id,
        lines: [`${b.client} · ${formatK(b.value)} · ${b.months} months`, ...(differs(b) ? [<span key="d" className={s.bad}>Differs from this contract: {formatK(c.value)} · {c.months} months</span>] : [])],
      }))} /> : <EmptyState size="sm" icon={Trophy} title="No won bids are free">Every won bid in D365 already has a contract.</EmptyState>}
      {bid && differs(bid) && <Checkbox checked={terms} onChange={(_, d) => setTerms(!!d.checked)} label="Update the contract value and duration from the bid" />}
    </Modal>
  );
}

export function CopyDialog({ contract: c, onClose }: Props) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const past = data.contracts.filter((x) => x.id !== c.id && inDelivery(x));
  const [from, setFrom] = useState(past[0]?.id ?? '');
  const [mode, setMode] = useState<'run' | 'budget'>('run');
  return (
    <Modal title="Copy from a previous contract" onClose={onClose} actions={
      <Button appearance="primary" disabled={!from || !c.value} onClick={() => {
        const { total, file } = budgetFromContract(data, from, c.id, mode);
        update((d) => connectBudget(d, c.id, total, 'Copy of contract', file, role));
        onClose(); notify('Budget loaded', NO_BID_NOTE);
      }}>Copy budget</Button>
    }>
      <p className={s.muted}>For renewals. The budget is scaled to this contract's value.</p>
      {past.length ? <Choices name="Previous contract" value={from} onChange={setFrom} items={past.map((x) => ({ key: x.id, title: x.name, tag: x.id, lines: [`${formatK(x.value)} · ${x.months} months · ${x.monthsPosted} months of actuals`] }))} /> : <EmptyState size="sm" icon={Copy} title="No contract to copy from">Contracts in delivery appear here.</EmptyState>}
      <Pick field label="Use" value={mode} onChange={setMode} options={[{ key: 'run', label: 'Its actual run rate (closer to reality)' }, { key: 'budget', label: 'Its budget' }]} />
    </Modal>
  );
}

const amount = (t: string) => Math.max(0, Number(t.replace(/,/g, '')) || 0);

export function HandDialog({ contract: c, onClose }: Props) {
  const s = useParts();
  const { role, update } = usePnl();
  const notify = useNotify();
  const [roles, setRoles] = useState([{ role: 'Staff', headcount: '10', costPerHead: '3' }]);
  const [costs, setCosts] = useState<Record<string, string>>({});
  const total: BudgetTotal = {
    roles: roles.map((r) => ({ role: r.role.trim() || 'Role', headcount: Math.round(amount(r.headcount)), costPerHead: amount(r.costPerHead) })),
    costs: Object.fromEntries(OTHER_COST_LINES.map((l) => [l.key, amount(costs[l.key] ?? '')])) as BudgetTotal['costs'],
  };
  const edit = (i: number, patch: Partial<(typeof roles)[number]>) => setRoles(roles.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  return (
    <Modal title="Enter the budget by hand" width={640} onClose={onClose} actions={
      <Button appearance="primary" disabled={!(budgetCost(total) > 0)} onClick={() => { update((d) => connectBudget(d, c.id, total, 'By hand', '', role)); onClose(); notify('Budget loaded', NO_BID_NOTE); }}>Use this budget</Button>
    }>
      <p className={s.muted}>For the whole contract, a month, {THOUSAND}. It is split by sub-job share next.</p>
      <h3 className={s.title}>Manpower</h3>
      <table className={s.table}>
        <thead><tr><th>Role</th><th>Heads</th><th>Cost per head</th><th className="n">A month</th><th aria-label="Remove" /></tr></thead>
        <tbody>
          {roles.map((r, i) => (
            <tr key={i}>
              <td><Input aria-label="Role" value={r.role} onChange={(_, d) => edit(i, { role: d.value })} /></td>
              <td><Input aria-label="Heads" inputMode="numeric" style={{ width: 80 }} value={r.headcount} onChange={(_, d) => edit(i, { headcount: d.value })} /></td>
              <td><Input aria-label="Cost per head" inputMode="decimal" style={{ width: 90 }} value={r.costPerHead} onChange={(_, d) => edit(i, { costPerHead: d.value })} /></td>
              <td className="n">{formatK(total.roles[i].headcount * total.roles[i].costPerHead)}</td>
              <td>{roles.length > 1 && <Button appearance="subtle" size="small" aria-label={`Remove ${r.role}`} icon={<X />} onClick={() => setRoles(roles.filter((_, k) => k !== i))} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div><Button size="small" icon={<Plus />} onClick={() => setRoles([...roles, { role: 'New role', headcount: '5', costPerHead: '3' }])}>Add role</Button></div>
      <h3 className={s.title}>Other cost a month</h3>
      <div className={s.fields}>{OTHER_COST_LINES.map((l) => <Field key={l.key} label={l.name}><Input inputMode="decimal" value={costs[l.key] ?? '0'} onFocus={(e) => e.currentTarget.select()} onChange={(_, d) => setCosts({ ...costs, [l.key]: d.value })} /></Field>)}</div>
      <p className={s.text}>Total cost a month: <b>{formatK(budgetCost(total))}</b></p>
    </Modal>
  );
}
