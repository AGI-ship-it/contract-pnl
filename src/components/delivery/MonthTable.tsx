import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Pin, PinOff } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { formatNumber, monthAt, monthShort, sum, THOUSAND } from '../../lib/pnl/format';
import type { Contract } from '../../types/pnl';
import { NumberField } from '../pnl/NumberField';
import { KIND_ICON, cx, useParts } from '../pnl/parts';

/** Fixed, so the Total column knows where to stop */
const NAME_WIDTH = 'var(--name-w, 216px)';
const MIN_WIDTH = 56;

const useStyles = makeStyles({
  wrap: { overflow: 'auto', maxHeight: '70vh', border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: '10px' },
  grid: {
    borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%',
    // A dark purple heading row with white text
    '& th': { position: 'sticky', top: 0, zIndex: 2, backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand, borderRadius: 0, verticalAlign: 'middle' },
    '& th:first-child, & th:last-child': { borderRadius: 0 },
    '& .c1': { position: 'sticky', left: 0, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1, boxSizing: 'border-box', width: NAME_WIDTH, minWidth: NAME_WIDTH, maxWidth: NAME_WIDTH },
    // A light line after Total, also when frozen months sit next to it
    '& .c2': { position: 'sticky', left: NAME_WIDTH, zIndex: 1, backgroundColor: tokens.colorNeutralBackground1, borderRight: `1px solid ${tokens.colorNeutralStroke2}` },
    '& th.c2': { borderRight: '1px solid rgba(255, 255, 255, 0.22)' },
    '& th.c1, & th.c2': { zIndex: 3, backgroundColor: tokens.colorBrandBackground },
    '& .fz': { position: 'sticky', zIndex: 1, backgroundColor: tokens.colorNeutralBackground1 },
    '& th.fz': { zIndex: 3, backgroundColor: tokens.colorBrandBackground },
    // The edge of the frozen columns (Total, or the last frozen month): a faint line, and a light shadow once months scroll under it
    '& .edge': { borderRight: `1px solid ${tokens.colorNeutralStroke2}` },
    // A thin line between every month column, as in a sheet (the frozen edge keeps its own line)
    '& .col': { borderRight: `1px solid ${tokens.colorNeutralStroke3}` },
    '& th.col': { borderRight: '1px solid rgba(255, 255, 255, 0.16)' },
    '& th.edge': { borderRight: '1px solid rgba(255, 255, 255, 0.22)' },
    '& .edge::after': {
      content: '""', position: 'absolute', top: 0, bottom: 0, right: '-13px', width: '12px', pointerEvents: 'none', opacity: 0,
      backgroundImage: 'linear-gradient(90deg, rgba(0, 0, 0, 0.09), rgba(0, 0, 0, 0.03) 45%, transparent)',
      transitionProperty: 'opacity', transitionDuration: '180ms',
    },
    '&.sx .edge::after': { opacity: 1 },
    '@media (prefers-reduced-motion: reduce)': { '& .edge::after': { transitionDuration: '0s' } },
    '& th:hover button': { opacity: 1 },
    '& .lk, & .fz.lk': { backgroundColor: 'var(--actual-bg)' },
    // Months that can be typed hold the same purple boxes as the Month and Full year views
    '& td.ed': { padding: '4px 6px', backgroundColor: tokens.colorNeutralBackground1, minWidth: '84px' },
    '& tbody tr:not(.sec):hover td.ed': { backgroundColor: tokens.colorNeutralBackground1 },
    '& td.need': { backgroundColor: tokens.colorStatusDangerBackground1, color: tokens.colorStatusDangerForeground1, fontWeight: 700 },
    '& tr.sec td': { backgroundColor: tokens.colorNeutralBackground2, color: tokens.colorNeutralForeground1, fontWeight: 600 },
    // One line headings: Jan 27 Forecast
    '& th small': { display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', marginLeft: '6px', color: 'rgba(255, 255, 255, 0.72)' },
  },
  // Drag the right edge of a heading to make the column wider or narrower, as in Excel. Double-click to reset.
  grip: {
    position: 'absolute', top: 0, right: '-3px', bottom: 0, width: '7px', cursor: 'col-resize', zIndex: 4, touchAction: 'none',
    '::after': { content: '""', position: 'absolute', top: '20%', bottom: '20%', left: '3px', width: '1px', backgroundColor: 'transparent' },
    ':hover::after': { backgroundColor: 'var(--excel)', top: 0, bottom: 0, width: '2px' },
  },
  gripOn: { '::after': { backgroundColor: 'var(--excel)', top: 0, bottom: 0, width: '2px' } },
  // Frozen months stay in view, next to the name and the total, as Freeze panes does in Excel
  pin: {
    marginLeft: '6px', width: '20px', height: '20px', padding: 0, border: 'none', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', verticalAlign: 'middle', cursor: 'pointer',
    backgroundColor: 'transparent', color: 'inherit', opacity: 0, transitionProperty: 'opacity', transitionDuration: '120ms',
    ':hover': { backgroundColor: 'rgba(255, 255, 255, 0.18)' }, ':focus-visible': { opacity: 1, outline: '2px solid #fff' },
  },
  pinOn: { opacity: 1 },
  // A tick for an actual month, a trend line for a forecast month
  kind: { alignItems: 'center' },
  emoji: { fontSize: '13px', lineHeight: 1 },
  dart: { fontSize: '16px' },
  sr: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' },
  lead: { color: tokens.colorNeutralForegroundOnBrand, fontSize: '13px' },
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
  // As in the Month view: posted is Actual, a month someone changed is Forecast, the rest is still Budget
  const kindOf = (m: number) => (m < posted ? 'Actual' : rows.some((r) => r.changed?.(m)) ? 'Forecast' : 'Budget');
  // The first section's name goes in the corner cell, next to the unit, so it needs no row of its own
  const lead = rows[0] && !rows[0].values ? rows[0] : undefined;
  const body = lead ? rows.slice(1) : rows;
  const [widths, setWidths] = useState<Record<string, number>>({});
  // Each month freezes on its own: frozen holds the frozen months, in order, so one can be unfrozen without the others
  const [picked, setFrozen] = useState<number[]>([]);
  // The posted months freeze with them and stay first, so the actuals are always in view next to what you froze
  const actuals = months.filter((m) => m < posted);
  const frozen = picked.length ? [...new Set([...actuals, ...picked])].sort((a, b) => a - b) : [];
  const forecastFrozen = picked.some((m) => m >= posted);
  const [scrolled, setScrolled] = useState(false);
  const table = useRef<HTMLTableElement>(null);
  // Frozen months move next to Total, in month order; the rest follow in their usual order
  const order = [...frozen, ...months.filter((m) => !frozen.includes(m))];
  // Each frozen month sticks where the columns before it end: measured, and set as --fz0, --fz6 … on the table
  useLayoutEffect(() => {
    const el = table.current;
    if (!el || !frozen.length) return;
    const cells = [...el.querySelectorAll<HTMLTableCellElement>('thead th')];
    // Exact widths, with fractions of a pixel, so no gap shows. Widths do not change when the table scrolls.
    const w = (i: number) => cells[i].getBoundingClientRect().width;
    let left = w(0) + w(1);
    frozen.forEach((m, i) => { el.style.setProperty(`--fz${m}`, `${left}px`); left += w(i + 2); });
  });
  const isFz = (m: number) => frozen.includes(m);
  const last = frozen.length ? frozen[frozen.length - 1] : -1;
  const fz = (m: number) => (isFz(m) ? { left: `var(--fz${m})` } : undefined);
  const fzCls = (m: number) => cx(isFz(m) && 'fz', m === last && 'edge', m !== last && 'col');
  const pin = (m: number) => {
    const actual = m < posted;
    // An actual month freezes as part of the actuals. While forecast months are frozen, the actuals stay frozen with them.
    if (actual && forecastFrozen) return null;
    const on = isFz(m);
    const what = actual ? 'the actual months' : name(m);
    return (
      <button type="button" className={mergeClasses(s.pin, on && s.pinOn)} aria-pressed={on}
        onClick={() => setFrozen((f) => (actual ? (on ? [] : [m]) : on ? f.filter((x) => x !== m) : [...f, m].sort((a, b) => a - b)))}
        aria-label={on ? `Unfreeze ${what}` : `Freeze ${what}`} title={on ? `Unfreeze ${what}` : `Freeze ${what}`}>
        {on ? <PinOff size={13} /> : <Pin size={13} />}
      </button>
    );
  };
  const [dragging, setDragging] = useState<string | null>(null);
  const drag = useRef<{ key: string; x: number; from: number } | null>(null);
  const size = (key: string | number): CSSProperties | undefined => {
    const w = widths[key];
    return w ? { width: w, minWidth: w, maxWidth: w } : undefined;
  };
  const grip = (key: string | number) => (
    <span className={mergeClasses(s.grip, dragging === String(key) && s.gripOn)} role="separator" aria-orientation="vertical" aria-label="Drag to change the column width"
      onPointerDown={(e: PointerEvent<HTMLSpanElement>) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { key: String(key), x: e.clientX, from: e.currentTarget.parentElement!.getBoundingClientRect().width }; setDragging(String(key)); }}
      onPointerMove={(e) => { const d = drag.current; if (d) setWidths((w) => ({ ...w, [d.key]: Math.max(MIN_WIDTH, Math.round(d.from + e.clientX - d.x)) })); }}
      onPointerUp={() => { drag.current = null; setDragging(null); }}
      onDoubleClick={() => setWidths((w) => { const n = { ...w }; delete n[String(key)]; return n; })} />
  );
  return (
    <div className={s.wrap} tabIndex={0} role="region" aria-label={`${label}, scrolls sideways`} onScroll={(e) => setScrolled(e.currentTarget.scrollLeft > 0)}>
      <table ref={table} className={mergeClasses(t.table, s.grid) + (scrolled ? ' sx' : '')} style={widths.name ? ({ '--name-w': `${widths.name}px` } as CSSProperties) : undefined}>
        <thead><tr><th className="c1" style={size('name')}>{lead ? <><span className={s.lead}>{lead.name}</span><small>{THOUSAND}</small></> : THOUSAND}{grip('name')}</th><th className={cx('n c2', !frozen.length && 'edge')} style={size('total')}>Total{grip('total')}</th>{order.map((m) => <th key={m} className={cx('n', fzCls(m))} style={{ ...size(m), ...fz(m) }}>{name(m)}<small className={s.kind} title={kindOf(m)}><span className={mergeClasses(s.emoji, kindOf(m) === 'Forecast' && s.dart)} aria-hidden>{KIND_ICON[kindOf(m)]}</span><span className={s.sr}>{kindOf(m)}</span></small>{pin(m)}{grip(m)}</th>)}</tr></thead>
        <tbody>{body.map((r) => {
          const v = r.values;
          if (!v) return <tr key={r.name} className="sec"><td className="c1">{r.name}</td><td colSpan={c.months + 1} /></tr>;
          const bad = (x: number) => !!r.signed && x < -0.05;
          const need = (x: number) => !!r.need && x > 0.05;
          const show = (x: number) => (r.dash && Math.abs(x) < 0.05 ? '–' : formatNumber(x));
          return (
            <tr key={r.name} className={r.cls}>
              <td className={cx('c1', r.indent && 'ind')}>{r.sign && <span className={s.sign} aria-hidden>{r.sign}</span>}<span className={r.sign ? s.name : undefined}>{r.name}{r.hint && <small className={s.hint}>{r.hint}</small>}</span></td>
              <td className={cx('n c2', !frozen.length && 'edge', !r.running && bad(sum(v)) && 'bad', need(sum(v)) && 'need')}><b>{r.running ? '' : show(sum(v))}</b></td>
              {order.map((m) => r.onEdit && m >= posted
                ? <td key={m} className={cx('ed', fzCls(m))} style={fz(m)}><NumberField width={84} value={v[m]} changed={r.changed?.(m)} label={`${r.name}, ${name(m)}`} onCommit={(x) => r.onEdit!(m, x)} /></td>
                : <td key={m} className={cx('n', fzCls(m), m < posted && 'lk', bad(v[m]) && 'bad', need(v[m]) && 'need')} style={fz(m)}>{show(v[m])}</td>)}
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
