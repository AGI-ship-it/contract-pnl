import { Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
  info: {
    position: 'absolute', top: '6px', right: '6px', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    padding: 0, border: 'none', borderRadius: '50%', backgroundColor: 'transparent', color: tokens.colorNeutralForeground3, cursor: 'help',
    ':hover': { color: tokens.colorBrandForeground1, backgroundColor: tokens.colorBrandBackground2 }, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '1px' },
  },
  inline: { position: 'static', flexShrink: 0 },
  tip: { display: 'block', maxWidth: '260px', fontSize: '12px', lineHeight: '17px' },
});

/** A small ⓘ in a tile's top right corner, or `inline` after a chart title: hover or focus it to see what the figure is. */
export function InfoTip({ label, inline, children }: { label: string; inline?: boolean; children: ReactNode }) {
  const s = useStyles();
  return (
    <Tooltip content={<span className={s.tip}>{children}</span>} relationship="description" withArrow positioning={inline ? 'above' : 'above-end'}>
      <button type="button" className={mergeClasses(s.info, inline && s.inline)} aria-label={`About ${label}`}><Info size={14} /></button>
    </Tooltip>
  );
}
