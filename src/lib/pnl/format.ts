/** Numbers and months as the prototype writes them. Amounts are in AED thousand. */
import type { Contract, Month } from '../../types/pnl.ts';
import { DIRHAM } from '../format.ts';

/** For captions and labels: "(dirham sign) thousand" */
export const THOUSAND = `${DIRHAM}\u00A0thousand`;

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const sum = (a: number[]) => a.reduce((t, v) => t + v, 0);

const signed = (n: number, text: string) => (n < 0 ? '−' : '') + text;
/** 1021.7 → "1,021.7K" after the dirham sign */
export const formatK = (n: number) => signed(n, `${DIRHAM}\u202F${Math.abs(round1(n)).toLocaleString('en-US')}K`);
/** The same without decimals, for tiles and narrow columns */
export const formatWholeK = (n: number) => formatK(Math.round(n));
/** 1021.7 → "1,022" */
export const formatNumber = (n: number) => signed(n, Math.abs(Math.round(n)).toLocaleString('en-US'));
/** 320.5 → "320.5", 325 → "325": for tables where people add up the figures */
export const formatExact = (n: number) => signed(round1(n), Math.abs(round1(n)).toLocaleString('en-US'));
/** 13.94 → "13.9%" */
export const formatPercent = (n: number) => signed(n, `${Math.abs(round1(n))}%`);

const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parts = (m: Month) => [Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1] as const;

/** Month number `index` of the contract, counted from 0. One past the end is "After the end". */
export function monthAt(c: Pick<Contract, 'startMonth'>, index: number): Month {
  const [y, m] = parts(c.startMonth);
  const total = y * 12 + m + index;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`;
}
export function monthIndex(c: Pick<Contract, 'startMonth'>, month: Month): number {
  const [y0, m0] = parts(c.startMonth);
  const [y, m] = parts(month);
  return (y - y0) * 12 + m - m0;
}
/** "Mar 27" */
export const monthShort = (m: Month) => `${NAMES[parts(m)[1]]} ${String(parts(m)[0]).slice(2)}`;
/** "Mar 2027" */
export const monthLong = (m: Month) => `${NAMES[parts(m)[1]]} ${parts(m)[0]}`;
