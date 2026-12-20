/** Runs the calculation code inside reference/pnl-prototype.html, so tests compare against the prototype itself. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const lines = readFileSync(new URL('../reference/pnl-prototype.html', import.meta.url), 'utf8').split('\n');
const from = (start: string, end: string) => {
  const a = lines.findIndex((l) => l.startsWith(start));
  const b = lines.findIndex((l, i) => i >= a && l.startsWith(end));
  if (a < 0 || b < 0) throw new Error(`The prototype changed: cannot find "${start}" to "${end}"`);
  return lines.slice(a, b).join('\n');
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Reference {
  list: any[];
  /** Run one expression with a contract selected. Names are the prototype's own: pl, sheetCalc, twoAlerts… */
  run: (contract: number, code: string) => any;
}

export function loadReference(): Reference {
  const code = [
    from('const $ = ', 'const story = '),
    from('const LIMIT = ', 'const revBox = '),
    from('const DRV = ', 'const sheet = '),
    from('const adjLines = ', 'const adjPreview = '),
    from('const link = ', 'const canStep = '),
    from('const CMP = ', '// ---------- adjust forecast'),
    from('const SHR = ', 'const budgetFromD365'),
    from('const budgetOfContract = ', 'const bidPick = '),
    from('const applyBudget = ', 'const step2Simple = '),
    from('const BIDS = ', 'const bidCost = '),
    'EXPOSE((i, code) => { C = S.list[i]; return eval(code); }, S.list);',
  ].join('\n');
  let out: Reference | undefined;
  vm.runInNewContext(code, {
    document: { getElementById: () => null },
    localStorage: { getItem: () => null, setItem: () => {} },
    EXPOSE: (run: Reference['run'], list: any[]) => { out = { run, list }; },
  });
  if (!out) throw new Error('The prototype code did not run');
  return out;
}
