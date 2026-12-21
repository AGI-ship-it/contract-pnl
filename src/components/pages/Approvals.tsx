import { Link } from '@fluentui/react-components';
import { CircleCheck } from 'lucide-react';
import { visibleSubJobs } from '../../lib/pnl/access';
import type { RequestKind } from '../../lib/pnl/actions';
import { formatK, monthLong } from '../../lib/pnl/format';
import { ROLE_NAMES } from '../../lib/pnl/reference';
import { financeTurn, versionOf } from '../../lib/pnl/stages';
import { usePnl } from '../../state/pnlStore';
import { CommandBar } from '../CommandBar';
import { AnswerBudget } from '../contracts/AnswerBudget';
import type { OpenContract } from '../contracts/ContractForm';
import { EmptyState } from '../EmptyState';
import { RequestTable, statusTone } from '../pnl/RequestTable';
import { useParts } from '../pnl/parts';
import { Card, Chip, PageHeader } from '../ui';

/** Everything that needs an answer, and the requests already answered. */
export function Approvals({ onOpen }: { onOpen: OpenContract }) {
  const s = useParts();
  const { data, role } = usePnl();
  const jobs = visibleSubJobs(data, role);
  const status = (id: string) => data.contracts.find((c) => c.id === id)!.status;
  const shares = jobs.filter((j) => j.approval === 'Waiting' || j.approval === 'Rejected' || (j.approval === 'Approved' && status(j.contractId) === 'Waiting'));
  const noBid = role.startsWith('hod') ? [] : data.contracts.filter((c) => c.status === 'Waiting' && versionOf(data, c.id)?.financeApproval);
  const gaps = data.gaps.filter((g) => g.asked && jobs.some((j) => j.contractId === g.contractId));

  const requests = (title: string, kind: RequestKind, tab: 'pnl' | 'manpower') => {
    const groups = data.contracts.map((c) => ({ c, ids: jobs.filter((j) => j.contractId === c.id).map((j) => j.id) })).filter(({ ids }) => data[kind].some((r) => ids.includes(r.subJobId)));
    return (
      <Card title={title}>
        <div className={s.stack}>
          {groups.length === 0 && <EmptyState size="sm" tone="good" icon={CircleCheck} title="No requests yet" />}
          {groups.map(({ c, ids }) => <div key={c.id}><Link onClick={() => onOpen(c.id, { tab })}><b>{c.id}</b>&nbsp;{c.name}</Link><RequestTable kind={kind} subJobIds={ids} /></div>)}
        </div>
      </Card>
    );
  };

  return (
    <>
      <CommandBar shareLabel="Approvals" />
      <PageHeader title="Approvals" count={`Signed in as ${ROLE_NAMES[role]}`} />
      <div className={s.stack}>
        <Card title="Revenue shares of sub-jobs">
          {shares.length + noBid.length === 0 ? <EmptyState size="sm" tone="good" icon={CircleCheck} title="Nothing waiting" /> : (
            <div className={s.scroll}>
              <table className={s.table}>
                <thead><tr><th>Sub-job</th><th>Approver</th><th className="n">Share</th><th className="n">Value</th><th>Status</th><th aria-label="Answer" /></tr></thead>
                <tbody>
                  {shares.map((j) => (
                    <tr key={j.id}>
                      <td><Link onClick={() => onOpen(j.contractId)}>{j.id}</Link> {j.service}{j.rejectReason && <p className={s.muted}>{j.rejectReason}</p>}</td>
                      <td>{ROLE_NAMES[j.hod]}</td><td className="n">{j.revenueShare}%</td><td className="n">{formatK((data.contracts.find((c) => c.id === j.contractId)!.value * j.revenueShare) / 100)}</td>
                      <td><Chip tone={statusTone(j.approval)}>{j.approval}</Chip></td>
                      <td><AnswerBudget subJob={j} small /></td>
                    </tr>
                  ))}
                  {noBid.map((c) => {
                    const answer = versionOf(data, c.id)!.financeApproval!;
                    return (
                      <tr key={c.id}>
                        <td><Link onClick={() => onOpen(c.id)}>{c.id}</Link> Budget with no signed bid</td><td>{ROLE_NAMES.headFinance}</td><td className="n">100%</td><td className="n">{formatK(c.value)}</td>
                        <td><Chip tone={answer === 'Pending' && !financeTurn(data, c.id) ? 'neutral' : statusTone(answer)}>{answer !== 'Pending' ? answer : financeTurn(data, c.id) ? 'Waiting' : 'Not sent yet'}</Chip></td><td><AnswerBudget contractId={c.id} small /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        {requests('Budget revisions', 'revisions', 'pnl')}
        <Card title="Revenue gaps to explain">
          {gaps.length === 0 ? <EmptyState size="sm" tone="good" icon={CircleCheck} title="Nothing to explain" />
            : gaps.map((g) => <p key={`${g.contractId}${g.month}`} className={s.text}><Link onClick={() => onOpen(g.contractId, { tab: 'billing' })}>{g.contractId} {data.contracts.find((c) => c.id === g.contractId)?.name}</Link>: explain the revenue gap in {monthLong(g.month)}</p>)}
        </Card>
        {requests('Extra staff', 'staff', 'manpower')}
      </div>
    </>
  );
}
