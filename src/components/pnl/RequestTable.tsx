import { Button, makeStyles } from '@fluentui/react-components';
import { FilePenLine, Users, Wallet, type LucideIcon } from 'lucide-react';
import { answerRequest, type RequestKind } from '../../lib/pnl/actions';
import { formatK, monthShort } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { ApprovalStatus, PnlData } from '../../types/pnl';
import { EmptyState } from '../EmptyState';
import { Chip, type Tone } from '../ui';
import { Route, useParts } from './parts';

const useStyles = makeStyles({
  actions: { display: 'flex', gap: '8px', justifyContent: 'flex-end' },
  item: { display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', lineHeight: '20px', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--panel-bg)' },
  line: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' },
});
export const statusTone = (s: ApprovalStatus | 'Waiting' | 'Draft'): Tone => (s === 'Approved' ? 'good' : s === 'Rejected' ? 'bad' : s === 'Draft' ? 'neutral' : 'warn');
const DONE: Record<RequestKind, string> = { workingCapital: 'Approved. The working capital is added.', revisions: 'Approved. The budget is revised.', staff: 'Approved. The extra staff are in the forecast.' };

const EMPTY: Record<RequestKind, { icon: LucideIcon; text: string }> = {
  workingCapital: { icon: Wallet, text: 'Requests for more working capital appear here.' },
  revisions: { icon: FilePenLine, text: 'Requests to revise the budget appear here.' },
  staff: { icon: Users, text: 'Requests for extra staff appear here.' },
};

/** Requests of one kind, with their approval route. Whoever is next can answer here. `compact` is a short list for a popover. */
export function RequestTable({ kind, subJobIds, compact }: { kind: RequestKind; subJobIds: string[]; compact?: boolean }) {
  const s = useParts();
  const x = useStyles();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const rows = (data[kind] as PnlData[RequestKind][number][]).filter((r) => subJobIds.includes(r.subJobId));
  if (!rows.length) return <EmptyState size="sm" icon={EMPTY[kind].icon} title="No requests yet">{EMPTY[kind].text}</EmptyState>;

  const answer = (id: string, v: 'Approved' | 'Rejected', next?: string) => {
    update((d) => answerRequest(d, kind, id, v, role));
    notify(v === 'Rejected' ? 'Rejected.' : next ? `Approved. Next: ${next}.` : DONE[kind], undefined, { intent: v === 'Rejected' ? 'info' : 'success' });
  };
  const partsOf = (r: (typeof rows)[number]) => {
    const left = r.steps.filter((q) => q.status === 'Pending');
    const now = r.status === 'Pending' ? left[0] : undefined;
    return {
      name: 'headcount' in r ? `${r.headcount} × ${r.role} from ${monthShort(r.fromMonth)}` : 'fromMonth' in r ? `Budget revision from ${monthShort(r.fromMonth)}` : 'Extra working capital',
      amount: formatK('headcount' in r ? r.headcount * r.costPerHead : r.amount),
      route: <Route stops={r.steps.map((q) => ({ name: ROLE_NAMES[q.role], state: q.status === 'Approved' ? 'done' : q.status === 'Rejected' ? 'no' : q === now ? 'now' : undefined }))} />,
      buttons: now?.role === role && (
        <span className={x.actions}>
          <Button size="small" appearance="primary" onClick={() => answer(r.id, 'Approved', left[1] && ROLE_NAMES[left[1].role])}>Approve</Button>
          <Button size="small" onClick={() => answer(r.id, 'Rejected')}>Reject</Button>
        </span>
      ),
    };
  };
  if (compact) {
    return rows.map((r) => {
      const { name, amount, route, buttons } = partsOf(r);
      return (
        <div key={r.id} role="group" aria-label={`${name}, ${r.subJobId}`} className={x.item}>
          <div className={x.line}><span><b>{amount}</b>{r.reason && ` · ${r.reason}`}</span><Chip tone={statusTone(r.status)}>{r.status}</Chip></div>
          <span className={s.muted}>{r.subJobId}{'fromMonth' in r && ` · from ${monthShort(r.fromMonth)}`}</span>
          <div className={x.line}>{route}{buttons}</div>
        </div>
      );
    });
  }
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>Request</th><th>Sub-job</th><th className="n">{kind === 'staff' ? 'Cost a month' : 'Amount'}</th><th>Margin effect</th><th>Approval</th><th>Status</th><th aria-label="Answer" /></tr></thead>
        <tbody>
          {rows.map((r) => {
            const { name, amount, route, buttons } = partsOf(r);
            return (
              <tr key={r.id}>
                <td>
                  {name}
                  {r.reason && <p className={s.muted}>{r.reason}</p>}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{r.subJobId}</td>
                <td className="n">{amount}</td>
                <td>{r.effect}</td>
                <td>{route}</td>
                <td><Chip tone={statusTone(r.status)}>{r.status}</Chip></td>
                <td>{buttons}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
