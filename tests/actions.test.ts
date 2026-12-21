import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMockData, createSampleData } from '../src/data/mockData.ts';
import { openAlerts, waitingFor } from '../src/lib/pnl/access.ts';
import * as act from '../src/lib/pnl/actions.ts';
import { computePnl, openBook } from '../src/lib/pnl/calc.ts';
import { canCut, cutToTarget, marginState, setMonth } from '../src/lib/pnl/forecast.ts';
import { formatNumber, round1 } from '../src/lib/pnl/format.ts';
import { OTHER_COST_LINES } from '../src/lib/pnl/reference.ts';
import { nextStep, stageChecks } from '../src/lib/pnl/stages.ts';
import type { PnlData } from '../src/types/pnl.ts';
import { loadReference } from './reference.ts';

const HARBOUR = 'TFM-27-0012';
const CITY = 'TFM-27-0016';
const status = (d: PnlData, id: string) => act.contractOf(d, id).status;
/** Roles and costs of every sub-job, as the prototype stores them */
const plan = (d: PnlData, id: string) => d.subJobs.filter((j) => j.contractId === id).map((j) => ({
  roles: d.manpower.filter((r) => r.subJobId === j.id).map((r) => [r.role, r.headcount, r.costPerHead]),
  b: OTHER_COST_LINES.map((l) => d.budgetLines.find((x) => x.subJobId === j.id && x.costLine === l.key)!.monthlyAmount),
}));
const REF_PLAN = "JSON.stringify(C.jobs.map((j) => ({ roles: j.roles.map((r) => r.slice(0, 3)), b: LEAF.filter(([l]) => l !== 'sal').map(([l]) => j.b[l] || 0) })))";
const inOrder = (d: PnlData, id: string, refPlan: string) => {
  const order: string[] = JSON.parse(loadReference().run(0, "JSON.stringify(LEAF.filter(([l]) => l !== 'sal').map(([l]) => l))"));
  const ours = plan(d, id).map((p) => ({ ...p, b: order.map((k) => p.b[OTHER_COST_LINES.findIndex((l) => l.key === k)]) }));
  assert.deepEqual(ours, JSON.parse(refPlan));
};

test('budgets split, copied and read from Excel match the prototype', () => {
  const ref = loadReference();
  let d = act.toBudgetStage(createMockData(), CITY, 'commercial');
  d = act.connectBid(d, CITY, d.wonBids[0], false, 'commercial');
  ref.run(3, "C.budget = { roles: BIDS[0].roles, b: BIDS[0].b }; applyBudget();");
  inOrder(d, CITY, ref.run(3, REF_PLAN));
  d = act.updateSubJob(act.addSubJob(d, CITY), CITY, `${CITY}-01`, { revenueShare: 65 });
  d = act.updateSubJob(d, CITY, `${CITY}-02`, { revenueShare: 35 });
  ref.run(3, "C.jobs.push(blankJob('02', 'x', 'hod0', 35)); C.jobs[0].share = 65; applyBudget();");
  inOrder(d, CITY, ref.run(3, REF_PLAN));
  for (const mode of ['run', 'budget'] as const) {
    const { total, file } = act.budgetFromContract(d, HARBOUR, CITY, mode);
    d = act.connectBudget(d, CITY, total, 'Copy of contract', file, 'commercial');
    ref.run(3, `{ const B = budgetOfContract(S.list[0], '${mode === 'run' ? 'run' : 'bud'}'); C.budget = scaleBud(B, (C.c.value / C.c.months) / B.rev); applyBudget(); }`);
    inOrder(d, CITY, ref.run(3, REF_PLAN));
  }
});

test('won bid: create, budget, HOD approval, delivery, completed', () => {
  let d = createMockData();
  const made = act.createFromBid(d, act.freeBids(d)[0], 'commercial');
  d = made.data;
  const id = made.id;
  assert.equal(id, 'TFM-27-0044');
  assert.equal(act.freeBids(d).length, 1);
  assert.ok(stageChecks(d, act.contractOf(d, id), 0).every((c) => c.done));
  d = act.connectBid(act.toBudgetStage(d, id, 'commercial'), id, d.wonBids[1], false, 'commercial');
  d = act.sendBudget(d, id, 'commercial');
  assert.deepEqual(waitingFor(d, 'headFinance').filter((w) => w.kind === 'budget'), []);
  d = act.answerShare(d, `${id}-01`, 'Approved', 'hodSoft');
  assert.equal(status(d, id), 'Waiting');
  d = act.answerShare(d, `${id}-02`, 'Approved', 'hodMep');
  assert.equal(status(d, id), 'Ready');
  d = act.activate(d, id, 'commercial');
  assert.equal(nextStep(d, act.contractOf(d, id))?.role, 'finance');
  for (let i = 0; i < 24; i++) d = act.postActuals(d, id, 'finance');
  assert.equal(act.contractOf(d, id).monthsPosted, 24);
  assert.equal(nextStep(d, act.contractOf(d, id))?.role, 'commercial');
  d = act.complete(d, id, 'commercial');
  assert.equal(nextStep(d, act.contractOf(d, id)), null);
});

test('a budget goes to one HOD after the other', () => {
  const made = act.createFromBid(createMockData(), act.freeBids(createMockData())[0], 'commercial');
  const id = made.id;
  let d = act.connectBid(act.toBudgetStage(made.data, id, 'commercial'), id, made.data.wonBids[1], false, 'commercial');
  d = act.sendBudget(d, id, 'commercial');
  const waits = (role: 'hodSoft' | 'hodMep') => waitingFor(d, role).filter((w) => w.contract.id === id).length;
  assert.deepEqual([waits('hodSoft'), waits('hodMep')], [1, 0]);
  assert.equal(act.answerShare(d, `${id}-02`, 'Approved', 'hodMep'), d, 'not their turn');
  const sent = d;
  d = act.answerShare(d, `${id}-01`, 'Approved', 'hodSoft');
  assert.deepEqual([waits('hodSoft'), waits('hodMep')], [0, 1]);
  d = act.answerShare(d, `${id}-02`, 'Rejected', 'hodMep', 'Too low');
  assert.equal(status(d, id), 'Draft');
  d = act.sendBudget(d, id, 'commercial');
  assert.deepEqual([waits('hodSoft'), waits('hodMep')], [1, 0], 'starts again with the first');
  d = act.answerShare(sent, `${id}-01`, 'Rejected', 'hodSoft', 'Too low');
  assert.deepEqual([waits('hodSoft'), waits('hodMep')], [0, 0]);
});

test('a budget with no signed bid goes to the Head of Finance last', () => {
  const start = () => {
    let d = act.toBudgetStage(createMockData(), CITY, 'commercial');
    d = act.connectBudget(d, CITY, act.sampleExcelBudget(act.contractOf(d, CITY)), 'Excel upload', 'x.xlsx', 'commercial');
    return act.sendBudget(d, CITY, 'commercial');
  };
  let d = start();
  assert.equal(waitingFor(d, 'headFinance').filter((w) => w.contract.id === CITY).length, 0);
  assert.equal(act.answerFinance(d, CITY, 'Approved', 'headFinance'), d, 'not their turn');
  d = act.answerShare(d, `${CITY}-01`, 'Approved', 'hodMep');
  assert.equal(status(d, CITY), 'Waiting');
  assert.ok(waitingFor(d, 'headFinance').some((w) => w.contract.id === CITY));
  assert.equal(status(act.answerFinance(d, CITY, 'Approved', 'headFinance'), CITY), 'Ready');
  d = act.answerFinance(d, CITY, 'Rejected', 'headFinance', 'Too low');
  assert.equal(status(d, CITY), 'Draft');
  d = act.answerShare(start(), `${CITY}-01`, 'Rejected', 'hodMep', 'Needs 5 more heads');
  assert.equal(d.subJobs.find((j) => j.id === `${CITY}-01`)?.rejectReason, 'Needs 5 more heads');
  assert.equal(waitingFor(d, 'headFinance').filter((w) => w.contract.id === CITY).length, 0);
});

test('requests follow their route, one role at a time', () => {
  let d = act.requestWorkingCapital(createMockData(), HARBOUR, `${HARBOUR}-01`, 300, 'Client pays late', 'hodSoft');
  const id = d.workingCapital[0].id;
  assert.equal(act.answerRequest(d, 'workingCapital', id, 'Approved', 'headFinance'), d, 'not their turn');
  d = act.answerRequest(d, 'workingCapital', id, 'Approved', 'headOps');
  assert.equal(openBook(d, HARBOUR).approvedWorkingCapital, 800);
  d = act.answerRequest(d, 'workingCapital', id, 'Approved', 'headFinance');
  assert.equal(openBook(d, HARBOUR).approvedWorkingCapital, 1100);
  assert.ok(!openAlerts(d, 'commercial').some((a) => a.contract.id === HARBOUR && a.kind === 'workingCapital'));

  const ask = { subJobId: `${HARBOUR}-02`, role: 'Technicians', headcount: 5, costPerHead: 3.5, from: 4 };
  const effect = act.staffEffect(d, HARBOUR, ask);
  d = act.requestStaff(d, HARBOUR, ask, 'hodMep');
  d = act.answerRequest(d, 'staff', d.staff[0].id, 'Approved', 'headOps');
  assert.equal(computePnl(openBook(d, HARBOUR), ask.subJobId).forecastPct, effect.after.forecastPct);

  // Harbour 01 is 138.1K over on 4,896K of revenue: under 3%, so Commercial alone. 02 has the seeded 520K to Finance.
  d = act.answerRequest(d, 'revisions', 'REV-0001', 'Approved', 'headFinance');
  assert.equal(d.revisions[0].status, 'Approved');
  d = act.requestRevision(d, HARBOUR, `${HARBOUR}-01`, 'hodSoft');
  const r = d.revisions[1];
  assert.equal(r.steps.length, r.amount > 4896 * 0.03 ? 2 : 1);
});

test('adjust, undo, and no undo after another change', () => {
  const start = createMockData();
  const a = { view: 'all', line: 'ot' as const, how: 'reduce' as const, amount: 100, from: 2, to: 4, reason: 'Fewer shifts' };
  let d = act.applyAdjustment(start, HARBOUR, a, 'commercial');
  assert.ok(Math.abs(d.changes[0].effect - 100) < 0.5);
  assert.deepEqual(act.undoAdjustment(d, HARBOUR, 'commercial').forecast, start.forecast);
  d = act.editForecast(d, HARBOUR, (x) => setMonth(x, HARBOUR, 'all', 'mat', 5, 10, 'commercial'));
  assert.equal(act.undoAdjustment(d, HARBOUR, 'commercial'), d);
});

test('revenue gap: ask, explain, done', () => {
  let d = createMockData();
  const g = act.gapOf(d, HARBOUR)!;
  assert.equal(g.total, round1(g.plan - g.billed));
  d = act.askGap(d, HARBOUR, g.month, 'commercial');
  assert.ok(waitingFor(d, 'hodMep').some((w) => w.kind === 'gap'));
  d = act.explainGap(d, HARBOUR, g.month, { deductions: g.total - 2 }, 'hodSoft');
  assert.ok(waitingFor(d, 'hodSoft').some((w) => w.kind === 'gap'));
  d = act.explainGap(d, HARBOUR, g.month, { creditNotes: 2 }, 'hodSoft');
  assert.ok(!waitingFor(d, 'hodSoft').some((w) => w.kind === 'gap'));
});

test('deleting a contract leaves nothing behind', () => {
  const d = act.deleteContract(createMockData(), HARBOUR);
  assert.ok(!JSON.stringify(d).includes(HARBOUR));
});

test('a fix never cuts more than is forecast, and shows as applied until the target is reached', () => {
  const start = createMockData();
  assert.equal(marginState(start, HARBOUR, 'all'), 'bad');
  const a = { view: 'all', line: 'ot' as const, how: 'reduce' as const, amount: 536.4, from: 2, to: 4, reason: '' };
  const most = canCut(openBook(start, HARBOUR), a);
  const part = act.applyAdjustment(start, HARBOUR, a, 'commercial');
  assert.ok(most < 536.4 && Math.abs(part.changes[0].effect - most) < 0.5);
  assert.equal(part.changes[0].text, `Overtime reduced by ${formatNumber(most)}`);
  assert.equal(marginState(part, HARBOUR, 'all'), 'warn');
  assert.equal(marginState(act.applyAdjustment(start, HARBOUR, { ...a, line: 'manpower', to: 11 }, 'commercial'), HARBOUR, 'all'), 'good');
  assert.equal(marginState(act.applyAdjustment(start, HARBOUR, { ...a, how: 'increase' }, 'commercial'), HARBOUR, 'all'), 'bad');
});

test('closing the whole gap reaches the target on every contract, also after a first fix', () => {
  const start = createSampleData();
  for (const c of start.contracts.filter((x) => x.status === 'Active' && marginState(start, x.id, 'all') === 'bad')) {
    const a = { view: 'all', line: 'manpower' as const, how: 'reduce' as const, amount: 0, from: c.monthsPosted, to: 11, reason: '' };
    for (const first of [0, 7.3, 20]) {
      const d = first ? act.applyAdjustment(start, c.id, { ...a, line: 'dep', amount: first }, 'commercial') : start;
      const done = act.applyAdjustment(d, c.id, { ...a, amount: cutToTarget(d, c.id, a, 'commercial') }, 'commercial');
      const gap = computePnl(openBook(done, c.id), 'all').gapAtEnd;
      assert.ok(gap > -0.05 && gap < 5, `${c.name} after ${first}: ${gap}`);
      assert.equal(marginState(done, c.id, 'all'), 'good');
    }
  }
});

test('an adjustment is applied in full, and still counts after its months are posted', () => {
  const start = createSampleData();
  const id = 'TFM-27-0019';
  const gap = (d: PnlData, view = 'all') => computePnl(openBook(d, id), view).gapAtEnd;
  for (const view of ['all', `${id}-03`]) for (const line of ['manpower', 'mat', 'dep'] as const) for (const how of ['reduce', 'increase'] as const) {
    const a = { view, line, how, amount: 30, from: 2, to: 11, reason: '' };
    const effect = gap(act.applyAdjustment(start, id, a, 'commercial'), view) - gap(start, view);
    assert.ok(Math.abs(effect - (how === 'reduce' ? 30 : -30)) < 0.15, `${view} ${line} ${how}: ${effect}`);
  }
  const a = { view: 'all', line: 'manpower' as const, how: 'reduce' as const, amount: 0, from: 2, to: 11, reason: '' };
  let d = act.applyAdjustment(start, id, { ...a, amount: cutToTarget(start, id, a, 'commercial') }, 'commercial');
  for (let m = 2; m < 12; m++) {
    d = act.postActuals(d, id, 'finance');
    assert.equal(marginState(d, id, 'all'), 'good', `after posting month ${m + 1}: ${gap(d)}`);
  }
});
