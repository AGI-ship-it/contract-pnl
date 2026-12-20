import { Button, Caption1, CounterBadge, Text, Tooltip, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { ChevronDown, ChevronLeft, ChevronRight, Clock, Pin, PinOff } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { avatarTone, clientInitials } from '../../lib/avatar';
import { ds } from '../../design/colors';

export interface NavEntry {
  key: string;
  label: string;
  icon: ReactElement;
  count?: number;
}
export interface NavSection {
  title?: string;
  items: NavEntry[];
  /** Render above Recent and Pinned */
  top?: boolean;
}
export interface NavLink {
  key: string;
  label: string;
  sub?: string;
  /** A second line under the name, such as the stage */
  note?: string;
  /** For a contract: its client, so the badge matches the client avatar elsewhere */
  client?: string;
}

const NAVY = ds.neutral1000;

const useStyles = makeStyles({
  root: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    flexShrink: 0,
  },
  open: { width: '232px' },
  closed: { width: '56px' },
  brand: {
    cursor: 'pointer',
    boxSizing: 'border-box',
    border: 'none',
    backgroundColor: 'transparent',
    font: 'inherit',
    color: 'inherit',
    textAlign: 'left',
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    minHeight: '60px',
  },
  brandClosed: { justifyContent: 'center', paddingLeft: 0, paddingRight: 0 },
  tile: {
    width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
    background: `linear-gradient(135deg, ${ds.teal600} 0%, ${ds.teal400} 100%)`, color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: tokens.fontWeightSemibold, fontSize: '13px',
  },
  brandText: { display: 'flex', flexDirection: 'column', minWidth: 0, gap: '1px' },
  brandName: { fontWeight: tokens.fontWeightSemibold, fontSize: '14px', lineHeight: '18px', color: tokens.colorNeutralForeground1 },
  brandSub: { fontSize: '11px', lineHeight: '14px', letterSpacing: '0.04em', textTransform: 'uppercase', color: tokens.colorNeutralForeground3 },
  // Collapse control sits on the sidebar's right edge, level with the brand
  toggle: {
    position: 'absolute', top: '16px', right: '-13px', zIndex: 2,
    minWidth: '26px', width: '26px', height: '26px', padding: 0, borderRadius: '50%',
    border: `1px solid ${tokens.colorNeutralStroke1}`, boxShadow: tokens.shadow2, backgroundColor: tokens.colorNeutralBackground1,
  },
  scroll: { flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 10px 16px' },
  section: {
    textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '11px', fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground3, padding: '14px 10px 4px',
  },
  sectionRule: { height: '1px', backgroundColor: tokens.colorNeutralStroke2, margin: '8px 6px' },
  item: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    height: '32px',
    padding: '0 10px',
    border: 'none',
    borderRadius: '6px',
    background: 'none',
    color: tokens.colorNeutralForeground1,
    font: 'inherit',
    fontSize: '13px',
    textAlign: 'left',
    cursor: 'pointer',
    ':hover': { backgroundColor: tokens.colorNeutralBackground3 },
  },
  itemClosed: { justifyContent: 'center', padding: 0 },
  itemActive: {
    backgroundColor: tokens.colorNeutralStroke2,
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    ':hover': { backgroundColor: tokens.colorNeutralStroke2 },
    '::before': { content: '""', position: 'absolute', left: '0', top: '0', bottom: '0', width: '3px', borderRadius: '6px 0 0 6px', backgroundColor: NAVY },
  },
  // Recent and Pinned read as quieter group headers
  groupItem: { color: tokens.colorNeutralForeground3, fontWeight: tokens.fontWeightSemibold, ':hover': { color: tokens.colorNeutralForeground3 } },
  icon: { display: 'inline-flex', flexShrink: 0, '& svg': { width: '16px', height: '16px' } },
  label: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  subItem: { height: '30px', paddingLeft: '10px', fontSize: '12px' },
  twoLines: { height: '42px', lineHeight: '16px' },
  linkNote: { display: 'block', fontSize: '11px', lineHeight: '14px', color: tokens.colorNeutralForeground3 },
  pinDot: {
    width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0, backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground2,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: tokens.fontWeightSemibold,
  },
  subRow: { position: 'relative', display: 'flex', alignItems: 'center', '& > button:first-child': { flex: 1, minWidth: 0, paddingRight: '30px' } },
  unpin: {
    position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', width: '24px', height: '24px', padding: 0, border: 'none', borderRadius: '6px',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', color: tokens.colorBrandForeground1, cursor: 'pointer',
    '& svg': { width: '13px', height: '13px' }, '& .vwo-pinoff': { display: 'none' },
    ':hover': { backgroundColor: tokens.colorNeutralStroke2, color: tokens.colorNeutralForeground1 }, ':hover .vwo-pin': { display: 'none' }, ':hover .vwo-pinoff': { display: 'inline' },
    ':focus-visible': { outline: `2px solid ${tokens.colorBrandForeground1}` },
  },
  chev: { color: tokens.colorNeutralForeground3, width: '14px', height: '14px' },
  muted: { color: tokens.colorNeutralForeground3 },
});

interface Props {
  open: boolean;
  onToggle: () => void;
  sections: NavSection[];
  active: string;
  onSelect: (key: string) => void;
  recent: NavLink[];
  pinned: NavLink[];
  /** Remove a record from Pinned */
  onUnpin?: (key: string) => void;
  onOpenLink: (key: string) => void;
  /** Hide the collapse control (used inside the mobile overlay). */
  hideToggle?: boolean;
  onHome: () => void;
}

export function Sidebar({ open, onToggle, sections, active, onSelect, recent, pinned, onUnpin, onOpenLink, hideToggle, onHome }: Props) {
  const s = useStyles();
  const [recentOpen, setRecentOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(true);

  const item = (e: NavEntry) => {
    const isActive = active === e.key;
    const btn = (
      <button
        key={e.key}
        className={mergeClasses(s.item, !open && s.itemClosed, isActive && s.itemActive)}
        aria-current={isActive ? 'page' : undefined}
        aria-label={open ? undefined : e.label}
        onClick={() => onSelect(e.key)}
      >
        <span className={s.icon}>{e.icon}</span>
        {open && <span className={s.label}>{e.label}</span>}
        {open && e.count !== undefined && e.count > 0 && <CounterBadge count={e.count} size="small" appearance="ghost" color="informative" />}
      </button>
    );
    return open ? btn : <Tooltip key={e.key} content={e.label} relationship="label" positioning="after">{btn}</Tooltip>;
  };

  const group = (label: string, icon: ReactElement, links: NavLink[], expanded: boolean, setExpanded: (v: boolean) => void, empty: string) =>
    open && (
      <>
        <button className={mergeClasses(s.item, s.groupItem)} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <span className={s.icon}>{icon}</span>
          <span className={s.label}>{label}</span>
          {expanded ? <ChevronDown className={s.chev} /> : <ChevronRight className={s.chev} />}
        </button>
        {expanded && (links.length === 0
          ? <Caption1 className={s.muted} style={{ display: 'block', padding: '2px 0 6px 36px', fontSize: '12px' }}>{empty}</Caption1>
          : links.map((l) => (
            <div key={l.key} className={s.subRow}>
              <button className={mergeClasses(s.item, s.subItem, !!l.note && s.twoLines)} onClick={() => onOpenLink(l.key)} title={l.sub ?? l.label}>
                <span className={s.pinDot} style={l.client ? avatarTone(l.client) : undefined} aria-hidden>{clientInitials(l.client ?? l.sub ?? l.label)}</span>
                <span className={s.label}>{l.label}{l.note && <span className={s.linkNote}>{l.note}</span>}</span>
              </button>
              {/* Pinned: the pin is the unpin button (shows a crossed pin on hover) */}
              {label === 'Pinned' && onUnpin && (
                <Tooltip content="Unpin" relationship="label" withArrow>
                  <button type="button" className={s.unpin} onClick={() => onUnpin(l.key)}>
                    <Pin className="vwo-pin" /><PinOff className="vwo-pinoff" />
                  </button>
                </Tooltip>
              )}
            </div>
          )))}
      </>
    );

  return (
    <nav className={mergeClasses(s.root, open ? s.open : s.closed)} aria-label="Main navigation">
      <button type="button" className={mergeClasses(s.brand, !open && s.brandClosed)} onClick={onHome} aria-label="Go to the dashboard">
        <span className={s.tile} aria-hidden>A</span>
        {open && (
          <span className={s.brandText}>
            <Text className={s.brandName}>Al Ghurair FM</Text>
            <span className={s.brandSub}>Contract P&amp;L</span>
          </span>
        )}
      </button>
      {!hideToggle && (
        <Button
          className={s.toggle}
          appearance="secondary"
          icon={open ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          aria-label={open ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={open}
          onClick={onToggle}
        />
      )}
      <div className={s.scroll}>
        {sections.filter((sec) => sec.top).map((sec, i) => (
          <div key={sec.title ?? `top-${i}`}>
            {sec.title && open && <div className={s.section}>{sec.title}</div>}
            {sec.items.map(item)}
          </div>
        ))}
        {sections.some((sec) => sec.top) && (open ? <div className={s.section}>Quick access</div> : <div className={s.sectionRule} />)}
        {group('Recent', <Clock />, recent, recentOpen, setRecentOpen, 'Records you open appear here')}
        {group('Pinned', <Pin />, pinned, pinnedOpen, setPinnedOpen, 'Nothing pinned yet.')}
        {sections.filter((sec) => !sec.top).map((sec, i) => (
          <div key={sec.title ?? i}>
            {sec.title && (open ? <div className={s.section}>{sec.title}</div> : <div className={s.sectionRule} />)}
            {sec.items.map(item)}
          </div>
        ))}
      </div>
    </nav>
  );
}
