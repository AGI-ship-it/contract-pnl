import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { round1, THOUSAND } from '../../lib/pnl/format';
import { useNotify } from '../../lib/toast';

const useStyles = makeStyles({
  wrap: {
    position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '2px', height: '30px', padding: '0 8px', boxSizing: 'border-box', borderRadius: '6px',
    // No border: the lightest design-system purple (Purple 50) marks a cell you can type in; hover deepens it to Purple 100
    border: 'none', backgroundColor: tokens.colorBrandBackground2, color: tokens.colorNeutralForeground1,
    ':hover': { backgroundColor: tokens.colorBrandBackground2Hover }, ':focus-within': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '-1px', backgroundColor: tokens.colorNeutralBackground1 },
  },
  // A cell in a sheet: white with grid lines, a green border and a corner square when picked, as in Excel
  plain: {
    border: 'none', borderRadius: 0, width: '100%', height: '34px', backgroundColor: 'transparent', color: tokens.colorBrandForeground1, fontWeight: tokens.fontWeightSemibold,
    ':hover': { border: 'none', backgroundColor: 'transparent' }, ':hover:not(:focus-within)': { boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke1Hover}` },
    ':focus-within': { outline: 'none', backgroundColor: tokens.colorNeutralBackground1, boxShadow: 'inset 0 0 0 2px var(--excel)', zIndex: 1 },
    ':focus-within::after': { content: '""', position: 'absolute', right: '-3px', bottom: '-3px', width: '6px', height: '6px', backgroundColor: 'var(--excel)', border: `1px solid ${tokens.colorNeutralBackground1}` },
  },
  // Typed by hand: a small mark in the top corner
  typed: { '::before': { content: '""', position: 'absolute', top: 0, right: 0, width: 0, height: 0, borderTop: `7px solid ${tokens.colorBrandForeground1}`, borderLeft: '7px solid transparent' } },
  changed: { fontWeight: tokens.fontWeightBold },
  input: { width: '100%', minWidth: 0, padding: 0, border: 'none', outline: 'none', backgroundColor: 'transparent', color: 'inherit', font: 'inherit', fontVariantNumeric: 'tabular-nums', textAlign: 'left', cursor: 'ew-resize', ':focus': { cursor: 'text' } },
  unit: { fontSize: '11px', color: tokens.colorNeutralForeground3 },
  tip: { position: 'absolute', bottom: 'calc(100% + 6px)', right: 0, zIndex: 5, padding: '4px 8px', borderRadius: '6px', backgroundColor: tokens.colorNeutralBackgroundInverted, color: tokens.colorNeutralForegroundInverted, fontSize: '12px', whiteSpace: 'nowrap', pointerEvents: 'none' },
});

const stepOf = (v: number) => (v >= 1000 ? 5 : v >= 100 ? 1 : 0.5);
const PAUSE = 500;

/** A forecast amount. Click to type, drag left or right to change it (Shift ×10, Alt ×0.1), or use the arrow keys. */
export function NumberField({ value, onCommit, label, width = 92, plain, changed }: {
  value: number; onCommit: (v: number) => void; label: string; width?: number;
  /** Fills a grid cell */
  plain?: boolean;
  /** Typed by a user, not the run rate */
  changed?: boolean;
}) {
  const s = useStyles();
  const notify = useNotify();
  const shown = round1(value);
  const [text, setText] = useState<string | null>(null);
  const [delta, setDelta] = useState<number | null>(null);
  const drag = useRef<{ x: number; from: number; now: number; moved: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = (raw: string | null) => {
    clearTimeout(timer.current);
    setText(null);
    if (raw === null) return;
    const v = raw.trim() === '' ? NaN : Number(raw.replace(/,/g, ''));
    if (!(v >= 0)) { notify(`Type an amount of 0 or more, in ${THOUSAND}.`, undefined, { intent: 'warning' }); return; }
    if (round1(v) !== shown) onCommit(round1(v));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.currentTarget.blur(); return; }
    if (e.key === 'Escape') { clearTimeout(timer.current); setText(null); return; }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const from = Number((text ?? String(shown)).replace(/,/g, '')) || 0;
    const next = String(Math.max(0, round1(from + stepOf(from) * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1) * (e.key === 'ArrowUp' ? 1 : -1))));
    setText(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(next), PAUSE);
  };

  const onPointerDown = (e: PointerEvent<HTMLInputElement>) => {
    if (e.button !== 0 || document.activeElement === e.currentTarget) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: shown, now: shown, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLInputElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    d.now = Math.max(0, round1(d.from + dx * stepOf(d.from) * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1)));
    setText(String(d.now));
    setDelta(round1(d.now - d.from));
  };
  const onPointerUp = (e: PointerEvent<HTMLInputElement>) => {
    const d = drag.current;
    drag.current = null;
    setDelta(null);
    if (!d) return;
    if (d.moved) commit(String(d.now));
    else { e.currentTarget.focus(); e.currentTarget.select(); }
  };

  return (
    <span className={mergeClasses(s.wrap, plain && s.plain, changed && s.changed, plain && changed && s.typed)} style={plain ? undefined : { width }}>
      <input className={s.input} inputMode="decimal" aria-label={label} title="Click to type, or drag left or right" value={text ?? shown.toLocaleString('en-US')}
        onChange={(e) => setText(e.target.value)} onFocus={(e) => e.currentTarget.select()} onBlur={() => commit(text)} onKeyDown={onKeyDown}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { drag.current = null; setDelta(null); setText(null); }} />
      {!plain && <span className={s.unit} aria-hidden>K</span>}
      {delta !== null && <span className={s.tip}>{text}K ({delta > 0 ? '+' : ''}{delta})</span>}
    </span>
  );
}
