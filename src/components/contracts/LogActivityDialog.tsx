import { Button, Field, Textarea } from '@fluentui/react-components';
import { useState } from 'react';
import { logEvent } from '../../lib/pnl/actions';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import { Modal } from '../pnl/parts';

/** Add a note to the contract's log. */
export function LogActivityDialog({ contract: c, onClose }: { contract: Contract; onClose: () => void }) {
  const { role, update } = usePnl();
  const notify = useNotify();
  const [note, setNote] = useState('');
  return (
    <Modal title="Log activity" onClose={onClose} actions={<Button appearance="primary" disabled={!note.trim()} onClick={() => { update((d) => logEvent(d, c.id, role, 'Note', note.trim().slice(0, 200))); notify('Note added'); onClose(); }}>Add note</Button>}>
      <Field label="Note"><Textarea rows={3} value={note} maxLength={200} onChange={(_, d) => setNote(d.value)} /></Field>
    </Modal>
  );
}
