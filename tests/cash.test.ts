import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMockData, createSampleData } from '../src/data/mockData.ts';
import { postNextMonth } from '../src/data/postActuals.ts';
import { connectBid, createFromBid, toBudgetStage, updateSubJob } from '../src/lib/pnl/actions.ts';
import { computeAlerts, computeBilling, computePnl, openBook } from '../src/lib/pnl/calc.ts';
import { setCollection } from '../src/lib/pnl/forecast.ts';
import { round1, sum } from '../src/lib/pnl/format.ts';
import { subJobBudget } from '../src/lib/pnl/stages.ts';
import type { PnlData } from '../src/types/pnl.ts';

const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.051, `${what}: ${a} vs ${b}`);
const NORTH = 'SS-27-0031';
const HARBOUR = 'TFM-27-0012';
const pnl = (d: PnlData, id: string, view = 'all') => computePnl(openBook(d, id), view);

test('a month is collected in full when it ends, unless someone types another amount', () => {
  const d = createMockData();
  const p = pnl(d, NORTH);
  p.collected.forEach((v, m) => near(v, m < p.posted ? p.revenue[m] : p.revenueBudget[m], `month ${m}`));
  assert.equal(p.workingCapitalNeeded, 0);
  const next = pnl(setCollection(d, NORTH, 'all', 5, 0), NORTH);
  assert.equal(next.collected[5], 0);
  near(next.netCash[5], -next.totalCost[5], 'nothing collected');
  assert.throws(() => setCollection(d, NORTH, 'all', 0, 10), /read only/);
});

test('a shortage is shown as working capital required and covered in the next month', () => {
  let d = createMockData();
  for (const m of [3, 4]) d = setCollection(d, NORTH, 'all', m, 0);
  const p = pnl(d, NORTH);
  assert.ok(p.capitalRequired[3] > 0 && p.capitalRequired[4] > 0);
  near(p.balance[4], p.netCash[4], 'the month after a shortage starts from zero');
  // What is added month by month is the same as the lowest point of the cash
  near(sum(p.capitalRequired), p.workingCapitalNeeded, 'total');
  assert.equal(p.lowestCashAt, 4);
});

test('a parent amount is split across sub-jobs and stays when the month is posted', () => {
  let d = setCollection(createMockData(), HARBOUR, 'all', 2, 777.7);
  near(pnl(d, HARBOUR).collected[2], 777.7, 'typed');
  near(sum(openBook(d, HARBOUR).subJobs.map((j) => pnl(d, HARBOUR, j.id).collected[2])), 777.7, 'sub-jobs');
  d = postNextMonth(d, HARBOUR);
  near(pnl(d, HARBOUR).collected[2], 777.7, 'posted');
});

test('Harbour Tower has a late payment: it needs working capital above the approved amount', () => {
  const d = createSampleData();
  const p = pnl(d, HARBOUR);
  assert.equal(p.collected[1], 0);
  near(p.collected[2], p.revenue[1] + p.revenueBudget[2], 'both months in March');
  const bill = computeBilling(p);
  near(bill.toCollect, p.revenue[1], 'February is still open');
  assert.ok(computeAlerts(openBook(d, HARBOUR), p).some((a) => a.kind === 'workingCapital'));
});

test('the cost a month of a sub-job can be typed, and stays when the shares change', () => {
  const start = createSampleData();
  const bid = start.wonBids.find((b) => b.id === 'OPP-26-0437')!;
  const made = createFromBid(start, bid, 'commercial');
  let d = connectBid(toBudgetStage(made.data, made.id, 'commercial'), made.id, bid, false, 'commercial');
  const cost = (id: string) => subJobBudget(openBook(d, made.id), id).cost;
  const [one, two] = d.subJobs.filter((j) => j.contractId === made.id).map((j) => j.id);
  const other = cost(two);
  d = updateSubJob(d, made.id, one, { monthlyCost: 250.5 });
  near(cost(one), 250.5, 'typed'); near(cost(two), other, 'the other one stays');
  d = updateSubJob(d, made.id, one, { revenueShare: 60 });
  near(cost(one), 250.5, 'after a new share');
  d = updateSubJob(d, made.id, one, { monthlyCost: 0 });
  near(cost(one), 0, 'zero');
  d = updateSubJob(d, made.id, one, { revenueShare: 0, monthlyCost: 40 });
  near(cost(one), 40, 'no share yet');
  d = connectBid(d, made.id, bid, false, 'commercial');
  assert.ok(d.subJobs.every((j) => j.monthlyCost === undefined));
});

test('the forecast repeats the average of the posted months: 4.5 saved a month is 108 in 24 months', () => {
  const start = createSampleData();
  const bid = start.wonBids.find((b) => b.id === 'OPP-26-0437')!;
  const made = createFromBid(start, bid, 'commercial');
  let d = connectBid(toBudgetStage(made.data, made.id, 'commercial'), made.id, bid, false, 'commercial');
  d = postNextMonth(d, made.id);
  const mp = pnl(d, made.id).drivers[0];
  console.log('manpower', round1(mp.budget[0]), round1(mp.values[0]), round1(sum(mp.values.slice(1))), round1(sum(mp.values)), round1(mp.over));
  near(mp.over, (mp.values[0] - mp.budget[0]) * 24, 'difference');
});
