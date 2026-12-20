import { Button, Field, Textarea } from '@fluentui/react-components';
import { HardHat, Wallet } from 'lucide-react';
import { useState } from 'react';
import { logEvent } from '../../lib/pnl/actions';
import type { View } from '../../lib/pnl/calc';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import { StaffDialog, WorkingCapitalDialog } from '../delivery/requestDialogs';
import { Modal, useParts } from '../pnl/parts';

/** Add a note, or start a request. `view` is the sub-job of the HOD who is signed in. */
export function LogActivityDialog({ contract: c, view, onClose }: { contract: Contract; view?: View; onClose: () => void }) {
  const s = useParts();
  const { role, update } = usePnl();
  const notify = useNotify();
  const [note, setNote] = useState('');
  const [request, setRequest] = useState<'wc' | 'staff' | null>(null);
  const can = c.status === 'Active' && !!view;
  if (request === 'wc' && view) return <WorkingCapitalDialog contract={c} subJobId={view} onClose={onClose} />;
  if (request === 'staff' && view) return <StaffDialog contract={c} subJobId={view} onClose={onClose} />;
  return (
    <Modal title="Log activity" onClose={onClose} actions={<Button appearance="primary" disabled={!note.trim()} onClick={() => { update((d) => logEvent(d, c.id, role, 'Note', note.trim().slice(0, 200))); notify('Note added'); onClose(); }}>Add note</Button>}>
      <Field label="Note"><Textarea rows={3} value={note} maxLength={200} onChange={(_, d) => setNote(d.value)} /></Field>
      <div className={s.row}>
        <Button icon={<Wallet size={16} />} disabled={!can} onClick={() => setRequest('wc')}>Request extra working capital</Button>
        <Button icon={<HardHat size={16} />} disabled={!can || c.monthsPosted >= c.months} onClick={() => setRequest('staff')}>Request extra staff</Button>
      </div>
      <p className={s.muted}>Requests are for the HOD of a sub-job when the contract is in delivery.</p>
    </Modal>
  );
}
