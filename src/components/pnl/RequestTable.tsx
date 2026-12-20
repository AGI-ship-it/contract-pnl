import { Button, makeStyles } from '@fluentui/react-components';
import { answerRequest, type RequestKind } from '../../lib/pnl/actions';
import { formatK, monthShort } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { ApprovalStatus, PnlData } from '../../types/pnl';
import { Chip, type Tone } from '../ui';
import { Route, useParts } from './parts';

const useStyles = makeStyles({ actions: { display: 'flex', gap: '8px', justifyContent: 'flex-end' } });
export const statusTone = (s: ApprovalStatus | 'Waiting' | 'Draft'): Tone => (s === 'Approved' ? 'good' : s === 'Rejected' ? 'bad' : s === 'Draft' ? 'neutral' : 'warn');
const DONE: Record<RequestKind, string> = { workingCapital: 'Approved. The working capital is added.', revisions: 'Approved. The budget is revised.', staff: 'Approved. The extra staff are in the forecast.' };

/** Requests of one kind, with their approval route. Whoever is next can answer here. */
export function RequestTable({ kind, subJobIds }: { kind: RequestKind; subJobIds: string[] }) {
  const s = useParts();
  const x = useStyles();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const rows = (data[kind] as PnlData[RequestKind][number][]).filter((r) => subJobIds.includes(r.subJobId));
  if (!rows.length) return <p className={s.muted}>No requests yet.</p>;

  const answer = (id: string, v: 'Approved' | 'Rejected', next?: string) => {
    update((d) => answerRequest(d, kind, id, v, role));
    notify(v === 'Rejected' ? 'Rejected.' : next ? `Approved. Next: ${next}.` : DONE[kind], undefined, { intent: v === 'Rejected' ? 'info' : 'success' });
  };
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>Request</th><th>Sub-job</th><th className="n">{kind === 'staff' ? 'Cost a month' : 'Amount'}</th><th>Margin effect</th><th>Approval</th><th>Status</th><th aria-label="Answer" /></tr></thead>
        <tbody>
          {rows.map((r) => {
            const left = r.steps.filter((q) => q.status === 'Pending');
            const now = r.status === 'Pending' ? left[0] : undefined;
            return (
              <tr key={r.id}>
                <td>
                  {'headcount' in r ? `${r.headcount} × ${r.role} from ${monthShort(r.fromMonth)}` : 'fromMonth' in r ? `Budget revision from ${monthShort(r.fromMonth)}` : 'Extra working capital'}
                  {r.reason && <p className={s.muted}>{r.reason}</p>}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{r.subJobId}</td>
                <td className="n">{formatK('headcount' in r ? r.headcount * r.costPerHead : r.amount)}</td>
                <td>{r.effect}</td>
                <td><Route stops={r.steps.map((q) => ({ name: ROLE_NAMES[q.role], state: q.status === 'Approved' ? 'done' : q.status === 'Rejected' ? 'no' : q === now ? 'now' : undefined }))} /></td>
                <td><Chip tone={statusTone(r.status)}>{r.status}</Chip></td>
                <td>{now?.role === role && (
                  <span className={x.actions}>
                    <Button size="small" appearance="primary" onClick={() => answer(r.id, 'Approved', left[1] && ROLE_NAMES[left[1].role])}>Approve</Button>
                    <Button size="small" onClick={() => answer(r.id, 'Rejected')}>Reject</Button>
                  </span>
                )}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
