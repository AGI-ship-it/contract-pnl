import { Caption1, Link, Text, makeStyles, tokens } from '@fluentui/react-components';
import { formatDate, formatDateTime } from '../lib/format';
import type { Activity } from '../types/activity';
import { ActivityIcon, ActivityTypeBadge } from './badges';
import { History } from 'lucide-react';
import { EmptyState } from './EmptyState';

const useStyles = makeStyles({
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' },
  item: {
    display: 'grid',
    gridTemplateColumns: '32px 1fr',
    columnGap: tokens.spacingHorizontalM,
    position: 'relative',
    paddingBottom: tokens.spacingVerticalL,
    // vertical connector line
    '::before': {
      content: '""',
      position: 'absolute',
      left: '15px',
      top: '34px',
      bottom: '2px',
      width: '2px',
      backgroundColor: tokens.colorNeutralStroke2,
    },
    ':last-child::before': { display: 'none' },
  },
  meta: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tokens.spacingHorizontalS, marginBottom: '2px' },
  summary: { display: 'block', color: tokens.colorNeutralForeground1 },
  sub: { color: tokens.colorNeutralForeground3 },
});

interface Props {
  activities: Activity[];
  /** When provided, each item shows the record it belongs to. */
  recordLabel?: (recordId: string) => string | undefined;
  onOpenRecord?: (recordId: string) => void;
}

export function ActivityTimeline({ activities, recordLabel, onOpenRecord }: Props) {
  const s = useStyles();
  if (activities.length === 0) {
    return <EmptyState icon={History} title="No activity yet">Notes, requests and stage changes are listed here, newest first.</EmptyState>;
  }
  return (
    <ol className={s.list}>
      {activities.map((a) => {
        const label = recordLabel?.(a.recordId);
        return (
          <li key={a.id} className={s.item}>
            <ActivityIcon type={a.type} />
            <div>
              <div className={s.meta}>
                <ActivityTypeBadge type={a.type} />
                <Caption1 className={s.sub} title={formatDateTime(a.timestamp)}>
                  {a.actor} · {a.timestamp.length === 10 ? formatDate(a.timestamp) : formatDateTime(a.timestamp)}
                </Caption1>
              </div>
              <Text className={s.summary}>{a.summary}</Text>
              {label && (
                <Caption1 className={s.sub}>
                  {onOpenRecord ? <Link onClick={() => onOpenRecord(a.recordId)}>{label}</Link> : label}
                </Caption1>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
