/**
 * Everything a button can do, as plain functions: data in, new data out. The input is never changed.
 * Each one also writes to the contract's log.
 */
import { postNextMonth } from '../../data/postActuals.ts';
import type { ActivityType } from '../../types/activity.ts';
import type {
  ApprovalStatus, BudgetSource, BudgetTotal, Contract, HodKey, ManpowerRole, PnlData, RevenueGap, RoleKey, SubJob, WonBid,
} from '../../types/pnl.ts';
import { computePnl, openBook, revisionRoute, runRate, type View } from './calc.ts';
import { adjustForecast, canCut, resetForecast, type Adjustment } from './forecast.ts';
import { formatK, formatNumber, formatPercent, monthAt, monthLong, monthShort, round1, sum } from './format.ts';
import { COST_LINES, OTHER_COST_LINES, ROLE_NAMES, SERVICES, SOURCE_NAMES } from './reference.ts';
import { approvalOrder, financeTurn, jobsOf, versionOf } from './stages.ts';

type Costs = BudgetTotal['costs'];
const NO_COSTS: Costs = { ot: 0, med: 0, visa: 0, sub: 0, mat: 0, oth: 0, camp: 0, trn: 0, dep: 0 };

let counter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(counter++).toString(36)}`;
export const contractOf = (data: PnlData, id: string) => data.contracts.find((c) => c.id === id)!;

export function logEvent(data: PnlData, contractId: string, by: RoleKey, type: ActivityType, summary: string): PnlData {
  return { ...data, log: [{ id: newId('log'), recordId: contractId, type, actor: ROLE_NAMES[by], timestamp: new Date().toISOString(), summary }, ...data.log] };
}

const patchContract = (data: PnlData, id: string, patch: Partial<Contract>): PnlData =>
  ({ ...data, contracts: data.contracts.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
const patchVersion = (data: PnlData, contractId: string, patch: Partial<PnlData['budgetVersions'][number]>): PnlData =>
  ({ ...data, budgetVersions: data.budgetVersions.map((v) => (v.contractId === contractId ? { ...v, ...patch } : v)) });
const patchJobs = (data: PnlData, contractId: string, f: (j: SubJob) => SubJob): PnlData =>
  ({ ...data, subJobs: data.subJobs.map((j) => (j.contractId === contractId ? f(j) : j)) });
/** Any other change to the forecast ends the chance to undo the last adjustment. */
const dropUndo = (data: PnlData, contractId: string): PnlData =>
  ({ ...data, changes: data.changes.map((z) => (z.contractId === contractId && z.undo ? { ...z, undo: undefined } : z)) });

// ── Create ────────────────────────────────────────────────────────────────────

export const freeBids = (data: PnlData, forContract?: string) =>
  data.wonBids.filter((b) => !data.contracts.some((c) => c.id !== forContract && c.wonBid === b.id));
export const budgetCost = (b: BudgetTotal) => sum(b.roles.map((r) => r.headcount * r.costPerHead)) + sum(Object.values(b.costs));

export type ContractDetails = Pick<Contract, 'name' | 'client' | 'type' | 'startMonth' | 'months' | 'value'>;

function addContract(data: PnlData, d: ContractDetails, jobs: [service: string, hod: HodKey, share: number][], by: RoleKey, wonBid?: string) {
  let n = 40 + data.contracts.length;
  const idFor = (k: number) => `${d.type === 'Total FM' ? 'TFM' : 'SS'}-${d.startMonth.slice(2, 4)}-${String(k).padStart(4, '0')}`;
  while (data.contracts.some((c) => c.id === idFor(n))) n++;
  const id = idFor(n);
  const contract: Contract = {
    ...d, id, wonBid, daysToInvoice: 10, daysToCollect: 60, approvedWorkingCapital: 1000, invoicing: 'Monthly, equal',
    status: 'New', monthsPosted: 0, owner: ROLE_NAMES.commercial,
  };
  const next: PnlData = {
    ...data, contracts: [...data.contracts, contract],
    subJobs: [...data.subJobs, ...jobs.map(([service, hod, revenueShare], i): SubJob => {
      const code = String(i + 1).padStart(2, '0');
      return { id: `${id}-${code}`, contractId: id, code, service, hod, revenueShare, approval: 'Draft' };
    })],
  };
  return { id, data: logEvent(next, id, by, 'Created', wonBid ? `Contract created from won bid ${wonBid}` : 'Contract created') };
}

const SOFT: [string, HodKey] = ['Soft services (cleaning)', 'hodSoft'];
const MEP: [string, HodKey] = ['MEP maintenance', 'hodMep'];
export function createFromBid(data: PnlData, bid: WonBid, by: RoleKey) {
  const { name, client, type, startMonth, months, value } = bid;
  if (bid.services) return addContract(data, { name, client, type, startMonth, months, value }, bid.services.map(([service, share]) => [service, SERVICES.find((x) => x.name === service)!.hod, share]), by, bid.id);
  const single = /clean|residen/i.test(name) ? SOFT : MEP;
  return addContract(data, { name, client, type, startMonth, months, value }, type === 'Total FM' ? [[...SOFT, 50], [...MEP, 50]] : [[...single, 100]], by, bid.id);
}
export const createByHand = (data: PnlData, d: ContractDetails, by: RoleKey) => addContract(data, d, [[...SOFT, 100]], by);

export const updateContract = patchContract;

export function deleteContract(data: PnlData, id: string): PnlData {
  const jobs = new Set(jobsOf(data, id).map((j) => j.id));
  const keep = <T extends { subJobId: string }>(rows: T[]) => rows.filter((r) => !jobs.has(r.subJobId));
  const mine = <T extends { contractId: string }>(rows: T[]) => rows.filter((r) => r.contractId !== id);
  return {
    ...data, contracts: data.contracts.filter((c) => c.id !== id), subJobs: mine(data.subJobs), budgetVersions: mine(data.budgetVersions),
    budgetLines: keep(data.budgetLines), manpower: keep(data.manpower), actuals: keep(data.actuals), headcounts: keep(data.headcounts), forecast: keep(data.forecast), collections: keep(data.collections),
    revisions: keep(data.revisions), workingCapital: keep(data.workingCapital), staff: keep(data.staff), gaps: mine(data.gaps), changes: mine(data.changes),
    log: data.log.filter((a) => a.recordId !== id),
  };
}

export const toBudgetStage = (data: PnlData, id: string, by: RoleKey) =>
  logEvent(patchContract(data, id, { status: 'Draft' }), id, by, 'Stage', 'Stage moved to Sub Jobs & Budget');
export const backToCreate = (data: PnlData, id: string, by: RoleKey) =>
  logEvent(patchContract(data, id, { status: 'New' }), id, by, 'Stage', 'Stage moved back to Create');

// ── Sub Jobs & Budget ───────────────────────────────────────────────────────

/** Replace the plan and budget lines of these sub-jobs. */
function writeBudget(data: PnlData, contractId: string, rows: { subJobId: string; roles: BudgetTotal['roles']; costs: Costs }[]): PnlData {
  const ids = new Set(rows.map((r) => r.subJobId));
  const budgetVersionId = versionOf(data, contractId)?.id ?? '';
  return {
    ...data,
    manpower: [...data.manpower.filter((r) => !ids.has(r.subJobId)), ...rows.flatMap((r) => r.roles.map((x): ManpowerRole => ({ subJobId: r.subJobId, ...x })))],
    budgetLines: [...data.budgetLines.filter((l) => !ids.has(l.subJobId)),
      ...rows.flatMap((r) => OTHER_COST_LINES.map((l) => ({ subJobId: r.subJobId, costLine: l.key, monthlyAmount: r.costs[l.key], budgetVersionId })))],
  };
}

/** Bring every line up or down in proportion, so the budget adds up to the cost a month the team typed. */
function fitBudget({ roles, costs }: { roles: BudgetTotal['roles']; costs: Costs }, target: number) {
  const salaries = sum(roles.map((r) => r.headcount * r.costPerHead));
  const now = salaries + sum(Object.values(costs));
  const factor = now ? target / now : 0;
  const next = Object.fromEntries(OTHER_COST_LINES.map((l) => [l.key, round1(costs[l.key] * factor)])) as Costs;
  const rest = target - sum(Object.values(next));
  // Salaries take the rounding difference. With no staff it goes to other direct cost.
  if (salaries && factor) return { roles: roles.map((r) => ({ ...r, costPerHead: (r.costPerHead * rest) / salaries })), costs: next };
  return { roles: roles.map((r) => ({ ...r, headcount: 0 })), costs: { ...next, oth: Math.max(0, round1(next.oth + rest)) } };
}

/** Each sub-job gets its share of every line of the contract's budget, or the cost a month typed for it. */
function splitBudget(data: PnlData, contractId: string): PnlData {
  const total = versionOf(data, contractId)?.total;
  if (!total) return data;
  return writeBudget(data, contractId, jobsOf(data, contractId).map((j) => {
    const share = j.revenueShare / 100;
    const own = {
      roles: total.roles.map((r) => ({ ...r, headcount: Math.round(r.headcount * share) })),
      costs: Object.fromEntries(OTHER_COST_LINES.map((l) => [l.key, round1(total.costs[l.key] * share)])) as Costs,
    };
    return { subJobId: j.id, ...(j.monthlyCost === undefined ? own : fitBudget(own, j.monthlyCost)) };
  }));
}

export function connectBudget(data: PnlData, contractId: string, total: BudgetTotal, source: BudgetSource, file: string, by: RoleKey): PnlData {
  const old = versionOf(data, contractId);
  const version = { id: old?.id ?? `${contractId}-v1`, contractId, version: old?.version ?? 1, status: 'Draft' as const, needsHeadOfFinance: source !== 'Won bid', file, total };
  let next: PnlData = { ...data, budgetVersions: [...data.budgetVersions.filter((v) => v.contractId !== contractId), version] };
  // A new budget starts from the shares again
  next = patchJobs(patchContract(next, contractId, { budgetSource: source }), contractId, (j) => ({ ...j, monthlyCost: undefined }));
  next = splitBudget(next, contractId);
  return logEvent(next, contractId, by, 'Note', `Budget loaded: ${SOURCE_NAMES[source]}${file ? ` · ${file}` : ''}`);
}

export function connectBid(data: PnlData, contractId: string, bid: WonBid, updateTerms: boolean, by: RoleKey): PnlData {
  let next = patchContract(data, contractId, { wonBid: bid.id, ...(updateTerms ? { value: bid.value, months: bid.months } : {}) });
  if (contractOf(data, contractId).wonBid !== bid.id) next = logEvent(next, contractId, by, 'Note', `Linked to won bid ${bid.id}`);
  return connectBudget(next, contractId, { roles: bid.roles, costs: bid.costs }, 'Won bid', bid.file, by);
}

export function clearBudget(data: PnlData, contractId: string): PnlData {
  const ids = new Set(jobsOf(data, contractId).map((j) => j.id));
  return {
    ...patchContract(data, contractId, { budgetSource: undefined }),
    budgetVersions: data.budgetVersions.filter((v) => v.contractId !== contractId),
    budgetLines: data.budgetLines.filter((l) => !ids.has(l.subJobId)), manpower: data.manpower.filter((r) => !ids.has(r.subJobId)),
  };
}

/** The budget (or the actual run rate) of a past contract, scaled to this contract's value. */
export function budgetFromContract(data: PnlData, from: string, to: string, mode: 'run' | 'budget'): { total: BudgetTotal; file: string } {
  const b = openBook(data, from);
  const target = contractOf(data, to);
  const run = mode === 'run' && b.posted > 0;
  const roles = new Map<string, BudgetTotal['roles'][number]>();
  const costs = { ...NO_COSTS };
  for (const j of b.subJobs) {
    const f = run ? runRate(b, j.id, 'sal') / Math.max(1, b.budget(j.id, 'sal')) : 1;
    for (const r of data.manpower.filter((x) => x.subJobId === j.id)) {
      const row = roles.get(r.role) ?? { role: r.role, headcount: 0, costPerHead: r.costPerHead };
      roles.set(r.role, { ...row, headcount: row.headcount + r.headcount * f });
    }
    for (const l of OTHER_COST_LINES) costs[l.key] += run ? runRate(b, j.id, l.key) : b.budget(j.id, l.key);
  }
  const scale = target.value / target.months / (b.contract.value / b.n);
  return {
    total: {
      roles: [...roles.values()].map((r) => ({ ...r, headcount: Math.max(1, Math.round(r.headcount * scale)) })),
      costs: Object.fromEntries(OTHER_COST_LINES.map((l) => [l.key, round1(costs[l.key] * scale)])) as Costs,
    },
    file: `${from} ${mode === 'run' ? 'actual run rate' : 'budget'}, scaled ×${round1(scale)}`,
  };
}

/** What "reading" an Excel file gives in this prototype: typical shares of cost, at a 15% margin. */
export function sampleExcelBudget(c: Contract): BudgetTotal {
  const share = { sal: 0.6, sub: 0.09, mat: 0.07, oth: 0.03, camp: 0.035, trn: 0.025, dep: 0.01 };
  const all = sum(Object.values(share));
  const cost = (c.value / c.months) * 0.85;
  const manpower = (cost * share.sal) / all;
  const costs = { ...NO_COSTS };
  for (const k of ['sub', 'mat', 'oth', 'camp', 'trn', 'dep'] as const) costs[k] = round1((cost * share[k]) / all);
  return {
    roles: [{ role: 'Staff', headcount: Math.round((manpower * 0.85) / 3), costPerHead: 3 }, { role: 'Supervisors', headcount: Math.max(1, Math.round((manpower * 0.15) / 6)), costPerHead: 6 }],
    costs,
  };
}

/** Change a sub-job. A new service brings its HOD; a new share or cost splits the budget again. */
export function updateSubJob(data: PnlData, contractId: string, subJobId: string, patch: Partial<Pick<SubJob, 'service' | 'hod' | 'revenueShare' | 'monthlyCost'>>): PnlData {
  const hod = patch.service && SERVICES.find((x) => x.name === patch.service)?.hod;
  const next = patchJobs(data, contractId, (j) => (j.id === subJobId ? { ...j, ...(hod ? { hod } : {}), ...patch } : j));
  return patch.revenueShare === undefined && patch.monthlyCost === undefined ? next : splitBudget(next, contractId);
}

export function addSubJob(data: PnlData, contractId: string): PnlData {
  const jobs = jobsOf(data, contractId);
  const service = SERVICES.find((x) => !jobs.some((j) => j.service === x.name)) ?? SERVICES[0];
  const code = String(Math.max(0, ...jobs.map((j) => Number(j.code))) + 1).padStart(2, '0');
  return splitBudget({ ...data, subJobs: [...data.subJobs, { id: `${contractId}-${code}`, contractId, code, service: service.name, hod: service.hod, revenueShare: 0, approval: 'Draft' }] }, contractId);
}

export function removeSubJob(data: PnlData, contractId: string, subJobId: string): PnlData {
  return splitBudget({
    ...data, subJobs: data.subJobs.filter((j) => j.id !== subJobId),
    budgetLines: data.budgetLines.filter((l) => l.subJobId !== subJobId), manpower: data.manpower.filter((r) => r.subJobId !== subJobId),
  }, contractId);
}

// ── Budget approval ───────────────────────────────────────────────────────────

/** One approver after the other: the first HOD gets the request now, the next one when the first has accepted. */
export function sendBudget(data: PnlData, contractId: string, by: RoleKey): PnlData {
  const [first] = approvalOrder(data, contractId);
  let next = patchJobs(patchContract(data, contractId, { status: 'Waiting' }), contractId, (j) => ({ ...j, approval: j.hod === first ? 'Waiting' : 'Draft', rejectReason: undefined }));
  next = patchVersion(next, contractId, { status: 'Waiting', financeApproval: versionOf(data, contractId)?.needsHeadOfFinance ? 'Pending' : undefined });
  return logEvent(next, contractId, by, 'Sent', `Sent to ${ROLE_NAMES[first]} for approval`);
}

const toDraft = (data: PnlData, contractId: string) => {
  const v = versionOf(data, contractId);
  return patchVersion(patchContract(data, contractId, { status: 'Draft' }), contractId, { status: 'Rejected', financeApproval: undefined, version: (v?.version ?? 0) + 1 });
};
export function recallBudget(data: PnlData, contractId: string, by: RoleKey): PnlData {
  const next = patchJobs(patchContract(data, contractId, { status: 'Draft' }), contractId, (j) => ({ ...j, approval: 'Draft' }));
  return logEvent(patchVersion(next, contractId, { status: 'Draft', financeApproval: undefined }), contractId, by, 'Rejected', 'Approval request recalled');
}

/** When a HOD has accepted all their sub-jobs, the next HOD gets the request. */
function sendToNext(data: PnlData, contractId: string, by: RoleKey): PnlData {
  const jobs = jobsOf(data, contractId);
  const next = jobs.some((j) => j.approval === 'Waiting') ? undefined : jobs.find((j) => j.approval === 'Draft')?.hod;
  if (!next) return data;
  return logEvent(patchJobs(data, contractId, (j) => (j.hod === next && j.approval === 'Draft' ? { ...j, approval: 'Waiting' } : j)), contractId, by, 'Sent', `Sent to ${ROLE_NAMES[next]} for approval`);
}

/** All HODs accepted, and the Head of Finance when one is needed: ready to activate. */
function readyIfApproved(data: PnlData, contractId: string): PnlData {
  const v = versionOf(data, contractId);
  if (!jobsOf(data, contractId).every((j) => j.approval === 'Approved') || v?.financeApproval === 'Pending') return data;
  return patchVersion(patchContract(data, contractId, { status: 'Ready' }), contractId, { status: 'Approved' });
}

export function answerShare(data: PnlData, subJobId: string, answer: 'Approved' | 'Rejected', by: RoleKey, reason?: string): PnlData {
  const job = data.subJobs.find((j) => j.id === subJobId)!;
  if (job.approval !== 'Waiting') return data;
  const id = job.contractId;
  let next = patchJobs(data, id, (j) => (j.id === subJobId ? { ...j, approval: answer, rejectReason: reason } : j));
  next = logEvent(next, id, by, answer, `Share of ${job.code} ${job.service} ${answer.toLowerCase()} (${job.revenueShare}%)${reason ? `: ${reason}` : ''}`);
  if (answer === 'Approved') return readyIfApproved(sendToNext(next, id, by), id);
  // It goes back to the commercial team, so nobody else has to answer this version
  return toDraft(patchJobs(next, id, (j) => (j.approval === 'Waiting' ? { ...j, approval: 'Draft' } : j)), id);
}

export function answerFinance(data: PnlData, contractId: string, answer: 'Approved' | 'Rejected', by: RoleKey, reason?: string): PnlData {
  if (!financeTurn(data, contractId)) return data;
  const next = logEvent(patchVersion(data, contractId, { financeApproval: answer }), contractId, by, answer, `Budget with no signed bid ${answer.toLowerCase()} by Head of Finance${reason ? `: ${reason}` : ''}`);
  return answer === 'Rejected' ? toDraft(patchJobs(next, contractId, (j) => ({ ...j, approval: 'Draft' })), contractId) : readyIfApproved(next, contractId);
}

export const activate = (data: PnlData, id: string, by: RoleKey) =>
  logEvent(patchContract(data, id, { status: 'Active', monthsPosted: 0 }), id, by, 'Stage', 'Contract activated. Stage moved to In delivery');

// ── In delivery ───────────────────────────────────────────────────────────────

export function postActuals(data: PnlData, id: string, by: RoleKey): PnlData {
  const c = contractOf(data, id);
  if (c.monthsPosted >= c.months) return data;
  return logEvent(dropUndo(postNextMonth(data, id, true), id), id, by, 'Actuals', `${monthShort(monthAt(c, c.monthsPosted))} actuals posted from D365, WMS and HCM`);
}
export const complete = (data: PnlData, id: string, by: RoleKey) =>
  logEvent(patchContract(data, id, { status: 'Completed' }), id, by, 'Stage', 'Contract completed');

/** A typed or dragged number: keep it, and end the chance to undo. */
export const editForecast = (data: PnlData, id: string, change: (d: PnlData) => PnlData) => dropUndo(change(data), id);
export const resetToRunRate = (data: PnlData, id: string, view: View, by: RoleKey) =>
  logEvent(dropUndo(resetForecast(data, id, view), id), id, by, 'Note', 'Forecast reset to the run rate');

const ADJUST_NAMES: Record<string, string> = { rev: 'Revenue earned', manpower: 'Manpower (all)', ...Object.fromEntries(COST_LINES.map((l) => [l.key, l.name])) };
export const ADJUST_LINES = Object.entries(ADJUST_NAMES).map(([key, name]) => ({ key: key as Adjustment['line'], name }));

export function applyAdjustment(data: PnlData, id: string, a: Adjustment, by: RoleKey): PnlData {
  const c = contractOf(data, id);
  const ids = new Set(jobsOf(data, id).map((j) => j.id));
  const end = (d: PnlData) => { const p = computePnl(openBook(d, id), a.view); return p.accMargin[p.n - 1]; };
  const next = adjustForecast(data, id, a, by, true);
  const effect = end(next) - end(data);
  const rev = a.line === 'rev';
  // A cost cannot go below zero: log what was really cut
  const amount = a.how === 'reduce' ? Math.min(a.amount, canCut(openBook(data, id), a)) : a.amount;
  const verb = a.how === 'reduce' ? (rev ? 'lowered' : 'reduced') : rev ? 'raised' : 'increased';
  const text = a.how === 'budget' ? `${ADJUST_NAMES[a.line]} set back to budget` : `${ADJUST_NAMES[a.line]} ${verb} by ${formatNumber(amount)}`;
  const from = monthAt(c, a.from);
  const to = monthAt(c, a.to);
  const how = a.reason.trim();
  const changes = [...dropUndo(next, id).changes, { id: newId('adj'), contractId: id, at: new Date().toISOString(), by, text, from, to, effect, how, undo: data.forecast.filter((f) => ids.has(f.subJobId)) }];
  return logEvent({ ...next, changes }, id, by, 'Note', `Forecast changed: ${text}, ${monthShort(from)}${a.to > a.from ? `–${monthShort(to)}` : ''}${how ? `. ${how}` : ''}`);
}

export function undoAdjustment(data: PnlData, id: string, by: RoleKey): PnlData {
  const last = data.changes.findLast((z) => z.contractId === id);
  if (!last?.undo) return data;
  const ids = new Set(jobsOf(data, id).map((j) => j.id));
  return logEvent({ ...data, changes: data.changes.filter((z) => z !== last), forecast: [...data.forecast.filter((f) => !ids.has(f.subJobId)), ...last.undo] }, id, by, 'Note', `Forecast change undone: ${last.text}`);
}

export function setGap(data: PnlData, contractId: string, month: string, patch: Partial<RevenueGap>): PnlData {
  const old = data.gaps.find((g) => g.contractId === contractId && g.month === month) ?? { contractId, month, deductions: 0, creditNotes: 0, asked: false };
  return { ...data, gaps: [...data.gaps.filter((g) => g !== old), { ...old, ...patch }] };
}
/** Billed below the plan in the last posted month, and what is not explained yet. */
export function gapOf(data: PnlData, contractId: string) {
  const b = openBook(data, contractId);
  const m = b.posted - 1;
  if (m < 0) return null;
  const p = computePnl(b);
  const month = monthAt(b.contract, m);
  const gap = data.gaps.find((g) => g.contractId === contractId && g.month === month) ?? { deductions: 0, creditNotes: 0, asked: false };
  const total = round1(p.revenueBudget[m] - p.revenue[m]);
  return { month, billed: p.revenue[m], plan: p.revenueBudget[m], total, ...gap, unexplained: round1(total - gap.deductions - gap.creditNotes) };
}
export const askGap = (data: PnlData, id: string, month: string, by: RoleKey) =>
  logEvent(setGap(data, id, month, { asked: true }), id, by, 'Sent', `HOD asked to explain the revenue gap in ${monthLong(month)}`);
export function explainGap(data: PnlData, id: string, month: string, patch: Partial<Pick<RevenueGap, 'deductions' | 'creditNotes'>>, by: RoleKey): PnlData {
  const next = setGap(data, id, month, patch);
  const g = gapOf(next, id);
  return g && g.asked && g.unexplained <= 0.05 ? logEvent(setGap(next, id, month, { asked: false }), id, by, 'Approved', `Revenue gap in ${monthLong(month)} explained`) : next;
}

// ── Requests ──────────────────────────────────────────────────────────────────

const steps = (...roles: RoleKey[]) => roles.map((role) => ({ role, status: 'Pending' as ApprovalStatus }));
/** To confirm with the business */
export const WORKING_CAPITAL_ROUTE: RoleKey[] = ['headOps', 'headFinance'];
export const STAFF_ROUTE: RoleKey[] = ['headOps'];

export function requestRevision(data: PnlData, contractId: string, subJobId: string, by: RoleKey): PnlData {
  const b = openBook(data, contractId);
  const route = revisionRoute(computePnl(b, subJobId));
  // With every month posted there is no month left: book it in the last one
  const fromMonth = monthAt(b.contract, Math.min(b.posted, b.n - 1));
  const row = { id: newId('REV'), subJobId, amount: route.over, fromMonth, reason: 'Forecast above budget', effect: `${route.aboveLimit ? 'Above' : 'Within'} the Commercial limit`, status: 'Pending' as const, steps: steps(...route.approvers) };
  return logEvent({ ...data, revisions: [...data.revisions, row] }, contractId, by, 'Request', `Budget revision requested: ${formatK(route.over)}${route.aboveLimit ? ' (needs Head of Finance)' : ''}`);
}

/** Not on any page in release 1: that release only plans the cash. */
export function requestWorkingCapital(data: PnlData, contractId: string, subJobId: string, amount: number, reason: string, by: RoleKey): PnlData {
  const row = { id: newId('WC'), subJobId, amount, reason, effect: 'Funds the gap. Margin unchanged.', status: 'Pending' as const, steps: steps(...WORKING_CAPITAL_ROUTE) };
  return logEvent({ ...data, workingCapital: [...data.workingCapital, row] }, contractId, by, 'Request', `Extra working capital requested: ${formatK(amount)}`);
}

export interface StaffAsk { subJobId: string; role: string; headcount: number; costPerHead: number; from: number }
const staffRow = (c: Contract, { from, ...a }: StaffAsk) => ({ ...a, fromMonth: monthAt(c, from) });
/** The sub-job's margin before and after the extra staff. */
export function staffEffect(data: PnlData, contractId: string, ask: StaffAsk) {
  const c = contractOf(data, contractId);
  const before = computePnl(openBook(data, contractId), ask.subJobId);
  const after = computePnl(openBook({ ...data, staff: [...data.staff, { id: 'preview', status: 'Approved', steps: [], ...staffRow(c, ask) }] }, contractId), ask.subJobId);
  return { before, after, text: `Margin ${formatPercent(before.forecastPct)} → ${formatPercent(after.forecastPct)}` };
}
export function requestStaff(data: PnlData, contractId: string, ask: StaffAsk, by: RoleKey): PnlData {
  const c = contractOf(data, contractId);
  const effect = staffEffect(data, contractId, ask).text;
  const row = { id: newId('STF'), ...staffRow(c, ask), effect, status: 'Pending' as const, steps: steps(...STAFF_ROUTE) };
  return logEvent({ ...data, staff: [...data.staff, row] }, contractId, by, 'Request', `Extra staff requested: ${ask.headcount} × ${ask.role} from ${monthShort(row.fromMonth)}. ${effect}`);
}

export type RequestKind = 'revisions' | 'workingCapital' | 'staff';
/** Approve or reject the step a request is waiting at. */
export function answerRequest(data: PnlData, kind: RequestKind, requestId: string, answer: 'Approved' | 'Rejected', by: RoleKey): PnlData {
  let text = '';
  let subJobId = '';
  const answered = <T extends PnlData[RequestKind][number]>(rows: T[]) => rows.map((r): T => {
    const at = r.steps.findIndex((x) => x.status === 'Pending');
    if (r.id !== requestId || r.status !== 'Pending' || r.steps[at]?.role !== by) return r;
    subJobId = r.subJobId;
    text = 'headcount' in r ? `Staff request ${r.headcount} × ${r.role}` : `${kind === 'revisions' ? 'Budget revision' : 'Working capital'} ${formatK(r.amount)}`;
    const next = r.steps.map((x, i) => (i === at ? { ...x, status: answer as ApprovalStatus } : x));
    return { ...r, steps: next, status: answer === 'Rejected' ? 'Rejected' : next.every((x) => x.status === 'Approved') ? 'Approved' : 'Pending' };
  });
  const next: PnlData = kind === 'revisions' ? { ...data, revisions: answered(data.revisions) } : kind === 'staff' ? { ...data, staff: answered(data.staff) } : { ...data, workingCapital: answered(data.workingCapital) };
  const job = data.subJobs.find((j) => j.id === subJobId);
  return job ? logEvent(next, job.contractId, by, answer, `${text} ${answer.toLowerCase()} by ${ROLE_NAMES[by]}`) : data;
}

export const setOutcome = (data: PnlData, id: string, commercialOutcome: string, by: RoleKey) =>
  logEvent(patchContract(data, id, { commercialOutcome }), id, by, 'Note', `Commercial: ${commercialOutcome}`);
export const setAlertStatus = (data: PnlData, key: string, status: PnlData['alertStatus'][string]): PnlData =>
  ({ ...data, alertStatus: { ...data.alertStatus, [key]: status } });
