import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMockData } from '../src/data/mockData.ts';
import { openAlerts, visibleContracts, waitingFor } from '../src/lib/pnl/access.ts';
import { NO_SLICERS, dashboardTiles, overviewRows, trend, weighted, type Compare, type Metric, type OverviewRow, type Slicers } from '../src/lib/pnl/dashboard.ts';
import { formatNumber, round1, sum } from '../src/lib/pnl/format.ts';
import { loadReference } from './reference.ts';

const data = createMockData();
const HODS = { hodSoft: 'hod0', hodMep: 'hod1', hodHvac: 'hod2' } as const;

/** The numbers the prototype prints in its chart tooltips, in order. */
const titles = (html: string) => [...html.matchAll(/<title>(.*?)<\/title>/g)].map((m) => m[1].split(': ').pop());

test('tiles match the prototype', () => {
  const t = dashboardTiles(data, 'commercial');
  assert.deepEqual([t.contracts, ...[t.value, t.actualCost, t.invoiced, t.collected, t.workingCapital, t.toDatePct, t.forecastPct, t.targetPct].map(round1)],
    [2, 18000, 2767.2, 1769.8, 0, 1261.2, 14.8, 14.6, 18.5]);
});

test('the six charts match the prototype, for every Compare choice and filter', () => {
  const modes: [Compare, string][] = [['actual', 'act'], ['budget', 'bud'], ['delta', 'delta'], ['etc', 'etc'], ['forecast', 'fc']];
  const picks: Slicers[] = [NO_SLICERS, { ...NO_SLICERS, contracts: ['SS-27-0031'] }, { ...NO_SLICERS, services: ['MEP maintenance', 'Cleaning'] }, { ...NO_SLICERS, hods: ['hodSoft'] }];
  for (const [mode, m] of modes) for (const pick of picks) {
    const ref = loadReference();
    const f = { c: pick.contracts, s: pick.services, h: pick.hods.map((h) => HODS[h]), m };
    const expected = titles(ref.run(0, `S.ad = ${JSON.stringify(f)}; amirDash(S.list, false)`));
    const rows = overviewRows(data, 'commercial', mode, pick);
    const services = [...new Set(rows.map((r) => r.service))];
    const of = (s: string) => rows.filter((r) => r.service === s);
    const bars = (fs: ((r: OverviewRow) => number)[]) => fs.flatMap((g) => services.map((s) => sum(of(s).map(g))));
    const pct = (g: (r: OverviewRow) => number) => services.map((s) => weighted(of(s), g));
    const show = (a: number[], u = '') => a.filter((v) => Math.abs(v) >= 1e-9).map((v) => formatNumber(v) + u);
    const actual = [
      ...show(bars([(r) => r.revenue])), ...show(bars([(r) => r.cost.manpower, (r) => r.cost.sub, (r) => r.cost.mat, (r) => r.cost.oth, (r) => r.cost.shared])),
      ...show(bars([(r) => r.margin])), ...show(pct((r) => r.marginPct), '%'),
      ...show(bars([(r) => r.invoices.collected, (r) => r.invoices.notDue, (r) => r.invoices.overdue, (r) => r.invoices.toInvoice])), ...show(pct((r) => r.manpowerPct), '%'),
    ];
    assert.ok(expected.length > 5);
    assert.deepEqual(actual, expected, `${mode} ${JSON.stringify(pick)}`);
  }
});

test('trend lines match the prototype', () => {
  const metrics: [Metric, string][] = [['manpowerPct', 'mp'], ['cost', 'cost'], ['margin', 'cum'], ['cash', 'cash']];
  for (const [metric, m] of metrics) {
    const expected = titles(loadReference().run(0, `S.metric3 = '${m}'; portfolioDash(S.list)`));
    const t = trend(data, 'commercial', metric)!;
    assert.equal(t.posted, 3);
    // The prototype prints whole numbers. Compare within half a unit: exact halves (673.5) can round either way.
    const printed = expected.slice(0, 12).map((v) => Number(v!.replace('−', '-').replace(/[,%]/g, '')));
    assert.equal(t.values.length, 12);
    t.values.forEach((v, i) => assert.ok(Math.abs(v - printed[i]) <= 0.5 + 1e-6, `${metric} ${i}: ${v} against ${printed[i]}`));
  }
});

test('each role sees its own work', () => {
  assert.equal(visibleContracts(data, 'commercial').length, 4);
  assert.deepEqual(visibleContracts(data, 'hodHvac').map((c) => c.id), ['TFM-27-0012']);
  assert.deepEqual(overviewRows(data, 'hodMep', 'forecast', NO_SLICERS).map((r) => r.service), ['MEP maintenance']);
  assert.equal(round1(dashboardTiles(data, 'hodHvac').value), 4032);
  assert.equal(openAlerts(data, 'commercial').length, 3);
  assert.deepEqual(openAlerts(data, 'hodHvac'), []);
  assert.ok(openAlerts(data, 'hodSoft').every((a) => a.view !== 'all'));
  assert.deepEqual(waitingFor(data, 'headFinance').map((w) => w.text), ['Budget revision \u20C3\u202F520K']);
  assert.deepEqual(waitingFor(data, 'hodSoft').map((w) => w.text), ['Accept budget and margin: TFM-27-0015-01']);
  assert.deepEqual(waitingFor(data, 'commercial'), []);
});
