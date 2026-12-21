/**
 * Empty state: what is missing, why, and the next step. One look for every empty place in the app.
 *   lg  a whole list or page        (Leads)
 *   md  a section, card or drawer   (Drafts, Due today, Varia comms)
 *   sm  one row inside a small area (search results, notifications, photos)
 * The picture is a small stack of work order cards with a Lucide icon on top, so each place only picks an icon.
 */
import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ds } from '../design/colors';
import { HEADING_FONT } from '../design/type';

export type EmptyTone = 'brand' | 'good' | 'ai';

const useStyles = makeStyles({
  root: { boxSizing: 'border-box', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', color: tokens.colorNeutralForeground3 },
  lg: { padding: '56px 24px 60px', gap: '20px' },
  md: { padding: '32px 20px', gap: '16px' },
  sm: { flexDirection: 'row', alignItems: 'flex-start', textAlign: 'left', padding: '12px', gap: '12px' },
  fill: { flexGrow: 1, justifyContent: 'center' },
  card: { backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: '14px' },

  // Picture: two cards behind, one in front
  art: { position: 'relative', flexShrink: 0, width: '132px', height: '84px' },
  artMd: { width: '112px', height: '70px' },
  back: {
    position: 'absolute', top: '14%', width: '44%', height: '76%', boxSizing: 'border-box', padding: '10px 8px', borderRadius: '10px',
    display: 'flex', flexDirection: 'column', gap: '5px', backgroundColor: tokens.colorBrandBackground2, border: `1px solid ${tokens.colorBrandStroke2Contrast}`,
    '& i': { display: 'block', height: '4px', borderRadius: '2px', backgroundColor: tokens.colorBrandStroke2Contrast },
    '& i:nth-child(1)': { width: '46%' },
    '& i:nth-child(2)': { width: '70%' },
  },
  left: { left: '4%', transform: 'rotate(-10deg)' },
  right: { right: '4%', transform: 'rotate(10deg)', alignItems: 'flex-end' },
  backGood: { backgroundColor: tokens.colorStatusSuccessBackground1, border: `1px solid ${tokens.colorStatusSuccessBorder1}`, '& i': { backgroundColor: tokens.colorStatusSuccessBorder1 } },
  backAi: { backgroundColor: ds.magenta50, border: `1px solid ${tokens.colorBrandStroke2Contrast}` },
  front: {
    position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', width: '68px', height: '80px', boxSizing: 'border-box', borderRadius: '14px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: '0 1px 2px rgba(0,0,0,0.05), 0 8px 20px rgba(48,0,79,0.10)', color: tokens.colorBrandForeground2,
  },
  frontMd: { width: '58px', height: '68px', borderRadius: '12px' },
  inkGood: { color: tokens.colorStatusSuccessForeground1 },
  inkAi: { color: tokens.colorBrandForeground1 },
  tile: {
    flexShrink: 0, width: '36px', height: '36px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2,
  },
  tileGood: { backgroundColor: tokens.colorStatusSuccessBackground1, color: tokens.colorStatusSuccessForeground1 },
  tileAi: { backgroundColor: ds.magenta50, color: tokens.colorBrandForeground1 },

  text: { display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 },
  title: { margin: 0, fontFamily: HEADING_FONT, fontWeight: 600, color: tokens.colorNeutralForeground1, textWrap: 'balance', overflowWrap: 'anywhere' },
  titleLg: { fontSize: '18px', lineHeight: '26px' },
  titleMd: { fontSize: '16px', lineHeight: '22px' },
  titleSm: { fontSize: '13px', lineHeight: '18px' },
  body: { margin: 0, maxWidth: '420px', fontSize: '13px', lineHeight: '20px', textWrap: 'pretty' },
  bodySm: { fontSize: '12px', lineHeight: '17px' },
  actions: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' },
});

export function EmptyState({ icon: Icon, title, children, actions, size = 'md', tone = 'brand', card, fill, announce }: {
  icon: LucideIcon;
  /** What is missing, in a few words */
  title: ReactNode;
  /** Why it is empty, or how to fill it: one or two short sentences */
  children?: ReactNode;
  /** The next step. One main button; a second one only when it helps */
  actions?: ReactNode;
  size?: 'lg' | 'md' | 'sm';
  tone?: EmptyTone;
  /** White card with a border, for places that have no card of their own */
  card?: boolean;
  /** Take the height that is left, next to a taller section */
  fill?: boolean;
  /** Tell screen readers when it replaces results, after a search or a filter */
  announce?: boolean;
}) {
  const s = useStyles();
  const sm = size === 'sm';
  const back = mergeClasses(s.back, tone === 'good' && s.backGood, tone === 'ai' && s.backAi);
  return (
    <div className={mergeClasses(s.root, s[size], card && s.card, fill && s.fill)} role={announce ? 'status' : undefined}>
      {sm ? (
        <span className={mergeClasses(s.tile, tone === 'good' && s.tileGood, tone === 'ai' && s.tileAi)} aria-hidden><Icon style={{ width: 18, height: 18 }} /></span>
      ) : (
        <span className={mergeClasses(s.art, size === 'md' && s.artMd)} aria-hidden>
          <span className={mergeClasses(back, s.left)}><i /><i /></span>
          <span className={mergeClasses(back, s.right)}><i /><i /></span>
          <span className={mergeClasses(s.front, size === 'md' && s.frontMd, tone === 'good' && s.inkGood, tone === 'ai' && s.inkAi)}><Icon style={{ width: size === 'lg' ? 30 : 26, height: size === 'lg' ? 30 : 26 }} strokeWidth={1.75} /></span>
        </span>
      )}
      <div className={s.text}>
        <p className={mergeClasses(s.title, size === 'lg' ? s.titleLg : sm ? s.titleSm : s.titleMd)}>{title}</p>
        {children && <p className={mergeClasses(s.body, sm && s.bodySm)}>{children}</p>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}
