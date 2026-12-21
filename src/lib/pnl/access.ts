/** Who sees what, and what is waiting for whom. */
import { financeTurn } from './stages.ts';
import type { AlertStatus, ApprovalStep, Contract, PnlData, RoleKey, SubJob } from '../../types/pnl.ts';
import { computeAlerts, computePnl, openBook, type Alert, type Book, type Pnl, type View } from './calc.ts';
import { formatK, monthLong } from './format.ts';
import { ROLE_NAMES } from './reference.ts';

export const isHod = (role: RoleKey) => role.startsWith('hod');

/** A HOD sees only their own sub-jobs. Everyone else sees all. */
export const visibleSubJobs = (data: PnlData, role: RoleKey): SubJob[] =>
  (isHod(role) ? data.subJobs.filter((j) => j.hod === role) : data.subJobs);

export function visibleContracts(data: PnlData, role: RoleKey): Contract[] {
  const ids = new Set(visibleSubJobs(data, role).map((j) => j.contractId));
  return data.contracts.filter((c) => !isHod(role) || ids.has(c.id));
}

/** In delivery now. Totals over all contracts count only these. */
export const isActive = (c: Contract) => c.status === 'Active';
/** Has a P&L: in delivery now, or completed */
export const inDelivery = (c: Contract) => c.status === 'Active' || c.status === 'Completed';

/** The P&Ls a role works with on one contract: the parent contract, or a HOD's own sub-jobs. */
export const viewsFor = (data: PnlData, role: RoleKey, contractId: string): View[] =>
  (isHod(role) ? visibleSubJobs(data, role).filter((j) => j.contractId === contractId).map((j) => j.id) : ['all']);

export interface OpenAlert extends Alert { key: string; contract: Contract; view: View; status: AlertStatus; owner: string }

/** The margin alert goes to the HOD whose sub-job drives it most. */
function alertOwner(b: Book, pnl: Pnl, kind: Alert['kind']): string {
  const top = [...pnl.drivers].filter((d) => d.over > 0.5).sort((x, y) => y.over - x.over)[0];
  if (kind !== 'margin' || !top) return b.contract.owner;
  if (pnl.view !== 'all') return ROLE_NAMES[b.subJobs.find((j) => j.id === pnl.view)!.hod];
  const over = (j: SubJob) => computePnl(b, j.id).drivers.find((d) => d.key === top.key)!.over;
  return ROLE_NAMES[b.subJobs.map((j) => ({ j, over: over(j) })).sort((x, y) => y.over - x.over)[0].j.hod];
}

/** Every alert on now, with the status a user gave it. */
export function allAlerts(data: PnlData, role: RoleKey): OpenAlert[] {
  return visibleContracts(data, role).filter((c) => c.status === 'Active').flatMap((contract) => {
    const b = openBook(data, contract.id);
    return viewsFor(data, role, contract.id).flatMap((view) =>
      {
      const pnl = computePnl(b, view);
      return computeAlerts(b, pnl).map((a) => {
        const key = `${contract.id}|${view}|${a.kind}`;
        return { ...a, key, contract, view, status: data.alertStatus[key] ?? 'Open', owner: alertOwner(b, pnl, a.kind) };
      });
    });
  });
}
export const openAlerts = (data: PnlData, role: RoleKey) => allAlerts(data, role).filter((a) => a.status !== 'Closed');

export interface WaitingItem { key: string; contract: Contract; kind: 'budget' | 'revision' | 'workingCapital' | 'staff' | 'gap'; text: string }

/** Approvals that stop at this role right now. */
export function waitingFor(data: PnlData, role: RoleKey): WaitingItem[] {
  const isNext = (r: { status: string; steps: ApprovalStep[] }) => r.status === 'Pending' && r.steps.find((s) => s.status === 'Pending')?.role === role;
  const ofSubJob = (id: string) => data.subJobs.find((j) => j.id === id)?.contractId;
  return data.contracts.flatMap((contract): WaitingItem[] => {
    const mine = (id: string) => ofSubJob(id) === contract.id;
    const item = (kind: WaitingItem['kind'], id: string, text: string) => ({ key: `${kind}|${id}`, contract, kind, text });
    const noBid = data.budgetVersions.filter((v) => v.contractId === contract.id && v.financeApproval === 'Pending');
    return [
      ...data.subJobs.filter((j) => mine(j.id) && j.approval === 'Waiting' && j.hod === role).map((j) => item('budget', j.id, `Accept budget and margin: ${j.id}`)),
      ...(role === 'headFinance' && contract.status === 'Waiting' && financeTurn(data, contract.id) ? noBid : []).map((v) => item('budget', v.id, `Approve a budget with no signed bid: ${contract.id}`)),
      ...data.workingCapital.filter((r) => mine(r.subJobId) && isNext(r)).map((r) => item('workingCapital', r.id, `Working capital ${formatK(r.amount)}`)),
      ...data.staff.filter((r) => mine(r.subJobId) && isNext(r)).map((r) => item('staff', r.id, `Extra staff ${formatK(r.headcount * r.costPerHead)}`)),
      ...data.revisions.filter((r) => mine(r.subJobId) && isNext(r)).map((r) => item('revision', r.id, `Budget revision ${formatK(r.amount)}`)),
      ...(data.subJobs.some((j) => mine(j.id) && j.hod === role) ? data.gaps : []).filter((g) => g.contractId === contract.id && g.asked)
        .map((g) => item('gap', `${contract.id}|${g.month}`, `Explain the revenue gap in ${monthLong(g.month)}`)),
    ];
  });
}

export const viewName = (data: PnlData, contract: Contract, view: View) => {
  const job = data.subJobs.find((j) => j.id === view);
  return job ? `${contract.name} · ${job.service}` : contract.name;
};
