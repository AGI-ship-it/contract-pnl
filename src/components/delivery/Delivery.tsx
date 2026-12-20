import { Tab, TabList, makeStyles, tokens } from '@fluentui/react-components';
import type { View } from '../../lib/pnl/calc';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import type { DeliveryTab } from '../contracts/ContractForm';
import { Notice, Pick, useParts } from '../pnl/parts';
import { BillingTab } from './BillingTab';
import { ContractDashboard } from './ContractDashboard';
import { ManpowerTab } from './ManpowerTab';
import { PnlTab } from './PnlTab';

const useStyles = makeStyles({
  tabs: { borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
});
const TABS: { key: DeliveryTab; label: string }[] = [{ key: 'pnl', label: 'P&L' }, { key: 'billing', label: 'Billing and cash' }, { key: 'manpower', label: 'Manpower' }, { key: 'dashboard', label: 'Dashboard' }];

export interface TabProps { contract: Contract; view: View; picker: React.ReactElement }

/** Stage 3: the monthly P&L and everything around it. */
export function Delivery({ contract: c, views, view, onView, tab, onTab }: { contract: Contract; views: View[]; view: View; onView: (v: View) => void; tab: DeliveryTab; onTab: (t: DeliveryTab) => void }) {
  const s = useStyles();
  const p = useParts();
  const { data } = usePnl();
  const service = (id: string) => data.subJobs.find((j) => j.id === id)?.service;
  const picker = <Pick label="Show P&L for" width={340} value={view} disabled={views.length < 2} onChange={onView} options={views.map((v) => ({ key: v, label: v === 'all' ? `${c.id} parent contract (all sub-jobs)` : `${v} ${service(v)}` }))} />;
  const props: TabProps = { contract: c, view, picker };
  return (
    <div className={p.stack}>
      {c.status === 'Completed' && <Notice>The contract is completed. These are the final numbers.</Notice>}
      <TabList className={s.tabs} selectedValue={tab} onTabSelect={(_, d) => onTab(d.value as DeliveryTab)}>{TABS.map((t) => <Tab key={t.key} value={t.key}>{t.label}</Tab>)}</TabList>
      {tab === 'pnl' ? <PnlTab key={view} {...props} /> : tab === 'billing' ? <BillingTab {...props} /> : tab === 'manpower' ? <ManpowerTab {...props} /> : <ContractDashboard {...props} />}
    </div>
  );
}
