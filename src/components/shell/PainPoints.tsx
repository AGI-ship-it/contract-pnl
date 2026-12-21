import { Button, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { CircleCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HEADING_FONT } from '../../design/type';
import type { DeliveryTab } from '../contracts/ContractForm';

const section = (name: string) => () => document.querySelector<HTMLElement>(`main section[aria-label="${name}"]`);

/** What the team asked for in the call of 21 December 2026, and the place that answers it. */
const POINTS: { pain: string; answer: string; where: string; tab: DeliveryTab; find: () => HTMLElement | null }[] = [
  { pain: 'We cannot see the whole contract in one place.', answer: 'Full year has budget, actual, forecast and difference in one table. Every month is next to it, like Excel.', where: 'P&L, Full year', tab: 'pnl', find: section('Full contract') },
  { pain: 'We cannot trace where a number comes from.', answer: 'Point at the i icon. It shows the sum behind the forecast, with the numbers of this contract.', where: 'P&L, i icon next to Forecast', tab: 'pnl', find: () => document.querySelector<HTMLElement>('main button[aria-label="About Forecast"]')?.closest('th') ?? null },
  { pain: 'We do not know if we are on track.', answer: 'One card has the target, the margin to date and the forecast. Green is on target, red is below.', where: 'P&L, Margin against target', tab: 'pnl', find: section('Margin against target') },
  { pain: 'We cannot plan our cash.', answer: 'One table has what the client pays, what we spend and what is left. Type a new amount and it updates.', where: 'Billing and cash, Cash by month', tab: 'billing', find: section('Cash by month') },
  { pain: 'We do not know when we need extra money.', answer: 'The chart has the lowest month. The message below it says how much working capital is required.', where: 'Billing and cash, Cash position', tab: 'billing', find: section('Cash position over the contract') },
];

const useStyles = makeStyles({
  card: {
    position: 'fixed', right: '24px', bottom: '24px', zIndex: 900, width: '340px', boxSizing: 'border-box', padding: '16px 18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px',
    backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorBrandStroke1}`, boxShadow: tokens.shadow28,
  },
  top: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', lineHeight: '16px', color: tokens.colorNeutralForeground3 },
  pain: { margin: 0, fontFamily: HEADING_FONT, fontSize: '17px', lineHeight: '23px', fontWeight: tokens.fontWeightSemibold },
  answer: { display: 'flex', gap: '10px', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--delta-up)', fontSize: '13px', lineHeight: '19px', '& > svg': { flexShrink: 0, marginTop: '1px', color: tokens.colorStatusSuccessForeground1 }, '& p': { margin: 0 }, '& small': { display: 'block', marginTop: '4px', fontSize: '12px', color: tokens.colorNeutralForeground2 } },
  foot: { display: 'flex', alignItems: 'center', gap: '8px' },
  steps: { display: 'flex', gap: '4px', marginRight: 'auto' },
  step: { width: '24px', height: '24px', padding: 0, borderRadius: '50%', border: 'none', cursor: 'pointer', font: 'inherit', fontSize: '12px', backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground2, ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '1px' } },
  stepOn: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand },
});

/** A short tour for demos: each pain point, its answer, and a ring around the place on the page. */
export function PainPoints({ onShow, onClose }: { /** Opens that tab of the example contract */ onShow: (tab: DeliveryTab) => void; onClose: () => void }) {
  const s = useStyles();
  const [at, setAt] = useState(0);
  const point = POINTS[at];
  const show = useRef(onShow);
  const close = useRef(onClose);
  useEffect(() => { show.current = onShow; close.current = onClose; });

  // The first step always opens the example contract, the others only when their place is not on the page
  const started = useRef(false);
  useEffect(() => {
    if (!started.current || !point.find()) show.current(point.tab);
    started.current = true;
    let ringed: HTMLElement | null = null;
    const clear = () => { if (ringed) { ringed.style.outline = ''; ringed.style.outlineOffset = ''; ringed.style.scrollMarginTop = ''; } };
    const ring = () => {
      const el = point.find();
      if (el === ringed) return;
      const first = !ringed;
      clear();
      ringed = el;
      if (!el) return;
      el.style.outline = `3px solid ${tokens.colorBrandStroke1}`;
      // Inside a heading cell: its table cuts off what is around it
      el.style.outlineOffset = el.tagName === 'TH' ? '-3px' : '2px';
      // On top of the room main already leaves for the contract header
      el.style.scrollMarginTop = '24px';
      if (first) el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    ring();
    // The page can draw this place later, or again
    const main = document.querySelector('main');
    const watch = new MutationObserver(ring);
    if (main) watch.observe(main, { childList: true, subtree: true });
    return () => { watch.disconnect(); clear(); };
  }, [point]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) close.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const last = at === POINTS.length - 1;
  return (
    <section className={s.card} aria-label="What this solves">
      <div className={s.top}><span>Pain point {at + 1} of {POINTS.length}</span><Button appearance="subtle" size="small" icon={<X size={16} />} aria-label="Close" onClick={onClose} /></div>
      <div aria-live="polite">
        <h2 className={s.pain}>{point.pain}</h2>
      </div>
      <div className={s.answer}><CircleCheck size={17} /><div><p>{point.answer}</p><small>{point.where}</small></div></div>
      <div className={s.foot}>
        <span className={s.steps}>{POINTS.map((p, i) => <button key={p.pain} type="button" aria-label={`Pain point ${i + 1}: ${p.pain}`} aria-current={i === at ? 'step' : undefined} className={mergeClasses(s.step, i === at && s.stepOn)} onClick={() => setAt(i)}>{i + 1}</button>)}</span>
        {at > 0 && <Button size="small" onClick={() => setAt(at - 1)}>Back</Button>}
        <Button size="small" appearance="primary" onClick={() => (last ? onClose() : setAt(at + 1))}>{last ? 'Done' : 'Next'}</Button>
      </div>
    </section>
  );
}
