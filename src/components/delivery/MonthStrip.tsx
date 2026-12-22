import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Check } from 'lucide-react';
import { KIND_ICON } from '../pnl/parts';

const DOT = 30;
const BADGE = 22;
const GAP = 6;

const useStyles = makeStyles({
  // A timeline: the margin on top, a dot on one line, the month and its kind below
  strip: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(64px, 1fr)', padding: '14px 24px 10px', borderRadius: '12px', backgroundColor: tokens.colorNeutralBackground1 },
  stop: {
    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${GAP}px`, padding: '0 0 4px', border: 'none', backgroundColor: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer',
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '2px', borderRadius: '8px' },
    ':hover .dot': { transform: 'scale(1.08)' },
    ':hover > [role=tooltip], :focus-visible > [role=tooltip]': { opacity: 1, visibility: 'visible' },
  },
  // The line runs through the dots, from one month to the next
  line: { position: 'absolute', top: `${BADGE + GAP + DOT / 2}px`, left: 0, right: 0, height: 0, borderTop: `1px dashed ${tokens.colorNeutralStroke1}` },
  lineDone: { borderTop: '1px solid var(--step-done)' },
  first: { left: '50%' },
  last: { right: '50%' },
  badge: { position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: '3px', height: `${BADGE}px`, padding: '0 8px', boxSizing: 'border-box', borderRadius: '999px', backgroundColor: 'var(--delta-up)', fontSize: '11px', lineHeight: `${BADGE}px`, fontWeight: tokens.fontWeightSemibold, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: tokens.colorStatusSuccessForeground1 },
  arrow: { fontSize: '7px' },
  plan: { backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground2 },
  bad: { backgroundColor: 'var(--delta-down)', color: tokens.colorStatusDangerForeground1 },
  dot: {
    position: 'relative', zIndex: 1, width: `${DOT}px`, height: `${DOT}px`, boxSizing: 'border-box', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', lineHeight: 1,
    backgroundColor: tokens.colorNeutralBackground1, border: `2px solid ${tokens.colorNeutralStroke1}`, transitionProperty: 'transform, box-shadow', transitionDuration: '150ms',
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' },
  },
  done: { border: 'none', backgroundImage: 'linear-gradient(135deg, #67B583, #44905F)', color: '#fff' },
  // The month you are looking at: a brand purple ring
  on: { border: `2px solid ${tokens.colorBrandStroke1}`, boxShadow: `0 0 0 4px ${tokens.colorBrandBackground2}` },
  doneOn: { boxShadow: `0 0 0 2px ${tokens.colorNeutralBackground1}, 0 0 0 4px ${tokens.colorBrandStroke1}` },
  // A month still at budget: its icon is grayed out until you pick it
  muted: { '& .icon': { filter: 'grayscale(1)', opacity: 0.45 }, '& .dot': { border: `1px dashed ${tokens.colorNeutralStroke1}` } },
  when: { fontSize: '13px', lineHeight: '17px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap' },
  // The first and last months open their tip inward, so it stays inside the box
  tipStart: { left: 0, transform: 'none' },
  tipEnd: { left: 'auto', right: 0, transform: 'none' },
  // Says Actual, Budget or Forecast when you point at a month
  tip: {
    position: 'absolute', top: 'calc(100% + 2px)', left: '50%', transform: 'translateX(-50%)', zIndex: 5, padding: '5px 9px', borderRadius: '6px', whiteSpace: 'nowrap', pointerEvents: 'none',
    backgroundColor: tokens.colorNeutralBackgroundInverted, color: tokens.colorNeutralForegroundInverted, fontSize: '12px', lineHeight: '16px', boxShadow: tokens.shadow8,
    opacity: 0, visibility: 'hidden', transitionProperty: 'opacity', transitionDuration: '120ms',
  },
});

export interface MonthCard {
  name: string;
  /** Budget, Forecast or Actual */
  kind: string;
  /** The figure on top: green, red, or grey while nobody has changed the plan */
  badge: string;
  tone: 'good' | 'bad' | 'plan';
  arrow?: '▲' | '▼';
  /** What the month says when you point at it */
  about: string;
}

/** One stop a month on a line. Posted months have a green tick, edited months a dart; a budget month shows a grayed-out money bag until you pick it. */
export function MonthStrip({ cards, posted, value, onChange }: { cards: MonthCard[]; posted: number; value: number; onChange: (m: number) => void }) {
  const s = useStyles();
  const last = cards.length - 1;
  return (
    <div className={s.strip} role="tablist" aria-label="Months">
      {cards.map((c, m) => {
        const actual = m < posted;
        return (
          <button key={c.name} type="button" role="tab" aria-selected={m === value} aria-label={`${c.name}, ${c.kind}, ${c.about}`} className={mergeClasses(s.stop, !actual && c.kind === 'Budget' && m !== value && s.muted)} onClick={() => onChange(m)}>
            <span className={mergeClasses(s.line, m < posted - 1 && s.lineDone, m === 0 && s.first, m === last && s.last)} aria-hidden />
            <span className={mergeClasses('badge', s.badge, c.tone === 'plan' && s.plan, c.tone === 'bad' && s.bad)}>{c.arrow && <span className={s.arrow}>{c.arrow}</span>}{c.badge}</span>
            <span className={mergeClasses('dot', s.dot, actual && s.done, m === value && (actual ? s.doneOn : s.on))} aria-hidden>
              {actual ? <Check size={16} strokeWidth={3} /> : <span className="icon">{KIND_ICON[c.kind]}</span>}
            </span>
            <span className={mergeClasses('when', s.when)}>{c.name}</span>
            <span className={mergeClasses(s.tip, m === 0 && s.tipStart, m === last && s.tipEnd)} role="tooltip"><b>{c.kind === 'Budget' ? (m === value ? 'Budgeting' : 'Budgeted') : c.kind === 'Forecast' ? 'Forecasting' : c.kind}</b> · {c.about}</span>
          </button>
        );
      })}
    </div>
  );
}
