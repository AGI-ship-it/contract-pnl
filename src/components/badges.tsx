import { Badge, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import {
  PhoneCall,
  MessagesSquare,
  FileText,
  Mail,
  StickyNote,
} from 'lucide-react';
import type { ReactElement } from 'react';
import type { ActivityType } from '../types/activity';
import { ds } from '../design/colors';

/** Brand-adjacent accent per M365 surface. */
export const ACTIVITY_META: Record<ActivityType, { label: string; color: string; icon: ReactElement }> = {
  'Outlook Email': { label: 'Outlook', color: ds.teal600, icon: <Mail /> },
  'Teams Call': { label: 'Teams call', color: ds.purple600, icon: <PhoneCall /> },
  'Teams Message': { label: 'Teams', color: ds.purple600, icon: <MessagesSquare /> },
  'SharePoint Doc': { label: 'SharePoint', color: ds.teal800, icon: <FileText /> },
  Note: { label: 'Note', color: ds.inkMuted, icon: <StickyNote /> },
};

const useStyles = makeStyles({
  icon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: tokens.borderRadiusCircular,
    color: '#fff',
    fontSize: '16px',
    flexShrink: 0,
  },
});

export function ActivityIcon({ type, className }: { type: ActivityType; className?: string }) {
  const s = useStyles();
  const meta = ACTIVITY_META[type];
  return (
    <span className={mergeClasses(s.icon, className)} style={{ backgroundColor: meta.color }} aria-hidden>
      {meta.icon}
    </span>
  );
}

export function ActivityTypeBadge({ type }: { type: ActivityType }) {
  const meta = ACTIVITY_META[type];
  return (
    <Badge appearance="tint" size="small" shape="rounded" icon={meta.icon} style={{ color: meta.color }}>
      {meta.label}
    </Badge>
  );
}

