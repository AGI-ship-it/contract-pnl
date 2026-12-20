import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMockData } from '../src/data/mockData.ts';
import { postNextMonth } from '../src/data/postActuals.ts';
import { computeAlerts, computeBilling, computePnl, openBook, revisionRoute } from '../src/lib/pnl/calc.ts';
import { adjustForecast, previewAdjustment, resetForecast, setMonth, setMonthsLeft, type Adjustment } from '../src/lib/pnl/forecast.ts';
import { monthAt, monthIndex, monthShort, round1 } from '../src/lib/pnl/format.ts';
import type { CostLineKey, PnlData } from '../src/types/pnl.ts';
import { loadReference, type Reference } from './reference.ts';

/** The app writes the dirham sign before amounts. The prototype does not. */
const SIGN = '\u20C3\u202F';

const IDS = ['TFM-27-0012', 'SS-27-0031', 'TFM-27-0015', 'TFM-27-0016'];
const HARBOUR = IDS[0];

function close(actual: unknown, expected: unknown, label: string) {
  if (Array.isArray(expected) || (expected && typeof (expected as number[]).length === 'number' && typeof expected !== 'string')) {
    const a = actual as number[]; const e = expected as number[];
    assert.equal(a.length, e.length, `${label}: length`);
    for (let i = 0; i < e.length; i++) close(a[i], e[i], `${label}[${i}]`);
  } else if (typeof expected === 'number') {
    assert.ok(typeof actual === 'number' && Math.abs(actual - expected) < 1e-6, `${label}: got ${actual}, prototype has ${expected}`);
  } else assert.equal(actual, expected, label);
}

/** Every number of every view of every contract, against the prototype. */
function matches(data: PnlData, ref: Reference, when: string) {
  IDS.forEach((id, c) => {
    const b = openBook(data, id);
    for (const [view, rv] of [['all', "'all'"], ...b.subJobs.map((j, i) => [j.id, String(i)])]) {
      const at = `${when} · ${id} · ${view}`;
      const p = computePnl(b, view);
      const x = ref.run(c, `sheetCalc(${rv})`);
      const r = x.p;
      const rows: [string, unknown, unknown][] = [
        ['revenue', p.revenue, r.rev], ['revenue budget', p.revenueBudget, r.revB], ['cost', p.totalCost, r.tc], ['cost budget', p.totalBudget, r.tb],
        ['margin', p.margin, x.mg], ['margin budget', p.marginBudget, x.mgB], ['acc margin', p.accMargin, x.cum], ['acc margin budget', p.accMarginBudget, x.cumB],
        ['target %', p.targetPct, x.tmB], ['forecast %', p.forecastPct, x.tmF], ['to date %', p.toDatePct ?? 0, r.mTD], ['gap', p.gapAtEnd, x.gapEnd], ['over budget', p.overBudget, r.C - r.CB],
        ['invoiced', p.invoiced, x.inv], ['net cash', p.netCash, x.netc], ['acc cash', p.accCash, x.cumc],
        ['working capital', p.workingCapitalNeeded, Math.abs(x.wcNeed)], ['lowest month', p.lowestCashAt, x.lowAt], ['cash margin', p.cashMarginPct, x.cashIn], ['late cash margin', p.cashMarginLatePct, x.cashAll],
      ];
      for (const l of Object.keys(r.cost) as CostLineKey[]) rows.push([`cost ${l}`, p.cost[l], r.cost[l]], [`budget ${l}`, p.costBudget[l], r.bud[l]]);
      p.drivers.forEach((d, i) => rows.push([`driver ${d.key}`, d.name, x.drv[i].t], [`${d.key} over`, d.over, x.drv[i].over], [`${d.key} over to date`, d.overToDate, x.drv[i].overTD]));
      const bill = computeBilling(b, p);
      rows.push(
        ['invoiced to date', bill.invoicedToDate, r.invTD], ['collected', bill.collectedToDate, r.colTD], ['receivables', bill.receivables, r.ar], ['wip', bill.wip, r.wip], ['payables', bill.payables, r.apay],
        ['wc required', bill.workingCapitalRequired, r.wc], ['collections', bill.collected, r.col], ['paid out', bill.paidOut, r.out], ['cash position', bill.accCash, r.cash], ['peak need', bill.peakCashNeed, Math.abs(r.need)],
        ['approved wc', b.approvedWorkingCapital, ref.run(c, 'wcApproved()')],
      );
      const alerts = computeAlerts(b, p);
      const refAlerts = ref.run(c, `twoAlerts(sheetCalc(${rv}))`);
      rows.push(['alert count', alerts.length, refAlerts.length]);
      alerts.forEach((a, i) => rows.push(['alert title', a.title, refAlerts[i].title], ['alert text', a.text.replaceAll(SIGN, ''), refAlerts[i].text], ['alert amount', a.amount, refAlerts[i].amt]));
      const route = revisionRoute(p);
      rows.push(['revision over', route.over, ref.run(c, `r1(pl(${rv}).C - pl(${rv}).CB)`)], ['revision limit', route.limit, ref.run(c, `pl(${rv}).RB * LIMIT`)]);
      for (const [label, a, e] of rows) close(a, e, `${at} · ${label}`);
    }
  });
}

const POST = 'post(C.closed); C.jobs.forEach((x, j) => { if (C.fc[j]) Object.values(C.fc[j]).forEach((o) => delete o[C.closed]); if (C.rf[j]) delete C.rf[j][C.closed]; }); C.closed++;';

test('sample contracts match the prototype', () => matches(createMockData(), loadReference(), 'start'));

test('known figures from the prototype', () => {
  const p = computePnl(openBook(createMockData(), HARBOUR));
  assert.deepEqual([p.targetPct, p.forecastPct, p.gapAtEnd, p.workingCapitalNeeded].map(round1), [17.5, 13.9, -536.4, 1021.7]);
});

test('typed months, parent spread and months-left totals', () => {
  const ref = loadReference();
  let d = setMonth(createMockData(), HARBOUR, 'TFM-27-0012-01', 'ot', 4, 12.5, 'hodSoft');
  ref.run(0, "setMonth(0, 'ot', 4, 12.5)");
  d = setMonth(d, HARBOUR, 'all', 'mat', 5, 80, 'commercial');
  ref.run(0, "setMonth('all', 'mat', 5, 80)");
  d = setMonthsLeft(d, HARBOUR, 'all', 'sub', 1000, 'commercial');
  ref.run(0, "setRest('all', 'sub', 1000)");
  d = setMonth(d, IDS[1], 'all', 'sub', 6, 30, 'commercial'); // every current value is 0
  ref.run(1, "setMonth('all', 'sub', 6, 30)");
  matches(d, ref, 'typed');
});

test('adjust forecast: reduce, increase, back to budget, manpower and revenue', () => {
  const ref = loadReference();
  let d = createMockData();
  const steps: [Adjustment, string][] = [
    [{ view: 'all', line: 'manpower', how: 'reduce', amount: 250, from: 2, to: 8, reason: '' }, "{view:'all',l:'mpall',how:'down',amt:250,from:2,to:8}"],
    [{ view: 'TFM-27-0012-02', line: 'mat', how: 'increase', amount: 40, from: 3, to: 5, reason: '' }, "{view:1,l:'mat',how:'up',amt:40,from:3,to:5}"],
    [{ view: 'all', line: 'ot', how: 'budget', amount: 0, from: 2, to: 11, reason: '' }, "{view:'all',l:'ot',how:'bud',amt:0,from:2,to:11}"],
    [{ view: 'all', line: 'rev', how: 'reduce', amount: 90, from: 2, to: 4, reason: 'Client reduced scope' }, "{view:'all',l:'rev',how:'down',amt:90,from:2,to:4}"],
    [{ view: 'TFM-27-0012-03', line: 'dep', how: 'reduce', amount: 9999, from: 2, to: 2, reason: '' }, "{view:2,l:'dep',how:'down',amt:9999,from:2,to:2}"],
  ];
  steps.forEach(([a, code], i) => {
    d = adjustForecast(d, HARBOUR, a, 'commercial');
    ref.run(0, `adjApply(${code})`);
    matches(d, ref, `adjustment ${i + 1}`);
  });
  d = resetForecast(d, HARBOUR, 'all');
  ref.run(0, 'C.fc = {}; C.rf = {};');
  matches(d, ref, 'reset');
});

test('approved requests, then every remaining month posted', () => {
  const ref = loadReference();
  let d = createMockData();
  const ok = { status: 'Approved' as const, steps: [] };
  d = {
    ...d,
    staff: [{ ...ok, id: 'S1', subJobId: 'TFM-27-0012-02', role: 'Technicians', headcount: 5, costPerHead: 3.5, fromMonth: '2027-05-01' }, { ...ok, id: 'S2', subJobId: 'TFM-27-0012-01', role: 'Painter', headcount: 2, costPerHead: 2.5, fromMonth: '2027-03-01' }],
    workingCapital: [{ ...ok, id: 'W1', subJobId: 'TFM-27-0012-01', amount: 150 }],
    revisions: d.revisions.map((r) => ({ ...r, status: 'Approved' as const })),
  };
  ref.run(0, "C.staff.push({job:1,role:'Technicians',n:5,ctc:3.5,from:4,st:'Approved'},{job:0,role:'Painter',n:2,ctc:2.5,from:2,st:'Approved'}); C.wcr.push({amt:150,st:'Approved'}); C.rev[0].st = 'Approved';");
  d = setMonth(d, HARBOUR, 'all', 'camp', 2, 70, 'commercial');
  ref.run(0, "setMonth('all', 'camp', 2, 70)");
  matches(d, ref, 'approved');
  for (let m = 2; m < 12; m++) { d = postNextMonth(d, HARBOUR); ref.run(0, POST); matches(d, ref, `posted ${m + 1}`); }
  assert.equal(postNextMonth(d, HARBOUR), d, 'nothing left to post');
  ref.list[0].jobs.forEach((jb: { code: string; roles: [string][] }, j: number) => jb.roles.forEach(([role], k) => {
    const h = d.headcounts.find((x) => x.subJobId === `${HARBOUR}-${jb.code}` && x.role === role && x.month === '2027-12-01');
    assert.equal(h?.headcount, ref.list[0].hc[j][11][k], `heads ${jb.code} ${role}`);
  }));
});

test('rules: posted months are read only, revenue needs a reason, inputs are not changed', () => {
  const d = createMockData();
  const copy = structuredClone(d);
  assert.throws(() => setMonth(d, HARBOUR, 'all', 'mat', 1, 5, 'commercial'), /read only/);
  const rev: Adjustment = { view: 'all', line: 'rev', how: 'reduce', amount: 50, from: 2, to: 3, reason: ' ' };
  assert.throws(() => adjustForecast(d, HARBOUR, rev, 'commercial'), /reason/);
  assert.throws(() => adjustForecast(d, HARBOUR, { ...rev, reason: 'x', from: 1 }, 'commercial'), /still forecast/);
  const { before, after } = previewAdjustment(d, HARBOUR, { ...rev, reason: 'Scope' }, 'commercial');
  assert.ok(Math.abs(before.accMargin[11] - after.accMargin[11] - 50) < 0.5);
  setMonthsLeft(d, HARBOUR, 'all', 'ot', 300, 'commercial');
  assert.deepEqual(d, copy);
});

test('months cross year ends', () => {
  const c = { startMonth: '2027-11-01' };
  assert.equal(monthAt(c, 2), '2028-01-01');
  assert.equal(monthIndex(c, '2028-03-01'), 4);
  assert.equal(monthShort(monthAt(c, 2)), 'Jan 28');
});
