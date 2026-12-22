import { Kind } from '../pnl/parts';
import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
  strip: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(max-content, 1fr)', gap: '14px', overflowX: 'auto', padding: '11px 12px 2px 2px' },
  chip: {
    position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '46px', padding: '2px 10px 0', borderRadius: '10px', border: `1px dashed ${tokens.colorNeutralStroke1}`, backgroundColor: tokens.colorNeutralBackground1, color: 'inherit', font: 'inherit', fontSize: '13px', cursor: 'pointer',
    transitionProperty: 'box-shadow, background-color', transitionDuration: '150ms',
    ':hover': { boxShadow: tokens.shadow4 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
  },
  posted: { borderTopStyle: 'solid', borderRightStyle: 'solid', borderBottomStyle: 'solid', borderLeftStyle: 'solid', backgroundColor: tokens.colorNeutralBackground3 },
  // A month still at budget: a yellow dashed border
  budget: { border: '1px dashed var(--budget-line)' },
  chipOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2, ':hover': { backgroundColor: tokens.colorBrandBackground2 } },
  when: { fontSize: '12px', lineHeight: '16px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap' },
  kind: { fontSize: '10px', lineHeight: '13px', color: tokens.colorNeutralForeground3, whiteSpace: 'nowrap' },
  // Cuts into the top right corner
  badge: { position: 'absolute', right: '-9px', top: '-9px', display: 'inline-flex', alignItems: 'center', gap: '3px', height: '17px', padding: '0 6px', boxSizing: 'border-box', borderRadius: '999px', backgroundColor: 'var(--delta-up)', fontSize: '10px', lineHeight: '17px', fontWeight: tokens.fontWeightSemibold, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: tokens.colorStatusSuccessForeground1 },
  arrow: { fontSize: '7px' },
  plan: { backgroundColor: tokens.colorNeutralStroke2, color: tokens.colorNeutralForeground2 },
  bad: { backgroundColor: 'var(--delta-down)', color: tokens.colorStatusDangerForeground1 },
});

export interface MonthCard {
  name: string;
  /** Budget, Forecast or Actual */
  kind: string;
  /** The figure in the corner: green, red, or grey while nobody has changed the plan */
  badge: string;
  tone: 'good' | 'bad' | 'plan';
  arrow?: '▲' | '▼';
  /** What the card says when you point at it */
  about: string;
}

/** One card a month. Posted months are grey with a solid border. */
export function MonthStrip({ cards, posted, value, onChange }: { cards: MonthCard[]; posted: number; value: number; onChange: (m: number) => void }) {
  const s = useStyles();
  return (
    <div className={s.strip} role="tablist" aria-label="Months">
      {cards.map((c, m) => (
        <button key={c.name} type="button" role="tab" aria-selected={m === value} title={`${c.kind}: ${c.about}`} aria-label={`${c.name}, ${c.kind}, ${c.about}`} className={mergeClasses(s.chip, m < posted && s.posted, c.kind === 'Budget' && s.budget, m === value && s.chipOn)} onClick={() => onChange(m)}>
          <span className={s.when}>{c.name}</span>
          <span className={s.kind}><Kind kind={c.kind} /></span>
          <span className={mergeClasses(s.badge, c.tone === 'plan' && s.plan, c.tone === 'bad' && s.bad)}>{c.arrow && <span className={s.arrow}>{c.arrow}</span>}{c.badge}</span>
        </button>
      ))}
    </div>
  );
}
