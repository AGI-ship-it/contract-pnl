import {
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { ArrowLeft, Ellipsis, Link2, Mail, MessagesSquare, RefreshCw, Share2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNotify } from '../lib/toast';
import { ds } from '../design/colors';

const TEAMS_CHANNEL = '#contract-pnl';

const useStyles = makeStyles({
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minHeight: '44px',
    padding: `0 ${tokens.spacingHorizontalXS}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    margin: `0 calc(${tokens.spacingHorizontalXXL} * -1)`,
    paddingLeft: tokens.spacingHorizontalXL,
    paddingRight: tokens.spacingHorizontalXL,
    backgroundColor: tokens.colorNeutralBackground1,
    '@media (max-width: 768px)': { margin: `0 calc(${tokens.spacingHorizontalM} * -1)`, paddingLeft: tokens.spacingHorizontalS, paddingRight: tokens.spacingHorizontalS },
  },
  toolbar: { flex: 1, minWidth: 0, overflowX: "auto", flexWrap: "nowrap", padding: 0, "& button": { whiteSpace: "nowrap", flexShrink: 0, fontSize: "12px", fontWeight: tokens.fontWeightRegular } },
});

interface Props {
  onBack?: () => void;
  children?: ReactNode;
  /** What "Share" refers to in toasts, e.g. "Contracts list". */
  shareLabel: string;
}

/** Slim command row: back, page actions, refresh, and a "…" menu with share options. */
export function CommandBar({ onBack, children, shareLabel }: Props) {
  const s = useStyles();
  const notify = useNotify();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      notify('Data refreshed', 'You are viewing the latest records.', { intent: 'info' });
    }, 650);
  };

  const share = (how: 'link' | 'teams' | 'email') => {
    if (how === 'link') {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      notify('Link copied', `${shareLabel} link copied to clipboard.`, { intent: 'info' });
    } else if (how === 'teams') {
      notify(`Shared to ${TEAMS_CHANNEL} in Microsoft Teams`, shareLabel, { media: <MessagesSquare style={{ color: tokens.colorBrandForeground1 }} /> });
    } else {
      notify('Outlook draft created', `A link to ${shareLabel} was added to a new email.`, { media: <Mail style={{ color: ds.teal600 }} /> });
    }
  };

  return (
    <div className={s.bar}>
      <Toolbar className={s.toolbar} aria-label="Commands" size="small">
        {onBack && (
          <>
            <ToolbarButton aria-label="Back" icon={<ArrowLeft />} onClick={onBack} />
            <ToolbarDivider />
          </>
        )}
        {children}
        <ToolbarButton icon={<RefreshCw />} onClick={refresh} disabled={refreshing}>
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </ToolbarButton>
        <Menu positioning="below-end">
          <MenuTrigger disableButtonEnhancement>
            <ToolbarButton aria-label="More commands" icon={<Ellipsis />} />
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              <MenuItem icon={<Share2 />} onClick={() => share('teams')}>Share in Teams</MenuItem>
              <MenuItem icon={<Mail />} onClick={() => share('email')}>Email a link</MenuItem>
              <MenuItem icon={<Link2 />} onClick={() => share('link')}>Copy link</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
      </Toolbar>
    </div>
  );
}
