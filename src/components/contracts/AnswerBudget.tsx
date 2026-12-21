import { Button, Field, Textarea } from '@fluentui/react-components';
import { useState } from 'react';
import { answerFinance, answerShare, contractOf } from '../../lib/pnl/actions';
import { financeTurn, jobsOf } from '../../lib/pnl/stages';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { SubJob } from '../../types/pnl';
import { Modal, useParts } from '../pnl/parts';

type Props = { small?: boolean; subJob: SubJob; contractId?: undefined } | { small?: boolean; contractId: string; subJob?: undefined };

/** Accept or reject a budget: a HOD for their sub-job, the Head of Finance for a contract with no signed bid. Empty for everyone else. */
export function AnswerBudget({ subJob, contractId, small }: Props) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const id = subJob ? subJob.contractId : contractId;
  const mine = subJob ? subJob.hod === role && subJob.approval === 'Waiting' : role === 'headFinance' && financeTurn(data, id);
  if (!mine) return null;

  const answer = (v: 'Approved' | 'Rejected', why?: string) => {
    const next = subJob ? answerShare(data, subJob.id, v, role, why) : answerFinance(data, id, v, role, why);
    update(() => next);
    if (v === 'Rejected') notify('Rejected', 'The commercial team changes the split or the budget and sends it again.', { intent: 'info' });
    else if (contractOf(next, id).status === 'Ready') notify('Approved. Ready to activate.', 'The commercial team activates it.');
    else {
      const waiting = jobsOf(next, id).find((j) => j.approval === 'Waiting');
      notify('Approved', !waiting ? 'All HODs accepted. Sent to the Head of Finance.' : waiting.hod === role ? 'You have another sub-job to answer.' : `Sent to ${ROLE_NAMES[waiting.hod]}.`);
    }
  };
  const size = small ? 'small' : 'medium';
  return (
    <span className={s.row}>
      <Button size={size} appearance="primary" onClick={() => answer('Approved')}>{subJob ? (small ? 'Accept' : 'Accept budget and margin') : 'Approve the budget'}</Button>
      <Button size={size} onClick={() => { setReason(''); setTried(false); setRejecting(true); }}>Reject</Button>
      {rejecting && (
        <Modal title={`Reject ${subJob?.id ?? id}`} onClose={() => setRejecting(false)} actions={
          <Button appearance="primary" onClick={() => { setTried(true); if (reason.trim()) { setRejecting(false); answer('Rejected', reason.trim()); } }}>Reject</Button>
        }>
          <Field label="Reason for the commercial team" required validationMessage={tried && !reason.trim() ? 'Add a reason.' : undefined}><Textarea rows={3} value={reason} onChange={(_, d) => setReason(d.value)} /></Field>
        </Modal>
      )}
    </span>
  );
}
