import { Tab, TabList, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { HEADING_FONT } from '../../design/type';
import type { View } from '../../lib/pnl/calc';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import type { DeliveryTab } from '../contracts/ContractForm';
import { Pick, useParts } from '../pnl/parts';
import { BillingTab } from './BillingTab';
import { ContractDashboard } from './ContractDashboard';
import { ManpowerTab } from './ManpowerTab';
import { PnlTab } from './PnlTab';

const useStyles = makeStyles({
  // Light grey like the dashboard panels, so the white cards stand out. It reaches a little past the text above.
  panel: { margin: '0 -12px -12px', padding: '14px 12px 12px', borderRadius: '16px', backgroundColor: 'var(--panel-bg)', minWidth: 0 },
// The contract or sub-job on show is the title of the tab, with an arrow to switch
  pickTitle: {
    display: 'contents',
    '& .fui-Dropdown.fui-Dropdown': { width: 'auto !important', minWidth: 0, maxWidth: '100%', minHeight: '34px', border: 'none', borderRadius: '8px', backgroundColor: 'transparent', '::after': { display: 'none' }, ':hover': { backgroundColor: tokens.colorNeutralBackground4 }, ':focus-within': { outline: `2px solid ${tokens.colorStrokeFocus2}` } },
    '& .fui-Dropdown .fui-Dropdown__button.fui-Dropdown__button.fui-Dropdown__button': { fontFamily: HEADING_FONT, fontSize: '18px', lineHeight: '26px', fontWeight: tokens.fontWeightSemibold, color: tokens.colorNeutralForeground1, padding: '0 8px', columnGap: '8px', whiteSpace: 'nowrap' },
    '& .fui-Dropdown__expandIcon': { color: tokens.colorBrandForeground1 },
  },
  // Nothing to switch to: no arrow
  only: { '& .fui-Dropdown__expandIcon.fui-Dropdown__expandIcon': { display: 'none' }, '& .fui-Dropdown.fui-Dropdown:hover': { backgroundColor: 'transparent' }, '& .fui-Dropdown__button.fui-Dropdown__button': { cursor: 'default' } },
  // Light chips, in the colours of the dashboard filters
  tabs: {
    gap: '8px', flexWrap: 'wrap',
    '& .fui-Tab.fui-Tab': { padding: '6px 16px', minHeight: '34px', boxSizing: 'border-box', backgroundColor: tokens.colorNeutralBackground3, border: '1px solid transparent' },
    '& .fui-Tab.fui-Tab:hover': { backgroundColor: tokens.colorNeutralBackground4 },
    '& .fui-Tab.fui-Tab[aria-selected="true"]': { backgroundColor: tokens.colorBrandBackground2, border: `1px solid ${tokens.colorBrandStroke2Contrast}` },
    '& .fui-Tab[aria-selected="true"] .fui-Tab__content': { color: tokens.colorBrandForeground2 },
  },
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
  // The Dashboard tab has its own grey panel, and its picker sits in a white card
  const props: TabProps = { contract: c, view, picker: tab === 'dashboard' ? picker : <span className={mergeClasses(s.pickTitle, views.length < 2 && s.only)}>{picker}</span> };
  return (
    <div className={p.stack}>
      <TabList appearance="filled-circular" className={s.tabs} selectedValue={tab} onTabSelect={(_, d) => onTab(d.value as DeliveryTab)}>{TABS.map((t) => <Tab key={t.key} value={t.key}>{t.label}</Tab>)}</TabList>
      <div className={tab === 'dashboard' ? undefined : s.panel}>
      {tab === 'pnl' ? <PnlTab key={view} {...props} /> : tab === 'billing' ? <BillingTab {...props} /> : tab === 'manpower' ? <ManpowerTab {...props} /> : <ContractDashboard {...props} />}
      </div>
    </div>
  );
}
