import { tokens } from '@fluentui/react-components';
import { OTHER_COLOR } from '../../design/chart';
import { formatK } from '../../lib/pnl/format';
import { BarChart, Legend } from '../pnl/charts';

const BELOW_ZERO = OTHER_COLOR;

/** Cash built up by month, against the approved working capital. "Cash by month" has the same figures as a table. */
export function CashChart({ values, cap, posted, months }: { values: number[]; cap: number; posted: number; months: string[] }) {
  return (
    <div>
      <BarChart label={`Cash position by month. Lowest ${formatK(Math.min(...values))}, injection cap ${formatK(cap)}`} height={230} categories={months} series={[{ name: 'Cash position', color: BELOW_ZERO, values }]} showValues={false} fadeFrom={posted}
        target={{ name: 'Injection cap', value: -cap }} colorFor={(v) => (v < -cap ? 'var(--chart-bad)' : v < 0 ? BELOW_ZERO : 'var(--chart-good)')} />
      <Legend items={[{ name: 'Positive', color: 'var(--chart-good)' }, { name: 'Below zero', color: BELOW_ZERO }, { name: 'Below the cap', color: 'var(--chart-bad)' }, { name: `Injection cap ${formatK(cap)}`, color: tokens.colorNeutralForeground3, dashed: true }]} />
    </div>
  );
}
