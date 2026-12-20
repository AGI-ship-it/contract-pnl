import { FluentProvider, Toaster, makeStyles, tokens } from '@fluentui/react-components';
import { LayoutDashboard } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { PageHeader } from './components/ui';
import { Sidebar, type NavSection } from './components/shell/Sidebar';
import { TopBar } from './components/shell/TopBar';
import { ds } from './design/colors';
import { secondaryButtonHooks } from './design/secondaryButton';
import { darkTheme, lightTheme } from './design/theme';
import { TOASTER_ID } from './lib/toast';

const useStyles = makeStyles({
  app: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  body: { flex: 1, display: 'flex', minHeight: 0 },
  main: { flex: 1, minWidth: 0, overflowY: 'auto', padding: `0 ${tokens.spacingHorizontalXXL} ${tokens.spacingVerticalXXL}` },
});

const SECTIONS: NavSection[] = [{ top: true, items: [{ key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> }] }];
const noop = () => {};

/** The shared shell only. Screens are added one at a time (see "Build order" in CLAUDE.md). */
export default function App() {
  const s = useStyles();
  const [isDark, setIsDark] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  useEffect(() => { document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'; }, [isDark]);

  return (
    <FluentProvider theme={isDark ? darkTheme : lightTheme} customStyleHooks_unstable={secondaryButtonHooks(isDark)}>
      <div className={s.app} style={{ backgroundColor: isDark ? tokens.colorNeutralBackground2 : ds.white }}>
        <TopBar
          isNarrow={false} isDark={isDark} onToggleTheme={() => setIsDark((v) => !v)} onOpenNav={noop} onReset={noop}
          search={() => []} notifications={[]} onOpenRecord={noop} onHome={noop}
          user={{ name: 'Commercial team', title: 'Al Ghurair FM' }}
        />
        <div className={s.body}>
          <Sidebar open={navOpen} onToggle={() => setNavOpen((o) => !o)} sections={SECTIONS} active="dashboard" onSelect={noop} recent={[]} pinned={[]} onOpenLink={noop} onHome={noop} />
          <main className={s.main}>
            <PageHeader title="Dashboard" />
            <EmptyState card icon={LayoutDashboard} title="No screens yet">The Dashboard is the next screen to build.</EmptyState>
          </main>
        </div>
        <Toaster toasterId={TOASTER_ID} />
      </div>
    </FluentProvider>
  );
}
