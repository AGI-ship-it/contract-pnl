import { Button, CounterBadge, Popover, PopoverSurface, PopoverTrigger, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { TriangleAlert } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { useParts } from './parts';

const useStyles = makeStyles({
  plain: { color: tokens.colorNeutralForeground1 },
  keyBad: { '&.fui-Button, &.fui-Button:hover, &.fui-Button:hover:active': { backgroundColor: tokens.colorStatusDangerBackground1, border: `1px solid ${tokens.colorStatusDangerBorder1}` }, '& .fui-Button__icon': { color: tokens.colorStatusDangerForeground1 } },
  keyWarn: { '&.fui-Button, &.fui-Button:hover, &.fui-Button:hover:active': { backgroundColor: tokens.colorStatusWarningBackground1, border: `1px solid ${tokens.colorStatusWarningBorder1}` }, '& .fui-Button__icon': { color: tokens.colorStatusWarningForeground1 } },
  figures: { width: 'min(460px, calc(100vw - 48px))', maxHeight: 'min(70vh, 640px)', boxSizing: 'border-box', overflowY: 'auto', padding: '4px 20px' },
  figure: { display: 'flex', flexDirection: 'column', gap: '6px', padding: '14px 0', '& + &': { borderTop: `1px solid ${tokens.colorNeutralStroke2}` } },
  figureTop: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', lineHeight: '20px', '& > :nth-last-child(1)': { marginLeft: 'auto' } },
  figureLabel: { fontWeight: tokens.fontWeightBold },
  figureValue: { display: 'inline-flex', alignItems: 'baseline', gap: '6px', whiteSpace: 'nowrap', color: tokens.colorNeutralForeground3, '& b': { fontSize: '15px', fontVariantNumeric: 'tabular-nums' } },
  count: { position: 'relative', display: 'inline-flex', '& > .fui-CounterBadge': { position: 'absolute', top: '-5px', right: '-5px', pointerEvents: 'none' } },
});

export interface KeyFigure {
  label: string; value: string; sub?: string; tone?: 'good' | 'warn' | 'bad';
  /** Says in words what the colour says */
  status?: string;
  info?: ReactNode;
  /** A button next to the figure. Call close first when it opens something else. */
  action?: (close: () => void) => ReactNode;
}

/** The key figures of a tab behind one icon button: red or amber with a count when something needs attention. */
export function KeyFigures({ title, icon, summary, flagged, items }: { title: string; icon: ReactElement; /** Shown when you point at the icon */ summary: string; /** What the count means, for one and for more */ flagged: [string, string]; items: KeyFigure[] }) {
  const s = useStyles();
  const t = useParts();
  const [open, setOpen] = useState(false);
  const flags = items.filter((f) => f.tone === 'bad' || f.tone === 'warn');
  const bad = flags.some((f) => f.tone === 'bad');
  const name = `${title}: ${summary}${flags.length ? `, ${flags.length} ${flagged[flags.length === 1 ? 0 : 1]}` : ''}`;
  return (
    <span className={s.count}>
      <Popover withArrow trapFocus open={open} onOpenChange={(_, d) => setOpen(d.open)} positioning={{ position: 'below', align: 'end', fallbackPositions: ['below'] }}>
        <PopoverTrigger disableButtonEnhancement>
          <Tooltip content={name} relationship="label">
            <Button className={mergeClasses(flags.length > 0 && (bad ? s.keyBad : s.keyWarn))} icon={icon} />
          </Tooltip>
        </PopoverTrigger>
        <PopoverSurface className={s.figures} aria-label={title}>
          {items.map((f) => (
            <div key={f.label} role="group" aria-label={f.status ? `${f.label}: ${f.status}` : f.label} className={s.figure}>
              <div className={s.figureTop}>
                {(f.tone === 'bad' || f.tone === 'warn') && <TriangleAlert size={15} className={t[f.tone]} aria-hidden />}
                <span className={s.figureLabel}>{f.label}</span>{f.action?.(() => setOpen(false))}<span className={s.figureValue}><b className={f.tone ? t[f.tone] : s.plain}>{f.value}</b>{f.sub}</span>
              </div>
              {f.info && <p className={t.muted}>{f.info}</p>}
            </div>
          ))}
        </PopoverSurface>
      </Popover>
      {flags.length > 0 && <CounterBadge size="small" count={flags.length} color="danger" />}
    </span>
  );
}
