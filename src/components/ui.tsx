/** Shared presentational pieces for the list and record pages. */
import { Caption1, Text, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { KeyboardEvent, ReactNode } from 'react';
import { ds } from '../design/colors';
import { HEADING_FONT } from '../design/type';

export type Tone = 'good' | 'warn' | 'bad' | 'neutral' | 'info' | 'brand';

const TONE: Record<Tone, { bg: string; fg: string }> = {
  good: { bg: tokens.colorStatusSuccessBackground1, fg: tokens.colorStatusSuccessForeground1 },
  warn: { bg: tokens.colorStatusWarningBackground1, fg: tokens.colorStatusWarningForeground1 },
  // Soft pink, a step stronger than the row tint so red chips stay visible on highlighted rows
  bad: { bg: tokens.colorStatusDangerBackground1, fg: tokens.colorStatusDangerForeground1 },
  info: { bg: tokens.colorBrandBackground2, fg: tokens.colorBrandForeground2 },
  neutral: { bg: tokens.colorNeutralBackground3, fg: tokens.colorNeutralForeground2 },
  brand: { bg: tokens.colorPaletteLavenderBackground2, fg: tokens.colorPaletteLavenderForeground2 },
};

const useStyles = makeStyles({
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '2px 10px',
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '20px',
    fontWeight: tokens.fontWeightSemibold,
    whiteSpace: 'nowrap',
  },
  person: { display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0, maxWidth: '100%' },
  personDot: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', flexShrink: 0,
    fontWeight: tokens.fontWeightSemibold, letterSpacing: '0.02em', lineHeight: 1,
  },
  personName: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  dot: { width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'currentColor', flexShrink: 0 },
  // IDs and figures: Inter with tabular digits (no monospace font)
  mono: { fontFamily: 'inherit', fontVariantNumeric: 'tabular-nums', fontSize: tokens.fontSizeBase200 },
  header: { display: 'flex', alignItems: 'baseline', gap: tokens.spacingHorizontalM, flexWrap: 'wrap', margin: '28px 0 16px' },
  title: { fontFamily: HEADING_FONT, fontSize: '20px', lineHeight: '28px', fontWeight: tokens.fontWeightSemibold, margin: 0, letterSpacing: '-0.01em' },
  muted: { color: tokens.colorNeutralForeground3 },
  // Same look as the tabs in Ask Varia: outlined pills, light purple when selected
  pills: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  pill: {
    flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', height: '34px', padding: '0 14px', borderRadius: '999px',
    border: `1px solid ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorNeutralForeground2, fontFamily: 'inherit', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
    transitionProperty: 'background-color, color, border-color', transitionDuration: '120ms',
    ':hover': { backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground1 },
    ':focus-visible': { outline: `2px solid ${tokens.colorBrandForeground1}`, outlineOffset: '2px' },
  },
  pillActive: { color: tokens.colorBrandForeground2, backgroundColor: tokens.colorBrandBackground2, border: `1px solid ${tokens.colorBrandStroke2Contrast}`, ':hover': { backgroundColor: tokens.colorBrandBackground2Hover, color: tokens.colorBrandForeground2 } },
  pillCount: { fontWeight: 500, color: 'inherit', opacity: 0.65 },
  card: { backgroundColor: tokens.colorNeutralBackground1, borderRadius: tokens.borderRadiusLarge, border: `1px solid ${tokens.colorNeutralStroke2}`, boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 4px 14px rgba(0,0,0,0.04)' },
  cardHead: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL} 0` },
  cardTitle: { fontSize: tokens.fontSizeBase300, fontWeight: tokens.fontWeightSemibold },
  cardBody: { padding: tokens.spacingHorizontalL },
});

export function Chip({ tone = 'neutral', dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  const s = useStyles();
  return (
    <span className={s.chip} style={{ backgroundColor: TONE[tone].bg, color: TONE[tone].fg }}>
      {dot && <span className={s.dot} aria-hidden />}
      {children}
    </span>
  );
}

/** Soft colour pairs for person avatars; each person always gets the same pair. */
const AVATAR_TONES = [
  { bg: ds.magenta50, fg: ds.teal600 },
  { bg: ds.orange50, fg: ds.orange800 },
  { bg: ds.neutral200, fg: ds.neutral800 },
  { bg: ds.purple100, fg: ds.purple600 },
  { bg: ds.magenta50, fg: ds.magenta800 },
  { bg: ds.teal200, fg: ds.teal800 },
];
const toneFor = (name: string) => AVATAR_TONES[[...name].reduce((h, c, i) => h + c.charCodeAt(0) * (i + 1), 0) % AVATAR_TONES.length];

/** Initials avatar with a soft tint and a thin ring, plus the name beside it. */
export function PersonAvatar({ name, size = 22, label, className }: { name: string; size?: number; label?: ReactNode; className?: string }) {
  const s = useStyles();
  const t = toneFor(name);
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  return (
    <span className={mergeClasses(s.person, className)} title={name}>
      <span
        className={s.personDot}
        aria-hidden
        style={{ width: size, height: size, fontSize: Math.round(size * 0.5), backgroundColor: t.bg, color: t.fg, boxShadow: `inset 0 0 0 1px ${t.fg}22` }}
      >
        {initial}
      </span>
      {label !== undefined && <span className={s.personName}>{label}</span>}
    </span>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  const s = useStyles();
  return <span className={mergeClasses(s.mono, className)}>{children}</span>;
}

export function PageHeader({ title, count, children }: { title: string; count?: string; children?: ReactNode }) {
  const s = useStyles();
  return (
    <div className={s.header}>
      <h1 className={s.title}>{title}</h1>
      {count && <Text className={s.muted}>{count}</Text>}
      {children}
    </div>
  );
}

const useToggleStyles = makeStyles({
  track: { display: 'inline-flex', padding: '3px', borderRadius: '999px', backgroundColor: tokens.colorNeutralBackground4, boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke2}` },
  option: {
    height: '26px', padding: '0 14px', border: 'none', borderRadius: '999px', backgroundColor: 'transparent', color: tokens.colorNeutralForeground2, font: 'inherit', fontSize: '13px', fontWeight: tokens.fontWeightSemibold, whiteSpace: 'nowrap', cursor: 'pointer',
    ':hover': { color: tokens.colorNeutralForeground1 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '1px' },
  },
  on: { backgroundColor: tokens.colorNeutralBackground1, color: tokens.colorBrandForeground1, boxShadow: tokens.shadow4, ':hover': { color: tokens.colorBrandForeground1 } },
});

/** Two or three views of the same thing in one track: exactly one is on. Arrow keys move between them. */
export function Toggle<K extends string>({ options, value, onChange, label }: { options: { key: K; label: string }[]; value: K; onChange: (key: K) => void; label: string }) {
  const s = useToggleStyles();
  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const next = (options.findIndex((o) => o.key === value) + by + options.length) % options.length;
    onChange(options[next].key);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <div className={s.track} role="tablist" aria-label={label} onKeyDown={step}>
      {options.map((o) => <button key={o.key} type="button" role="tab" aria-selected={o.key === value} tabIndex={o.key === value ? 0 : -1} className={mergeClasses(s.option, o.key === value && s.on)} onClick={() => onChange(o.key)}>{o.label}</button>)}
    </div>
  );
}

export function Pills<K extends string>({ options, value, onChange, label }: {
  options: { key: K; label: string; count?: number }[];
  value: K;
  onChange: (k: K) => void;
  label: string;
}) {
  const s = useStyles();
  return (
    <div className={s.pills} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          role="tab"
          aria-selected={value === o.key}
          className={mergeClasses(s.pill, value === o.key && s.pillActive)}
          onClick={() => onChange(o.key)}
        >
          {o.label}
          {o.count !== undefined && <span className={s.pillCount}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Card({ title, icon, action, children, className, bodyClassName }: {
  title?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const s = useStyles();
  return (
    <section className={mergeClasses(s.card, className)} aria-label={title}>
      {title && (
        <div className={s.cardHead}>
          {icon}
          <Text className={s.cardTitle}>{title}</Text>
          {action && <span style={{ marginLeft: 'auto' }}>{action}</span>}
        </div>
      )}
      <div className={mergeClasses(s.cardBody, bodyClassName)}>{children}</div>
    </section>
  );
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  const s = useStyles();
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: `1px solid ${tokens.colorNeutralStroke3}` }}>
      <Caption1 className={s.muted}>{label}</Caption1>
      <Caption1 style={{ textAlign: 'right', fontWeight: 600 }}>{children}</Caption1>
    </div>
  );
}

/** Table look shared by list pages: uppercase headers, roomy rows, light red hover on breached rows. */
/** Border colour for list tables: outline, row dividers and footer. */
const LIST_BORDER = tokens.colorNeutralStroke2;

export const useListTableStyles = makeStyles({
  wrap: {
    overflowX: 'auto', backgroundColor: tokens.colorNeutralBackground1, borderRadius: tokens.borderRadiusLarge, border: `1px solid ${LIST_BORDER}`,
    '& thead tr, & tbody tr': { borderBottom: `1px solid ${LIST_BORDER}` },
    '& tbody tr:last-child': { borderBottom: 'none' },
  },
  table: { minWidth: '1100px' },
  th: {
    textTransform: 'uppercase',
    fontSize: '11px',
    lineHeight: '16px',
    letterSpacing: '0.06em',
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3,
    backgroundColor: tokens.colorNeutralBackground3,
    height: '44px',
  },
  row: { height: '60px', cursor: 'pointer', ':hover': { backgroundColor: tokens.colorSubtleBackgroundHover } },
  // Breached rows stay plain; they turn the system's light red on hover.
  rowBad: { ':hover': { backgroundColor: tokens.colorStatusDangerBackground1 } },
  primary: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalM, minWidth: 0 },
  primaryText: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  name: { fontWeight: tokens.fontWeightSemibold, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  sub: { color: tokens.colorNeutralForeground3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '320px' },
  open: { display: 'inline-flex', alignItems: 'center', gap: '6px', color: tokens.colorNeutralForeground2, whiteSpace: 'nowrap' },
  footer: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`, borderTop: `1px solid ${LIST_BORDER}` },
  toolbar: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, flexWrap: 'wrap', marginBottom: tokens.spacingVerticalM },
  tools: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, marginLeft: 'auto', flexWrap: 'wrap' },
});
