import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, FluentProvider, Toaster, makeStyles, tokens } from '@fluentui/react-components';
import { CircleCheckBig, Database, FileText, LayoutDashboard, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { ContractForm, type OpenContract, type OpenTarget } from './components/contracts/ContractForm';
import { ContractsList } from './components/contracts/ContractsList';
import { NewContractDialog } from './components/contracts/NewContractDialog';
import { Dashboard } from './components/dashboard/Dashboard';
import { Alerts } from './components/pages/Alerts';
import { Approvals } from './components/pages/Approvals';
import { DataSources } from './components/pages/DataSources';
import { PainPoints } from './components/shell/PainPoints';
import { RoleSwitcher } from './components/shell/RoleSwitcher';
import { Sidebar, type NavLink, type NavSection } from './components/shell/Sidebar';
import { TopBar, type SearchHit } from './components/shell/TopBar';
import { DarkMode, chartVars } from './design/chart';
import { ds } from './design/colors';
import { secondaryButtonHooks } from './design/secondaryButton';
import { darkTheme, lightTheme } from './design/theme';
import { isActive, openAlerts, visibleContracts, visibleSubJobs, waitingFor } from './lib/pnl/access';
import { ROLE_NAMES } from './lib/pnl/reference';
import { TOASTER_ID, useNotify } from './lib/toast';
import { PnlProvider } from './state/PnlProvider';
import { STAGES, stageOf } from './lib/pnl/stages';
import { usePnl } from './state/pnlStore';

const THEME_KEY = 'contract-pnl:theme';

const useStyles = makeStyles({
  app: { height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  body: { flex: 1, display: 'flex', minHeight: 0 },
  main: { flex: 1, minWidth: 0, overflowY: 'auto', padding: `0 ${tokens.spacingHorizontalXXL} ${tokens.spacingVerticalXXL}` },
});

type Page = 'dashboard' | 'contracts' | 'approvals' | 'alerts' | 'sources';

function Shell({ isDark, onToggleTheme }: { isDark: boolean; onToggleTheme: () => void }) {
  const s = useStyles();
  const notify = useNotify();
  const { data, role, setRole, pinned, setPinned, reset } = usePnl();
  const [page, setPage] = useState<Page>('dashboard');
  const [openId, setOpenId] = useState<string | null>(null);
  // `visit` makes every opening start fresh, also for the contract already on screen
  const [target, setTarget] = useState<OpenTarget & { visit: number }>({ visit: 0 });
  const [creating, setCreating] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [navOpen, setNavOpen] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  // The contract the pain point tour uses as its example
  const [tourId, setTourId] = useState<string | null>(null);

  const contracts = useMemo(() => visibleContracts(data, role), [data, role]);
  const open = useCallback<OpenContract>((id, to) => {
    setOpenId(id);
    setTarget((t) => ({ ...to, visit: t.visit + 1 }));
    setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 4));
  }, []);
  const go = (p: Page) => { setPage(p); setOpenId(null); };

  const link = (id: string): NavLink | null => {
    const c = contracts.find((x) => x.id === id);
    return c ? { key: c.id, label: `${c.id} · ${c.name}`, sub: c.client, client: c.name } : null;
  };
  // One contract a line, in the order of the stages
  const pins = contracts.filter((c) => pinned.includes(c.id)).sort((a, b) => stageOf(a) - stageOf(b) || pinned.indexOf(a.id) - pinned.indexOf(b.id))
    .map((c): NavLink => ({ key: c.id, label: c.name, note: STAGES[stageOf(c)].name, sub: `${c.id} · ${c.client}`, client: c.name }));
  const links = (ids: string[]) => ids.map(link).filter((x): x is NavLink => !!x);

  const sections: NavSection[] = [
    { top: true, items: [{ key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> }] },
    { title: 'P&L', items: [
      { key: 'contracts', label: 'Contracts', icon: <FileText />, count: contracts.length },
      { key: 'approvals', label: 'Approvals', icon: <CircleCheckBig />, count: waitingFor(data, role).length },
      { key: 'alerts', label: 'Overrun alerts', icon: <TriangleAlert />, count: openAlerts(data, role).length },
    ] },
    { title: 'Help', items: [{ key: 'sources', label: 'Data sources', icon: <Database /> }] },
  ];

  const search = useCallback((q: string): SearchHit[] => {
    const t = q.toLowerCase();
    const jobs = visibleSubJobs(data, role);
    const has = (...f: string[]) => f.some((x) => x.toLowerCase().includes(t));
    return [
      ...contracts.filter((c) => has(c.id, c.name, c.client)).map((c) => ({ key: c.id, group: 'Contracts', title: `${c.id} · ${c.name}`, sub: c.client, icon: <FileText />, run: () => open(c.id) })),
      ...jobs.filter((j) => has(j.id, j.service)).map((j) => ({ key: j.id, group: 'Sub-jobs', title: `${j.id} · ${j.service}`, sub: ROLE_NAMES[j.hod], icon: <FileText />, run: () => open(j.contractId) })),
    ].slice(0, 8);
  }, [data, role, contracts, open]);

  /** One that needs working capital explains the cash best */
  const startTour = () => {
    const id = openAlerts(data, role).find((a) => a.kind === 'workingCapital')?.contract.id ?? contracts.find(isActive)?.id;
    if (id) setTourId(id);
    else notify('No contract in delivery', 'Sign in as the commercial team to see the tour.', { intent: 'info' });
  };

  const opened = contracts.find((c) => c.id === openId);
  return (
    <>
      <TopBar
        isNarrow={false} isDark={isDark} onToggleTheme={onToggleTheme} onOpenNav={() => setNavOpen(true)} onReset={() => setResetOpen(true)} onSolves={startTour}
        search={search} notifications={[]} onOpenRecord={open} onHome={() => go('dashboard')}
        user={{ name: ROLE_NAMES[role], title: 'Al Ghurair FM' }}
        tools={<RoleSwitcher role={role} onChange={(r) => { setRole(r); notify(`Signed in as ${ROLE_NAMES[r]}`, undefined, { intent: 'info' }); }} />}
      />
      <div className={s.body}>
        <Sidebar
          open={navOpen} onToggle={() => setNavOpen((o) => !o)} sections={sections} active={opened ? 'contracts' : page} onSelect={(k) => go(k as Page)}
          recent={links(recent)} pinned={pins} onOpenLink={open} onUnpin={(id) => setPinned(id, false)} onHome={() => go('dashboard')}
        />
        <main className={s.main}>
          {opened ? <ContractForm key={`${opened.id}${target.visit}`} contract={opened} target={target} onBack={() => setOpenId(null)} />
            : page === 'contracts' ? <ContractsList onOpen={open} onNew={() => setCreating(true)} />
            : page === 'approvals' ? <Approvals onOpen={open} />
            : page === 'alerts' ? <Alerts onOpen={open} />
            : page === 'sources' ? <DataSources />
            // A new role starts with clean filters
            : <Dashboard key={role} onOpen={open} onNew={() => setCreating(true)} />}
        </main>
      </div>
      {/* Only the commercial team creates contracts. Other roles can switch, and go straight on to the new contract. */}
      <Dialog open={creating && role !== 'commercial'} onOpenChange={(_, d) => !d.open && setCreating(false)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Switch to the commercial team?</DialogTitle>
            <DialogContent>Only the commercial team creates contracts. You are signed in as {ROLE_NAMES[role]}.</DialogContent>
            <DialogActions>
              <Button onClick={() => setCreating(false)}>Cancel</Button>
              <Button appearance="primary" onClick={() => { setRole('commercial'); notify(`Signed in as ${ROLE_NAMES.commercial}`, undefined, { intent: 'info' }); }}>Switch and continue</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
      {creating && role === 'commercial' && <NewContractDialog onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); setPage('contracts'); open(id); }} />}
      <Dialog open={resetOpen} onOpenChange={(_, d) => setResetOpen(d.open)}>
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogContent>This clears every change you made and restores the sample contracts and won bids.</DialogContent>
            <DialogActions>
              <Button onClick={() => setResetOpen(false)}>Cancel</Button>
              <Button appearance="primary" onClick={() => { reset(); setRecent([]); setTourId(null); go('dashboard'); setResetOpen(false); notify('Demo data reset'); }}>Reset</Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
      {tourId && <PainPoints onShow={(tab) => { setPage('contracts'); open(tourId, { tab }); }} onClose={() => setTourId(null)} />}
      <Toaster toasterId={TOASTER_ID} limit={3} />
    </>
  );
}

function savedDark() {
  try { return localStorage.getItem(THEME_KEY) === 'dark'; } catch { return false; }
}

export default function App() {
  const s = useStyles();
  const [isDark, setIsDark] = useState(savedDark);
  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light'); } catch { /* storage is off */ }
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);

  return (
    <FluentProvider theme={isDark ? darkTheme : lightTheme} customStyleHooks_unstable={secondaryButtonHooks(isDark)}>
      <div className={s.app} style={{ ...chartVars(isDark), '--page-bg': isDark ? tokens.colorNeutralBackground2 : ds.white, '--panel-bg': isDark ? tokens.colorNeutralBackground3 : ds.neutral50, '--delta-up': isDark ? '#1B3D25' : '#DFF3E3', '--delta-down': isDark ? '#4F2022' : '#FDE2E2', '--step-done': isDark ? '#7FCB9A' : '#2F7A4B', '--excel': isDark ? '#4CC38A' : '#107C41', '--actual-bg': isDark ? '#2F2F2F' : '#FAFAFA', '--budget-line': isDark ? '#7A6A28' : '#E9D27A', backgroundColor: 'var(--page-bg)' } as CSSProperties}>
        <DarkMode.Provider value={isDark}><PnlProvider><Shell isDark={isDark} onToggleTheme={() => setIsDark((v) => !v)} /></PnlProvider></DarkMode.Provider>
      </div>
    </FluentProvider>
  );
}
