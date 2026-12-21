import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PINNED, addMoreContracts, createMockData, createSampleData } from '../src/data/mockData.ts';
import { contractFigures } from '../src/lib/pnl/list.ts';
import { manpowerRows } from '../src/lib/pnl/manpower.ts';
import { computePnl, openBook } from '../src/lib/pnl/calc.ts';
import { setMonth } from '../src/lib/pnl/forecast.ts';
import { NO_SLICERS, dashboardTiles, overviewRows, trend } from '../src/lib/pnl/dashboard.ts';
import { stageOf } from '../src/lib/pnl/stages.ts';
import { activate, budgetCost, connectBid, createFromBid, freeBids, postActuals, toBudgetStage } from '../src/lib/pnl/actions.ts';
import { COST_KEYS } from '../src/lib/pnl/reference.ts';
import { loadReference } from './reference.ts';

const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} vs ${b}`);

test('contracts list and manpower match the prototype', () => {
  const data = createMockData();
  const ref = loadReference();
  for (const i of [0, 1]) {
    const c = data.contracts[i];
    const f = contractFigures(data, 'commercial', c)!;
    const [A, ETC, inv, wc, mTD, mF, mT]: number[] = JSON.parse(ref.run(i, "(() => { const p = pl('all'); return JSON.stringify([p.A, p.ETC, p.invTD, p.wc, p.mTD, p.mF, p.mT]); })()"));
    near(f.actualCost, A, 'actual'); near(f.estimateToComplete, ETC, 'etc'); near(f.invoiced, inv, 'invoiced'); near(f.workingCapital, wc, 'wc');
    near(f.toDatePct!, mTD, 'to date'); near(f.forecastPct, mF, 'forecast'); near(f.targetPct, mT, 'target');
    const heads: number[] = JSON.parse(ref.run(i, 'JSON.stringify(C.jobs.flatMap((j, q) => j.roles.map((r, k) => C.hc[q][C.closed - 1][k])))'));
    assert.deepEqual(manpowerRows(data, c, data.subJobs.filter((j) => j.contractId === c.id).map((j) => j.id)).map((r) => r.deployed), heads);
  }
  assert.equal(contractFigures(data, 'commercial', data.contracts[2]), null);
});

test('the trend of one sub-job is its own P&L', () => {
  const t = trend(createMockData(), 'commercial', 'cost', { contractId: 'TFM-27-0012', view: 'TFM-27-0012-03' })!;
  const ref: number[] = JSON.parse(loadReference().run(0, 'JSON.stringify(sheetCalc(2).p.tc)'));
  t.values.forEach((v, m) => near(v, ref[m], `month ${m}`));
});

test('a parent total typed for one month reads back exactly', () => {
  const data = createMockData();
  for (const value of [81.8, 20, 99.9, 0.1, 0]) {
    const next = setMonth(data, 'TFM-27-0012', 'all', 'mat', 2, value, 'commercial');
    near(computePnl(openBook(next, 'TFM-27-0012'), 'all').cost.mat[2], value, `typed ${value}`);
  }
});

test('the app starts with seven contracts in delivery and eight services', () => {
  const data = createSampleData();
  const live = data.contracts.filter((c) => c.status === 'Active');
  assert.equal(live.length, 7);
  assert.equal(new Set(data.subJobs.filter((j) => live.some((c) => c.id === j.contractId)).map((j) => j.service)).size, 8);
  const figures = live.map((c) => contractFigures(data, 'commercial', c)!);
  figures.forEach((f, i) => {
    near(data.subJobs.filter((j) => j.contractId === live[i].id).reduce((t, j) => t + j.revenueShare, 0), 100, `${live[i].name} shares`);
    assert.ok(f.targetPct > 10 && f.targetPct < 30, `${live[i].name} target ${f.targetPct}`);
  });
  // Some on target, some behind
  assert.ok(figures.some((f) => f.forecastPct >= f.targetPct) && figures.some((f) => f.forecastPct < f.targetPct));
});

test('data saved earlier gets the extra contracts once and keeps its own changes', () => {
  const mine = setMonth(createMockData(), 'TFM-27-0012', 'all', 'mat', 2, 50, 'commercial');
  const added = addMoreContracts(mine);
  assert.equal(added.contracts.length, 11);
  near(computePnl(openBook(added, 'TFM-27-0012'), 'all').cost.mat[2], 50, 'kept');
  assert.deepEqual(contractFigures(added, 'commercial', added.contracts[5]), contractFigures(createSampleData(), 'commercial', createSampleData().contracts[5]));
  assert.equal(addMoreContracts(added).contracts.length, 11);
});

test('one contract of every stage is pinned, and a completed one stays out of the totals', () => {
  const data = createSampleData();
  assert.deepEqual(PINNED.map((id) => stageOf(data.contracts.find((c) => c.id === id)!)), [0, 1, 2, 3]);
  assert.equal(dashboardTiles(data, 'commercial').contracts, 7);
  assert.equal(trend(data, 'commercial', 'cost')!.values.length, 12);
  const own = trend(data, 'commercial', 'cost', { contractId: 'TFM-26-0008', view: 'all' })!;
  assert.equal(own.posted, 12);
  assert.ok(overviewRows(data, 'commercial', 'forecast', NO_SLICERS).every((r) => r.contractId !== 'TFM-26-0008'));
  assert.equal(overviewRows(data, 'commercial', 'forecast', { ...NO_SLICERS, contracts: ['TFM-26-0008'] }).length, 2);
});

test('the contract that is ready matches its signed bid, and can be activated and posted', () => {
  const data = createSampleData();
  const c = data.contracts.find((x) => x.status === 'Ready')!;
  const bid = data.wonBids.find((b) => b.id === c.wonBid)!;
  const p = computePnl(openBook(data, c.id), 'all');
  assert.equal(c.value, bid.value);
  near(p.totalBudget[0], budgetCost(bid), 'budget');
  for (const l of COST_KEYS.filter((k) => k !== 'sal')) near(p.costBudget[l][0], bid.costs[l], l);
  const live = postActuals(activate(data, c.id, 'commercial'), c.id, 'finance');
  assert.equal(live.contracts.find((x) => x.id === c.id)!.monthsPosted, 1);
});

test('every free won bid becomes a contract with its services and a sound margin', () => {
  const data = createSampleData();
  const free = freeBids(data);
  assert.equal(free.length, 8);
  assert.equal(new Set(data.wonBids.map((b) => b.id)).size, data.wonBids.length);
  for (const bid of free) {
    const made = createFromBid(data, bid, 'commercial');
    const next = connectBid(toBudgetStage(made.data, made.id, 'commercial'), made.id, bid, false, 'commercial');
    const jobs = next.subJobs.filter((j) => j.contractId === made.id);
    if (bid.services) assert.deepEqual(jobs.map((j) => j.service), bid.services.map(([v]) => v));
    near(jobs.reduce((t, j) => t + j.revenueShare, 0), 100, `${bid.name} shares`);
    const margin = 1 - budgetCost(bid) / (bid.value / bid.months);
    assert.ok(margin > 0.1 && margin < 0.25, `${bid.name} margin ${margin}`);
    assert.equal(freeBids(next).length, 7);
  }
  // Saved data gets the new bids once
  assert.equal(addMoreContracts(addMoreContracts(createMockData())).wonBids.length, data.wonBids.length);
});
