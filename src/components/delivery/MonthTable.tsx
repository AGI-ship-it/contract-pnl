import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { formatNumber, monthAt, monthShort, sum, THOUSAND } from '../../lib/pnl/format';
import type { Contract } from '../../types/pnl';
import { NumberField } from '../pnl/NumberField';
import { cx, useParts } from '../pnl/parts';

/** Fixed, so the Total column knows where to stop */
const NAME_WIDTH = '216px';

const useStyles = makeStyles({
  wrap: { overflow: 'auto', maxHeight: '70vh', border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: '10px' },
  grid: {
    borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%',
    '& th': { position: 'sticky', top: 0, zIndex: 2, backgroundColor: tokens.colorNeutralBackground3, borderRadius: 0 },
    '& th:first-child, & th:last-child': { borderRadius: 0 },
    '& .c1': { position: 'sticky', left: 0, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1, boxSizing: 'border-box', width: NAME_WIDTH, minWidth: NAME_WIDTH, maxWidth: NAME_WIDTH },
    '& .c2': { position: 'sticky', left: NAME_WIDTH, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1, borderRight: `1px solid ${tokens.colorNeutralStroke1}` },
    '& th.c1, & th.c2': { zIndex: 3, backgroundColor: tokens.colorNeutralBackground3 },
    '& .lk': { backgroundColor: tokens.colorNeutralBackground3 },
    '& td.ed': { padding: 0, backgroundColor: tokens.colorBrandBackground2, width: '82px', minWidth: '82px' },
    '& td.need': { backgroundColor: tokens.colorStatusDangerBackground1, color: tokens.colorStatusDangerForeground1, fontWeight: 700 },
    '& tr.sec td': { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2, fontWeight: 600 },
  },
  sign: { display: 'inline-block', width: '16px', verticalAlign: 'top', color: tokens.colorNeutralForeground3 },
  name: { display: 'inline-block', maxWidth: 'calc(100% - 16px)' },
  hint: { display: 'block', fontSize: '11px', lineHeight: '15px', fontWeight: tokens.fontWeightRegular, color: tokens.colorNeutralForeground3 },
});

export interface MonthRow {
  name: string;
  /** Before the name, so the rows read as a sum */
  sign?: '+' | '−' | '=';
  /** Says in a few words what the row is */
  hint?: string;
  /** Left out for a heading */
  values?: number[];
  cls?: string;
  indent?: boolean;
  /** Builds up month after month, so it has no total */
  running?: boolean;
  /** Red below zero */
  signed?: boolean;
  /** A red cell above zero */
  need?: boolean;
  /** A dash instead of 0, for rows that are mostly empty */
  dash?: boolean;
  /** Set when the months left can be typed */
  onEdit?: (m: number, v: number) => void;
  changed?: (m: number) => boolean;
}

/** Every month side by side, like the team's Excel sheet. It scrolls sideways; the name and the total stay. */
export function MonthTable({ contract: c, label, posted, rows, }: { contract: Contract; label: string; posted: number; rows: MonthRow[]; }): ReactNode {
  const s = useStyles();
  const t = useParts();
  const months = Array.from({ length: c.months }, (_, m) => m);
  const name = (m: number) => monthShort(monthAt(c, m));
  return (
    <div className={s.wrap} tabIndex={0} role="region" aria-label={`${label}, scrolls sideways`}>
      <table className={mergeClasses(t.table, s.grid)}>
        <thead><tr><th className="c1">{THOUSAND}</th><th className="n c2">Total</th>{months.map((m) => <th key={m} className="n">{name(m)}<small>{m < posted ? 'Actual' : 'Forecast'}</small></th>)}</tr></thead>
        <tbody>{rows.map((r) => {
          const v = r.values;
          if (!v) return <tr key={r.name} className="sec"><td className="c1">{r.name}</td><td colSpan={c.months + 1} /></tr>;
          const bad = (x: number) => !!r.signed && x < -0.05;
          const need = (x: number) => !!r.need && x > 0.05;
          const show = (x: number) => (r.dash && Math.abs(x) < 0.05 ? '–' : formatNumber(x));
          return (
            <tr key={r.name} className={r.cls}>
              <td className={cx('c1', r.indent && 'ind')}>{r.sign && <span className={s.sign} aria-hidden>{r.sign}</span>}<span className={r.sign ? s.name : undefined}>{r.name}{r.hint && <small className={s.hint}>{r.hint}</small>}</span></td>
              <td className={cx('n c2', !r.running && bad(sum(v)) && 'bad', need(sum(v)) && 'need')}><b>{r.running ? '' : show(sum(v))}</b></td>
              {months.map((m) => r.onEdit && m >= posted
                ? <td key={m} className="ed"><NumberField plain value={v[m]} changed={r.changed?.(m)} label={`${r.name}, ${name(m)}`} onCommit={(x) => r.onEdit!(m, x)} /></td>
                : <td key={m} className={cx('n', m < posted && 'lk', bad(v[m]) && 'bad', need(v[m]) && 'need')}>{show(v[m])}</td>)}
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
