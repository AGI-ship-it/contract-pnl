import { useParts } from '../pnl/parts';
import { CommandBar } from '../CommandBar';
import { Card, PageHeader } from '../ui';

const SOURCES = [
  ['Contract, sub-jobs, revenue split, budgets, target margin', 'D365 project contract and budget', 'Commercial team, at setup'],
  ['Actual cost by expense category', 'D365 general ledger, by job code', 'Every month, when Finance posts the actuals'],
  ['Invoiced and collected', 'D365 accounts receivable', 'Every month'],
  ['Budget headcount and cost per head', 'D365 budget', 'At setup'],
  ['Deployed headcount', 'WMS', 'Every month'],
  ['Actual cost to company per person', 'HCM payroll', 'Every month'],
  ['Forecast for coming months', 'Entered by the HOD in this tool', 'Any time'],
  ['Supplier payables (material, subcontractors)', 'D365 accounts payable', 'Every month'],
  ['Department and shared cost', 'D365 general ledger, allocated by rule', 'Every month'],
  ['Service deductions and credit notes', 'Entered by the HOD to explain the revenue gap', 'Every month'],
  ['Budget revisions', 'Requested here, recorded in D365 after approval', 'When needed'],
  ['Approvals', 'D365 workflow', 'When requested'],
];

export function DataSources() {
  const s = useParts();
  return (
    <>
      <CommandBar shareLabel="Data sources" />
      <PageHeader title="Data sources" count="Where each number in this tool comes from" />
      <Card>
        <table className={s.table}>
          <thead><tr><th>Information</th><th>Comes from</th><th>When</th></tr></thead>
          <tbody>{SOURCES.map(([what, where, when]) => <tr key={what}><td>{what}</td><td>{where}</td><td>{when}</td></tr>)}</tbody>
        </table>
      </Card>
    </>
  );
}
