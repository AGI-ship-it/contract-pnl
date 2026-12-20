import { Link } from '@fluentui/react-components';
import { BellRing } from 'lucide-react';
import { allAlerts, viewName } from '../../lib/pnl/access';
import { setAlertStatus } from '../../lib/pnl/actions';
import { formatK } from '../../lib/pnl/format';
import { usePnl } from '../../state/pnlStore';
import type { AlertStatus } from '../../types/pnl';
import { CommandBar } from '../CommandBar';
import type { OpenContract } from '../contracts/ContractForm';
import { EmptyState } from '../EmptyState';
import { Pick, useParts } from '../pnl/parts';
import { Card, PageHeader } from '../ui';

const STATUS = (['Open', 'In progress', 'Closed'] as AlertStatus[]).map((k) => ({ key: k, label: k }));

export function Alerts({ onOpen }: { onOpen: OpenContract }) {
  const s = useParts();
  const { data, role, update } = usePnl();
  const alerts = allAlerts(data, role);
  return (
    <>
      <CommandBar shareLabel="Overrun alerts" />
      <PageHeader title="Overrun alerts" count={`Drift caught within the month · ${alerts.filter((a) => a.status !== 'Closed').length} open`} />
      <Card>
        {alerts.length === 0 ? <EmptyState icon={BellRing} tone="good" title="No alerts">Margin and working capital are on plan.</EmptyState> : (
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>Contract</th><th>Alert</th><th className="n">Amount</th><th>What to do</th><th>Owner</th><th>Status</th></tr></thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.key}>
                    <td><Link onClick={() => onOpen(a.contract.id, { tab: a.kind === 'margin' ? 'pnl' : 'billing', view: a.view })}>{a.view === 'all' ? a.contract.id : a.view}</Link><p className={s.muted}>{viewName(data, a.contract, a.view)}</p></td>
                    <td><b>{a.title}</b></td><td className="n">{formatK(a.amount)}</td><td style={{ minWidth: 320 }}>{a.text}</td><td>{a.owner}</td>
                    <td><Pick label={`Status of ${a.title}, ${a.contract.id}`} width={140} value={a.status} options={STATUS} onChange={(v) => update((d) => setAlertStatus(d, a.key, v))} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={s.muted} style={{ marginTop: 12 }}>Two alerts, as agreed: the margin alert names the cost driver that went up; the working capital alert says how much more is needed.</p>
      </Card>
    </>
  );
}
