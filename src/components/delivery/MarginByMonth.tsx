import { tokens } from '@fluentui/react-components';
import { OTHER_COLOR } from '../../design/chart';
import type { Pnl } from '../../lib/pnl/calc';
import { BarChart, Legend } from '../pnl/charts';

const ACTUAL = OTHER_COLOR;

/** One bar a month, with the budget as a line. Pick a bar to open the month. */
export function MarginByMonth({ p, months, onPick }: { p: Pnl; months: string[]; onPick: (m: number) => void }) {
  return (
    <div>
      <BarChart label="Margin by month against budget" categories={months} series={[{ name: 'Margin', color: ACTUAL, values: p.margin }]} budget={p.marginBudget} showValues={false} onPick={onPick}
        colorFor={(v, m) => (m < p.posted ? ACTUAL : v < p.marginBudget[m] - 0.5 ? 'var(--chart-bad)' : 'var(--chart-1)')} />
      <Legend items={[{ name: 'Actual', color: ACTUAL }, { name: 'Forecast', color: 'var(--chart-1)' }, { name: 'Forecast below budget', color: 'var(--chart-bad)' }, { name: 'Budget (line)', color: tokens.colorNeutralForeground1 }]} />
    </div>
  );
}
