/** The figures of a chart as a table ("Show tables"). Colours and order follow the chart. */
import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { formatPercent, sum } from '../../lib/pnl/format';
import { Chip } from '../ui';

const HEAD = tokens.colorNeutralBackground3;
const useStyles = makeStyles({
  wrap: { overflowX: 'auto' },
  table: {
    width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '13px', lineHeight: '18px', fontVariantNumeric: 'tabular-nums',
    '& th': { padding: '7px 6px', textAlign: 'left', fontSize: '11px', lineHeight: '16px', fontWeight: tokens.fontWeightSemibold, color: tokens.colorNeutralForeground3, backgroundColor: HEAD, whiteSpace: 'nowrap' },
    '& th:first-child': { borderRadius: '8px 0 0 8px', paddingLeft: '10px' },
    '& th:last-child': { borderRadius: '0 8px 8px 0', paddingRight: '10px' },
    '& td': { padding: '8px 6px', borderBottom: `1px solid ${tokens.colorNeutralStroke3}`, whiteSpace: 'nowrap' },
    '& td:first-child': { paddingLeft: '10px', fontWeight: tokens.fontWeightMedium },
    '& td:last-child': { paddingRight: '10px' },
    '& tbody tr:last-child td': { borderBottom: 'none' },
    '& tbody tr:hover td': { backgroundColor: tokens.colorNeutralBackground2 },
    '& .n': { textAlign: 'right' },
    '& tfoot td': { borderTop: `1px solid ${tokens.colorNeutralStroke1}`, borderBottom: 'none', fontWeight: tokens.fontWeightBold },
  },
  // Five or more columns in a small card
  tight: { fontSize: '12px', '& td, & th': { paddingLeft: '4px', paddingRight: '4px' } },
  strong: { fontWeight: tokens.fontWeightSemibold },
  none: { color: tokens.colorNeutralForeground4 },
  bad: { color: tokens.colorStatusDangerForeground1 },
  dot: { display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', marginRight: '4px' },
  // The small bar behind a figure
  barCell: { width: '55%' },
  track: { position: 'relative', height: '8px', borderRadius: '4px', backgroundColor: 'var(--chart-track)' },
  bar: {
    position: 'absolute', top: 0, bottom: 0, minWidth: '2px', borderRadius: '4px', transitionProperty: 'left, width', transitionDuration: '400ms',
    animationName: { from: { transform: 'scaleX(0)' } }, animationDuration: '700ms', animationTimingFunction: 'cubic-bezier(.2,.7,.2,1)', animationFillMode: 'backwards',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none', transitionDuration: '0ms' },
  },
  zero: { position: 'absolute', top: '-3px', bottom: '-3px', width: '1px', backgroundColor: tokens.colorNeutralForeground3 },
  mark: { position: 'absolute', top: '-3px', bottom: '-3px', width: '2px', borderRadius: '1px', backgroundColor: tokens.colorNeutralForeground1 },
});

/** Too small to show as a whole number */
const isNone = (v: number) => Math.abs(v) < 0.5;

function Meter({ value, lo, hi, color, mark, row }: { value: number; lo: number; hi: number; color: string; mark?: number; row: number }) {
  const s = useStyles();
  const at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const width = Math.abs(at(value) - at(0));
  return (
    <div className={s.track} aria-hidden>
      {width > 0.1 && <div className={s.bar} style={{ left: `${Math.min(at(value), at(0))}%`, width: `${width}%`, backgroundColor: color, transformOrigin: value < 0 ? 'right' : 'left', animationDelay: `${row * 45}ms` }} />}
      {lo < 0 && hi > 0 && <div className={s.zero} style={{ left: `${at(0)}%` }} />}
      {mark !== undefined && <div className={s.mark} style={{ left: `calc(${at(mark)}% - 1px)` }} />}
    </div>
  );
}

/** One series: a bar and its figure on each row. Several series: a column for each, with totals. */
export function BarTable({ label, categories, series, fmt, colorFor, target, addUp }: {
  label: string; categories: string[]; series: { name: string; color: string; values: number[] }[]; fmt: (v: number) => string; colorFor?: (v: number, i: number) => string; target?: { value: number; name: string };
  /** Money adds up, percentages do not */
  addUp: boolean;
}) {
  const s = useStyles();
  const one = series.length === 1;
  // Below zero is red for one measure. Across cost drivers a minus is a saving, so it stays plain.
  const figure = (v: number, key: string | number, strong?: boolean) => <td key={key} className={mergeClasses('n', strong && s.strong, one && v < 0 && s.bad, isNone(v) && s.none)}>{isNone(v) && addUp ? '–' : fmt(v)}</td>;

  if (one) {
    const [{ name, color, values }] = series;
    const lo = Math.min(0, ...values, target?.value ?? 0);
    const hi = Math.max(0, ...values, target?.value ?? 0);
    return (
      <div className={s.wrap}>
        <table className={s.table} aria-label={label}>
          <thead><tr><th>Service</th><th aria-label="Bar" /><th className="n">{name}</th></tr></thead>
          <tbody>{categories.map((c, i) => <tr key={c}><td>{c}</td><td className={s.barCell}><Meter row={i} value={values[i]} lo={lo} hi={hi} color={colorFor?.(values[i], i) ?? color} mark={target?.value} /></td>{figure(values[i], 'v', true)}</tr>)}</tbody>
          {(addUp || target) && <tfoot><tr><td>{addUp ? 'Total' : target!.name}</td><td />{addUp ? figure(sum(values), 'v') : <td className="n">{formatPercent(target!.value)}</td>}</tr></tfoot>}
        </table>
      </div>
    );
  }
  const row = (i: number) => sum(series.map((x) => x.values[i]));
  return (
    <div className={s.wrap}>
      <table className={mergeClasses(s.table, series.length > 2 && s.tight)} aria-label={label}>
        <thead><tr><th aria-label="Line" />{series.map((x) => <th key={x.name} className="n"><span className={s.dot} style={{ backgroundColor: x.color }} aria-hidden />{x.name}</th>)}<th className="n">Total</th></tr></thead>
        <tbody>{categories.map((c, i) => <tr key={c}><td>{c}</td>{series.map((x) => figure(x.values[i], x.name))}{figure(row(i), 'total', true)}</tr>)}</tbody>
        {addUp && <tfoot><tr><td>Total</td>{series.map((x) => figure(sum(x.values), x.name))}{figure(sum(categories.map((_, i) => row(i))), 'total')}</tr></tfoot>}
      </table>
    </div>
  );
}

/** A line by month: actual or forecast, with the budget as a mark on the bar. */
export function MonthTable({ label, months, posted, values, budget, fmt }: { label: string; months: string[]; posted: number; values: number[]; budget: number[] | null; fmt: (v: number) => string }) {
  const s = useStyles();
  const all = [0, ...values, ...(budget ?? [])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  return (
    <div className={s.wrap}>
      <table className={s.table} aria-label={label}>
        <thead><tr><th>Month</th><th>Status</th><th>{budget ? 'Against budget (line)' : <span aria-label="Bar" />}</th><th className="n">Actual or forecast</th>{budget && <><th className="n">Budget</th><th className="n">Difference</th></>}</tr></thead>
        <tbody>
          {months.map((m, i) => {
            const actual = i < posted;
            const gap = budget ? values[i] - budget[i] : 0;
            return (
              <tr key={m}>
                <td>{m}</td>
                <td><Chip tone={actual ? 'neutral' : 'info'}>{actual ? 'Actual' : 'Forecast'}</Chip></td>
                <td style={{ width: '45%' }}><Meter row={i} value={values[i]} lo={lo} hi={hi} color={actual ? tokens.colorNeutralForeground1 : 'var(--chart-1)'} mark={budget?.[i]} /></td>
                <td className={mergeClasses('n', s.strong)}>{fmt(values[i])}</td>
                {budget && <><td className="n">{fmt(budget[i])}</td><td className={mergeClasses('n', isNone(gap) && s.none)}>{isNone(gap) ? '–' : `${gap > 0 ? '+' : ''}${fmt(gap)}`}</td></>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
