import { Button, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, Field, Input, OverlayDrawer, Radio, RadioGroup, makeStyles, tokens } from '@fluentui/react-components';
import { X } from 'lucide-react';
import { useState } from 'react';
import { viewName } from '../../lib/pnl/access';
import { ADJUST_LINES, applyAdjustment } from '../../lib/pnl/actions';
import { computePnl, openBook, type Pnl, type View } from '../../lib/pnl/calc';
import { adjustmentError, canCut, cutToTarget, previewAdjustment, type Adjustment } from '../../lib/pnl/forecast';
import { formatNumber, formatPercent, monthAt, monthLong, round1, THOUSAND } from '../../lib/pnl/format';
import { useNotify } from '../../lib/toast';
import { usePnl } from '../../state/pnlStore';
import type { Contract } from '../../types/pnl';
import { Notice, Pick, cx, useParts } from '../pnl/parts';

const useStyles = makeStyles({
  drawer: { width: '460px', maxWidth: '95vw' },
  body: { display: 'flex', flexDirection: 'column', gap: '18px', paddingTop: '4px', paddingBottom: '16px' },
  footer: { borderTop: `1px solid ${tokens.colorNeutralStroke2}`, justifyContent: 'flex-end' },
});

/** Change many months at once, with the effect shown before it is applied. */
export function AdjustPanel({ contract: c, view, start, onClose }: { contract: Contract; view: View; start: Partial<Adjustment>; onClose: () => void }) {
  const s = useStyles();
  const t = useParts();
  const { data, role, update } = usePnl();
  const notify = useNotify();
  const first = c.monthsPosted;
  const last = c.months - 1;
  const [a, setA] = useState<Adjustment>({ view, line: 'ot', how: 'reduce', amount: 0, from: first, to: Math.min(last, first + 2), reason: '', ...start });
  const [amount, setAmount] = useState(String(a.amount));
  const set = (patch: Partial<Adjustment>) => setA({ ...a, ...patch });
  const b = openBook(data, c.id);
  const error = adjustmentError(b, a);
  const revenue = a.line === 'rev';
  // Preview as soon as the numbers are there, even before the reason
  const ready = !adjustmentError(b, { ...a, reason: 'x' });
  const now = computePnl(b, view);
  const after = ready ? previewAdjustment(data, c.id, { ...a, reason: a.reason || 'x' }, role).after : now;
  const gap = round1(-now.gapAtEnd);
  const most = canCut(b, a);
  const tooMuch = a.how === 'reduce' && a.amount > most + 0.05;
  const count = a.to - a.from + 1;
  const options = (from: number) => Array.from({ length: last - from + 1 }, (_, i) => ({ key: String(from + i), label: monthLong(monthAt(c, from + i)) }));
  const end = (p: Pnl) => p.accMargin[p.n - 1];

  const row = (name: string, before: string, next: string, better: number) => <tr key={name}><td>{name}</td><td className="n">{before}</td><td className={cx('n', better > 0.5 ? 'good' : better < -0.5 && 'bad')}><b>{next}</b></td></tr>;
  const apply = () => {
    if (error) return;
    const effect = end(after) - end(now);
    update((d) => applyAdjustment(d, c.id, a, role));
    notify('Applied', Math.abs(effect) < 0.5 ? 'The forecast margin stays the same.' : `Forecast margin ${effect > 0 ? 'up' : 'down'} ${formatNumber(Math.abs(effect))}.`);
    onClose();
  };
  return (
    <OverlayDrawer className={s.drawer} position="end" open onOpenChange={(_, d) => !d.open && onClose()}>
      <DrawerHeader><DrawerHeaderTitle action={<Button appearance="subtle" aria-label="Close" icon={<X />} onClick={onClose} />}>Adjust the forecast</DrawerHeaderTitle></DrawerHeader>
      <DrawerBody className={s.body}>
        <p className={t.muted}>{viewName(data, c, view)}. Pick what to change, by how much, and in which months. Nothing changes until you apply.</p>
        <Pick field label="1. What" value={a.line} options={ADJUST_LINES.map((l) => ({ key: l.key, label: l.name }))} onChange={(line) => set({ line })} />
        <Field label="2. Change">
          <RadioGroup layout="horizontal" value={a.how} onChange={(_, d) => set({ how: d.value as Adjustment['how'] })}>
            <Radio value="reduce" label={revenue ? 'Lower by' : 'Reduce by'} /><Radio value="increase" label={revenue ? 'Raise by' : 'Increase by'} /><Radio value="budget" label="Set back to budget" />
          </RadioGroup>
        </Field>
        {a.how !== 'budget' && (
          <Field label={`Amount, ${THOUSAND}, in total`} hint={count > 1 ? `Spread over ${count} months: about ${formatNumber(a.amount / count)} a month.` : 'All in one month.'}
            validationState={tooMuch ? 'warning' : 'none'} validationMessage={tooMuch ? `Only ${formatNumber(most)} is forecast here, so no more than that can be cut. Pick more months or another line.` : undefined}>
            <span className={t.row}>
              <Input inputMode="decimal" style={{ width: 130 }} aria-label={`Amount, ${THOUSAND}, in total`} value={amount} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} onChange={(_, d) => { setAmount(d.value); set({ amount: Math.max(0, Number(d.value.replace(/,/g, '')) || 0) }); }} />
              {gap > 0.5 && !revenue && a.how === 'reduce' && <Button size="small" onClick={() => { const cut = cutToTarget(data, c.id, a, role); setAmount(String(cut)); set({ amount: cut }); }}>Use the gap to target: {formatNumber(gap)}</Button>}
            </span>
          </Field>
        )}
        <div className={t.two}>
          <Pick field label="3. From" value={String(a.from)} options={options(first)} onChange={(v) => set({ from: Number(v), to: Math.max(Number(v), a.to) })} />
          <Pick field label="To" value={String(a.to)} options={options(a.from)} onChange={(v) => set({ to: Number(v) })} />
        </div>
        <Field label={revenue ? '4. Reason' : '4. How (optional)'} required={revenue} hint={revenue ? 'Revenue changes need a reason.' : undefined}>
          <Input value={a.reason} placeholder={revenue ? 'For example: the client reduced the scope from July' : 'For example: move two relievers from Marina instead of overtime'} onChange={(_, d) => set({ reason: d.value })} onKeyDown={(e) => { if (e.key === 'Enter') apply(); }} />
        </Field>
        <section className={t.box} aria-label="What it changes">
          <h3 className={t.title}>What it changes</h3>
          <table className={t.table}>
            <thead><tr><th aria-label="Figure" /><th className="n">Now</th><th className="n">After</th></tr></thead>
            <tbody>
              {row('Forecast margin', `${formatNumber(end(now))} · ${formatPercent(now.forecastPct)}`, `${formatNumber(end(after))} · ${formatPercent(after.forecastPct)}`, end(after) - end(now))}
              {row('Against budget', formatNumber(now.gapAtEnd), formatNumber(after.gapAtEnd), after.gapAtEnd >= -0.5 ? 1 : 0)}
              {row('Working capital needed', formatNumber(now.workingCapitalNeeded), formatNumber(after.workingCapitalNeeded), now.workingCapitalNeeded - after.workingCapitalNeeded)}
              {row('Margin alert', now.gapAtEnd < -0.5 ? 'On' : 'Off', after.gapAtEnd < -0.5 ? 'On' : 'Off', after.gapAtEnd >= -0.5 ? 1 : 0)}
            </tbody>
          </table>
          {ready && gap > 0.5 && (after.gapAtEnd < -0.5
            ? <Notice tone="warn">Still {formatNumber(-after.gapAtEnd)} short of the target after this.</Notice>
            : <Notice tone="good">This reaches the target margin.</Notice>)}
        </section>
      </DrawerBody>
      <DrawerFooter className={s.footer}>{error && <span className={t.muted} role="status" style={{ marginRight: 'auto', alignSelf: 'center' }}>{error}</span>}<Button onClick={onClose}>Cancel</Button><Button appearance="primary" disabled={!!error} title={error ?? undefined} onClick={apply}>Apply to the forecast</Button></DrawerFooter>
    </OverlayDrawer>
  );
}
