import { Button, Field, Input, Textarea } from '@fluentui/react-components';
import { useState } from 'react';
import { STAFF_ROUTE, WORKING_CAPITAL_ROUTE, requestStaff, requestWorkingCapital, staffEffect } from '../../lib/pnl/actions';
import { computePnl, openBook } from '../../lib/pnl/calc';
import { formatK, formatPercent, monthAt, monthShort, THOUSAND } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract, RoleKey } from '../../types/pnl';
import { Modal, Notice, Pick, Route, useParts } from '../pnl/parts';

interface Props { contract: Contract; subJobId: string; onClose: () => void }
const stops = (from: RoleKey, to: RoleKey[]) => [from, ...to].map((r) => ({ name: ROLE_NAMES[r] }));

export function WorkingCapitalDialog({ contract: c, subJobId, onClose }: Props) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const job = data.subJobs.find((j) => j.id === subJobId)!;
  const b = openBook(data, c.id);
  const p = computePnl(b, subJobId);
  const [amount, setAmount] = useState(String(Math.round(Math.max(p.workingCapitalNeeded - b.approvedWorkingCapital, -p.gapAtEnd, 50))));
  const [why, setWhy] = useState('');
  const [tried, setTried] = useState(false);
  const v = Number(amount.replace(/,/g, ''));
  return (
    <Modal title="Request extra working capital" onClose={onClose} actions={
      <Button appearance="primary" onClick={() => { setTried(true); if (!(v > 0) || !why.trim()) return; update((d) => requestWorkingCapital(d, c.id, subJobId, v, why.trim(), role)); notify('Request sent', `To ${ROLE_NAMES[WORKING_CAPITAL_ROUTE[0]]}.`); onClose(); }}>Send request</Button>
    }>
      <p className={s.text}>{job.id} {job.service}. Forecast margin {formatPercent(p.forecastPct)} against target {formatPercent(p.targetPct)}.</p>
      <Field label={`Amount (${THOUSAND})`} required validationMessage={tried && !(v > 0) ? 'Enter an amount above 0.' : undefined}><Input inputMode="decimal" value={amount} onChange={(_, d) => setAmount(d.value)} /></Field>
      <Field label="Why savings are not possible" required validationMessage={tried && !why.trim() ? 'Add a reason.' : undefined}><Textarea rows={2} value={why} placeholder="For example: the client needs the extra cover until the contract changes" onChange={(_, d) => setWhy(d.value)} /></Field>
      <p className={s.muted}>Margin effect: the forecast stays at {formatPercent(p.forecastPct)}. The request funds the gap; it does not change the cost.</p>
      <span className={s.row}><Route stops={stops(job.hod, WORKING_CAPITAL_ROUTE)} /><span className={s.muted}>Route to confirm</span></span>
    </Modal>
  );
}

export function StaffDialog({ contract: c, subJobId, onClose }: Props) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const job = data.subJobs.find((j) => j.id === subJobId)!;
  const roles = data.manpower.filter((r) => r.subJobId === subJobId);
  const [name, setName] = useState(roles[0]?.role ?? '');
  const [heads, setHeads] = useState('5');
  const [from, setFrom] = useState(String(c.monthsPosted));
  const headcount = Number(heads);
  const ok = Number.isInteger(headcount) && headcount > 0;
  const ask = { subJobId, role: name, headcount: ok ? headcount : 0, costPerHead: roles.find((r) => r.role === name)?.costPerHead ?? 0, from: Number(from) };
  const { before, after } = staffEffect(data, c.id, ask);
  const cost = ask.headcount * ask.costPerHead;
  return (
    <Modal title="Request extra staff" onClose={onClose} actions={
      <Button appearance="primary" disabled={!ok || !name} onClick={() => { update((d) => requestStaff(d, c.id, ask, role)); notify('Request sent with its margin effect', `To ${ROLE_NAMES[STAFF_ROUTE[0]]}.`); onClose(); }}>Send request</Button>
    }>
      <p className={s.text}>{job.id} {job.service}</p>
      <Pick field label="Role" value={name} options={roles.map((r) => ({ key: r.role, label: r.role }))} onChange={setName} />
      <div className={s.two}>
        <Field label="Heads" required validationMessage={ok ? undefined : 'Enter a whole number above 0.'}><Input type="number" min={1} value={heads} onChange={(_, d) => setHeads(d.value)} /></Field>
        <Pick field label="From" value={from} onChange={setFrom} options={Array.from({ length: c.months - c.monthsPosted }, (_, i) => ({ key: String(c.monthsPosted + i), label: monthShort(monthAt(c, c.monthsPosted + i)) }))} />
      </div>
      <Notice tone={after.forecastPct < after.targetPct - 0.05 ? 'bad' : 'info'}>
        <span>Cost {formatK(cost)} a month, {formatK(cost * (c.months - ask.from))} to the end.</span>
        <span>Forecast margin <b>{formatPercent(before.forecastPct)}</b> → <b>{formatPercent(after.forecastPct)}</b> (target {formatPercent(after.targetPct)}).</span>
      </Notice>
      <span className={s.row}><Route stops={stops(job.hod, STAFF_ROUTE)} /><span className={s.muted}>Route to confirm</span></span>
    </Modal>
  );
}
