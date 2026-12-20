import { Input, makeStyles, mergeClasses, Popover, PopoverSurface, PopoverTrigger, tokens, type InputProps } from '@fluentui/react-components';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { ds } from '../design/colors';

const NAVY = ds.neutral1000;
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const useStyles = makeStyles({
  input: { cursor: 'pointer', '& input': { cursor: 'pointer' } },
  icon: { color: tokens.colorNeutralForeground3, display: 'inline-flex' },
  surface: { padding: '14px', borderRadius: '12px', width: '272px', boxSizing: 'border-box' },
  head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' },
  month: { fontSize: '14px', fontWeight: 600, color: tokens.colorNeutralForeground1 },
  nav: {
    width: '28px', height: '28px', borderRadius: '8px', border: 'none', background: 'none', cursor: 'pointer', color: tokens.colorNeutralForeground2,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', ':hover': { backgroundColor: ds.magenta50, color: tokens.colorNeutralForeground1 },
  },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', textAlign: 'center' },
  dow: { fontSize: '11px', fontWeight: 600, color: tokens.colorNeutralForeground3, padding: '4px 0' },
  day: {
    height: '32px', borderRadius: '8px', border: '1px solid transparent', background: 'none', cursor: 'pointer', font: 'inherit', fontSize: '13px', color: tokens.colorNeutralForeground1,
    ':hover': { backgroundColor: ds.magenta50 },
    ':focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: '1px' },
  },
  out: { color: tokens.colorNeutralForeground3 },
  today: { border: `1px solid ${NAVY}`, fontWeight: 600 },
  selected: { backgroundColor: tokens.colorBrandForeground2, color: tokens.colorNeutralBackground1, fontWeight: 600, ':hover': { backgroundColor: ds.purple1000 } },
  foot: { display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: `1px solid ${tokens.colorNeutralStroke3}` },
  link: { border: 'none', background: 'none', cursor: 'pointer', font: 'inherit', fontSize: '13px', fontWeight: 600, color: tokens.colorNeutralForeground1, padding: '2px 4px', borderRadius: '4px', ':hover': { textDecoration: 'underline' } },
});

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : null);
const show = (v: string) => { const d = parse(v); return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : ''; };

interface Props {
  /** yyyy-mm-dd, or '' for none */
  value: string;
  onChange: (value: string) => void;
  appearance?: InputProps['appearance'];
  className?: string;
  'aria-label'?: string;
}

/** Date field with a calendar in the app's navy, in place of the browser's own picker. */
export function DateInput({ value, onChange, appearance, className, 'aria-label': ariaLabel }: Props) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const sel = parse(value);
  const [view, setView] = useState(() => { const d = sel ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const todayIso = iso(new Date());

  // Six weeks starting on the Monday on or before the 1st
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });

  const pick = (v: string) => { onChange(v); setOpen(false); };
  const shift = (m: number) => setView(new Date(view.getFullYear(), view.getMonth() + m, 1));

  return (
    <Popover open={open} onOpenChange={(_, d) => { setOpen(d.open); if (d.open) { const b = sel ?? new Date(); setView(new Date(b.getFullYear(), b.getMonth(), 1)); } }} positioning="below-start" trapFocus>
      <PopoverTrigger disableButtonEnhancement>
        <Input
          readOnly
          appearance={appearance}
          className={mergeClasses(s.input, className)}
          value={show(value)}
          placeholder="dd/mm/yyyy"
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          contentAfter={<span className={s.icon}><CalendarDays size={16} /></span>}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }}
        />
      </PopoverTrigger>
      <PopoverSurface className={s.surface} aria-label="Choose a date">
        <div className={s.head}>
          <button type="button" className={s.nav} aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft size={16} /></button>
          <span className={s.month} aria-live="polite">{MONTHS[view.getMonth()]} {view.getFullYear()}</span>
          <button type="button" className={s.nav} aria-label="Next month" onClick={() => shift(1)}><ChevronRight size={16} /></button>
        </div>
        <div className={s.grid} role="grid">
          {DAYS.map((d, i) => <span key={i} className={s.dow} aria-hidden>{d}</span>)}
          {cells.map((d) => {
            const v = iso(d);
            return (
              <button
                key={v}
                type="button"
                className={mergeClasses(s.day, d.getMonth() !== view.getMonth() && s.out, v === todayIso && s.today, v === value && s.selected)}
                aria-label={d.toDateString()}
                aria-pressed={v === value}
                onClick={() => pick(v)}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
        <div className={s.foot}>
          <button type="button" className={s.link} onClick={() => pick('')}>Clear</button>
          <button type="button" className={s.link} onClick={() => pick(todayIso)}>Today</button>
        </div>
      </PopoverSurface>
    </Popover>
  );
}
