/** The app's charts: bars (stacked if needed) and a line with its budget. Drawn by Chart.js in `Plot`. */
import { makeStyles, tokens } from '@fluentui/react-components';
import { formatNumber, formatWholeK } from '../../lib/pnl/format';
import { BarTable, MonthTable } from './ChartTable';
import { Plot } from './Plot';

const useStyles = makeStyles({
  key: { display: 'inline-flex', alignItems: 'center', gap: '6px' },
  swatch: { width: '10px', height: '10px', borderRadius: '3px', flexShrink: 0 },
  legend: { display: 'flex', flexWrap: 'wrap', gap: '4px 14px', justifyContent: 'center', fontSize: '12px', color: tokens.colorNeutralForeground2, paddingTop: '8px' },
});

/** Whole numbers, never "−0" */
const show = (v: number, unit: string) => `${formatNumber(Math.abs(v) < 0.5 ? 0 : v)}${unit}`;

/** In tooltips, money carries the dirham sign */
const full = (v: number, unit: string) => (unit ? show(v, unit) : formatWholeK(v || 0));

const INK = tokens.colorNeutralForeground1;
const MUTED = tokens.colorNeutralForeground3;

/** Round axis steps that cover lo to hi. */
function ticks(lo: number, hi: number): number[] {
  const raw = (hi - lo || 1) / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  // Labels are whole numbers, so steps are too
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw && Number.isInteger(s)) ?? 1;
  const from = Math.floor(lo / step + 1e-9);
  const to = Math.ceil(hi / step - 1e-9);
  return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step);
}

export interface Key { name: string; color: string; dashed?: boolean; band?: boolean }
export function Legend({ items }: { items: Key[] }) {
  const s = useStyles();
  return (
    <div className={s.legend}>
      {items.map((k) => (
        <span key={k.name} className={s.key}>
          <span className={s.swatch} style={k.dashed ? { height: 0, borderRadius: 0, width: 14, borderTop: `2px dashed ${k.color}` } : { backgroundColor: k.color }} aria-hidden />
          {k.name}
        </span>
      ))}
    </div>
  );
}

export interface Series { name: string; color: string; values: number[] }

export function BarChart({ label, categories, series, unit = '', target, budget, colorFor, fadeFrom, showValues = true, onPick, asTable, height = 190 }: {
  label: string;
  categories: string[];
  series: Series[];
  unit?: '' | '%';
  /** One dashed line across the chart */
  target?: { value: number; name: string };
  /** A short line on every bar */
  budget?: number[];
  /** Colour by value, for a single series */
  colorFor?: (v: number, category: number) => string;
  /** Lighter bars from this category on, for months still to come */
  fadeFrom?: number;
  showValues?: boolean;
  onPick?: (category: number) => void;
  asTable?: boolean;
  height?: number;
}) {
  const fmt = (v: number) => show(v, unit);
  const many = series.length > 1;
  const totals = categories.map((_, c) => series.reduce((t, x) => t + x.values[c], 0));

  if (asTable) {
    return <BarTable label={label} categories={categories} series={series} fmt={fmt} colorFor={colorFor} target={target} addUp={!unit} />;
  }

  const up = categories.map((_, c) => series.reduce((t, x) => t + Math.max(0, x.values[c]), 0));
  const down = categories.map((_, c) => series.reduce((t, x) => t + Math.min(0, x.values[c]), 0));
  const lines = [target?.value ?? 0, ...(budget ?? [])];
  const extra = (c: number) => [...(many ? [`Total: ${full(totals[c], unit)}`] : []), ...(budget ? [`Budget: ${full(budget[c], unit)}`] : []), ...(target ? [`${target.name}: ${full(target.value, unit)}`] : [])];

  return (
    <Plot
      label={label} height={height} type="bar" labels={categories} fmt={fmt} full={(v) => full(v, unit)} extra={extra} onPick={onPick}
      axis={ticks(Math.min(0, ...down, ...lines), Math.max(0, ...up, ...lines))}
      marks={{ target: target?.value, budget, totals: showValues ? totals.map(fmt) : undefined }}
      sets={series.map((x) => ({ name: x.name, values: x.values, colors: x.values.map((v, c) => ({ color: colorFor ? colorFor(v, c) : x.color, faded: fadeFrom !== undefined && c >= fadeFrom })) }))}
    />
  );
}

export function LineChart({ label, months, posted, values, budget, unit = '', asTable, height = 240 }: {
  label: string;
  months: string[];
  /** Months with actuals: solid dark line, shaded */
  posted: number;
  values: number[];
  budget: number[] | null;
  unit?: '' | '%';
  asTable?: boolean;
  height?: number;
}) {
  const fmt = (v: number) => show(v, unit);

  if (asTable) {
    return <MonthTable label={label} months={months} posted={posted} values={values} budget={budget} fmt={fmt} />;
  }

  return (
    <div>
      <Plot
        label={`${label}: actual and forecast${budget ? ' against budget' : ''}`} height={height} type="line" labels={months} fmt={fmt} full={(v) => full(v, unit)}
        axis={ticks(Math.min(0, ...values, ...(budget ?? [])), Math.max(0, ...values, ...(budget ?? [])))}
        marks={{ shaded: posted }}
        sets={[
          { name: 'Actual', values: values.map((v, m) => (m < posted ? v : null)), colors: [{ color: INK }] },
          // Starts at the last actual, so the two lines join
          { name: 'Forecast', values: values.map((v, m) => (m >= posted - 1 ? v : null)), colors: [{ color: 'var(--chart-1)' }], joinAt: posted - 1 },
          ...(budget ? [{ name: 'Budget', values: budget, colors: [{ color: MUTED }], dashed: true }] : []),
        ]}
      />
      <Legend items={[
        { name: 'Actual', color: INK }, { name: 'Forecast', color: 'var(--chart-1)' },
        ...(budget ? [{ name: 'Budget', color: MUTED, dashed: true }] : []), { name: 'Months with actuals', color: 'var(--chart-track)' },
      ]} />
    </div>
  );
}
