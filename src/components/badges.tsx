import { Badge, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import {
  Ban,
  CalendarCheck,
  Check,
  CirclePlus,
  MessageCircleQuestionMark,
  Play,
  Send,
  StickyNote,
} from 'lucide-react';
import type { ReactElement } from 'react';
import type { ActivityType } from '../types/activity';
import { ds } from '../design/colors';

export const ACTIVITY_META: Record<ActivityType, { label: string; color: string; icon: ReactElement }> = {
  Created: { label: 'Created', color: ds.purple600, icon: <CirclePlus /> },
  Stage: { label: 'Stage', color: ds.purple800, icon: <Play /> },
  Sent: { label: 'Sent', color: ds.teal600, icon: <Send /> },
  Approved: { label: 'Approved', color: ds.green600, icon: <Check /> },
  Rejected: { label: 'Rejected', color: ds.danger, icon: <Ban /> },
  Actuals: { label: 'Actuals', color: ds.teal800, icon: <CalendarCheck /> },
  Request: { label: 'Request', color: ds.orange800, icon: <MessageCircleQuestionMark /> },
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
    <Badge appearance="tint" size="small" shape="rounded" color="informative" icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

