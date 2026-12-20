/** Small pieces shared by the contract form, the delivery tabs and the approval pages. */
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Dropdown, Field, Option, Radio, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { ChevronDown, ChevronRight, CircleCheck, Info, Paperclip, TriangleAlert, X } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { formatK, formatNumber } from '../../lib/pnl/format';
import { InfoTip } from './InfoTip';

export const useParts = makeStyles({
  // Boxes on the page
  box: { backgroundColor: tokens.colorNeutralBackground1, border: `1px solid ${tokens.colorNeutralStroke2}`, borderRadius: '12px', padding: '16px 18px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '12px' },
  stack: { display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 },
  row: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  between: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' },
  grow: { flex: 1 },
  title: { fontSize: '15px', lineHeight: '22px', fontWeight: tokens.fontWeightSemibold, margin: 0 },
  muted: { fontSize: '13px', lineHeight: '18px', color: tokens.colorNeutralForeground3, margin: 0 },
  text: { fontSize: '14px', lineHeight: '20px', margin: 0 },
  bad: { color: tokens.colorStatusDangerForeground1 },
  good: { color: tokens.colorStatusSuccessForeground1 },
  warn: { color: tokens.colorStatusWarningForeground1 },
  two: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '16px', alignItems: 'start' },
  fields: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px 18px' },
  // Figures
  scroll: { overflowX: 'auto' },
  table: {
    width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '13px', lineHeight: '18px', fontVariantNumeric: 'tabular-nums',
    '& th': { textAlign: 'left', fontSize: '12px', fontWeight: tokens.fontWeightSemibold, color: tokens.colorNeutralForeground3, padding: '8px 10px', backgroundColor: tokens.colorNeutralBackground3, verticalAlign: 'bottom', whiteSpace: 'nowrap' },
    '& th:first-child': { borderRadius: '8px 0 0 8px' },
    '& th:last-child': { borderRadius: '0 8px 8px 0' },
    '& th small': { display: 'block', fontWeight: tokens.fontWeightRegular, fontSize: '11px' },
    '& td': { padding: '8px 10px', borderBottom: `1px solid ${tokens.colorNeutralStroke3}` },
    '& tr:last-child td': { borderBottom: 'none' },
    '& tbody tr:not(.sec):hover td': { backgroundColor: tokens.colorNeutralBackground2 },
    '& .n': { textAlign: 'right', whiteSpace: 'nowrap' },
    '& .ind': { paddingLeft: '26px' },
    '& .sep': { borderLeft: `2px solid ${tokens.colorNeutralStroke2}` },
    '& tr.tot td': { fontWeight: tokens.fontWeightSemibold },
    '& tr:has(+ tr.tot) td': { borderBottom: `1px solid ${tokens.colorNeutralStroke1}` },
    '& tr.grp td': { fontWeight: tokens.fontWeightSemibold },
    '& .bad': { color: tokens.colorStatusDangerForeground1 },
    '& .good': { color: tokens.colorStatusSuccessForeground1 },
    '& .warn': { color: tokens.colorStatusWarningForeground1 },
    '& .soft': { color: tokens.colorNeutralForeground3 },
  },
  tileBad: { backgroundColor: tokens.colorStatusDangerBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorStatusDangerBorder1}` },
  tileWarn: { backgroundColor: tokens.colorStatusWarningBackground1, boxShadow: `inset 0 0 0 1px ${tokens.colorStatusWarningBorder1}` },
  // The same figures on one slim line
  strip: { display: 'flex', flexWrap: 'wrap', gap: '4px', padding: '4px', borderRadius: '12px', boxShadow: `inset 0 0 0 1px ${tokens.colorNeutralStroke2}`, backgroundColor: tokens.colorNeutralBackground1 },
  stripItem: { flex: '1 1 auto', display: 'flex', alignItems: 'center', gap: '6px', minHeight: '32px', padding: '0 10px', boxSizing: 'border-box', borderRadius: '8px', fontSize: '13px', lineHeight: '18px', whiteSpace: 'nowrap', color: tokens.colorNeutralForeground3},
  stripValue: { fontSize: '14px', fontWeight: tokens.fontWeightBold, color: tokens.colorNeutralForeground1, fontVariantNumeric: 'tabular-nums' },
  stripInfo: { position: 'relative', width: '22px', height: '22px', flexShrink: 0, '& > button': { top: 0, right: 0, width: '22px', height: '22px' } },
  // Messages
  notice: { display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', fontSize: '13px', lineHeight: '19px', backgroundColor: tokens.colorBrandBackground2, '& > svg': { flexShrink: 0, marginTop: '1px', color: tokens.colorBrandForeground2 } },
  noticeBad: { backgroundColor: tokens.colorStatusDangerBackground1, '& > svg': { flexShrink: 0, marginTop: '1px', color: tokens.colorStatusDangerForeground1 } },
  noticeWarn: { backgroundColor: tokens.colorStatusWarningBackground1, '& > svg': { flexShrink: 0, marginTop: '1px', color: tokens.colorStatusWarningForeground1 } },
  noticeGood: { backgroundColor: tokens.colorNeutralBackground3, '& > svg': { flexShrink: 0, marginTop: '1px', color: tokens.colorStatusSuccessForeground1 } },
  noticeText: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' },
  // Approval route
  route: { display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '12px', color: tokens.colorNeutralForeground3 },
  stop: { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '6px', backgroundColor: tokens.colorNeutralBackground3, whiteSpace: 'nowrap' },
  stopNow: { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2, fontWeight: tokens.fontWeightSemibold },
  stopDone: { color: tokens.colorStatusSuccessForeground1 },
  stopNo: { color: tokens.colorStatusDangerForeground1 },
  // Pick one of several records
  choices: { display: 'flex', flexDirection: 'column', gap: '8px' },
  choice: { display: 'flex', alignItems: 'flex-start', gap: '4px', padding: '10px 12px 10px 6px', borderRadius: '10px', border: `1px solid ${tokens.colorNeutralStroke2}`, cursor: 'pointer', ':hover': { backgroundColor: tokens.colorNeutralBackground3 } },
  choiceOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 },
  choiceText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, paddingTop: '4px' },
  dialogBody: { display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' },
  file: { display: 'inline-flex', alignItems: 'center', gap: '4px', '& svg': { width: '13px', height: '13px', flexShrink: 0 } },
});

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

export interface TileData { label: string; value: string; sub: string; tone?: 'good' | 'warn' | 'bad'; info?: ReactNode }
/** Key figures on one slim strip: name, figure and a short note. The rest is behind the info icon. */
export function Strip({ label, items }: { label: string; items: (TileData & { /** Says in words what the colour says */ status?: string; action?: ReactNode })[] }) {
  const s = useParts();
  return (
    <div className={s.strip} role="group" aria-label={label}>
      {items.map((t) => (
        <span key={t.label} role="group" aria-label={t.status ? `${t.label}: ${t.status}` : t.label} className={mergeClasses(s.stripItem, t.tone === 'bad' && s.tileBad, t.tone === 'warn' && s.tileWarn)}>
          {(t.tone === 'bad' || t.tone === 'warn') && <TriangleAlert size={15} className={s[t.tone]} aria-hidden />}
          {t.label}<b className={mergeClasses(s.stripValue, t.tone && s[t.tone])}>{t.value}</b>{t.sub}
          {t.info && <span className={s.stripInfo}><InfoTip label={t.label}>{t.info}</InfoTip></span>}
          {t.action}
        </span>
      ))}
    </div>
  );
}

export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'bad' | 'warn' | 'good'; children: ReactNode; action?: ReactNode }) {
  const s = useParts();
  return (
    <div className={mergeClasses(s.notice, tone === 'bad' && s.noticeBad, tone === 'warn' && s.noticeWarn, tone === 'good' && s.noticeGood)}>
      {tone === 'info' ? <Info size={17} /> : tone === 'good' ? <CircleCheck size={17} /> : <TriangleAlert size={17} />}
      <div className={s.noticeText}>{children}</div>
      {action}
    </div>
  );
}

export function Route({ stops }: { stops: { name: string; state?: 'now' | 'done' | 'no' }[] }) {
  const s = useParts();
  return (
    <span className={s.route}>
      {stops.map((x, i) => (
        <span key={x.name} style={{ display: 'contents' }}>
          {i > 0 && <ChevronRight size={13} aria-label="then" />}
          <span className={mergeClasses(s.stop, x.state === 'now' && s.stopNow, x.state === 'done' && s.stopDone, x.state === 'no' && s.stopNo)}>
            {x.state === 'done' && <CircleCheck size={12} aria-label="Approved" />}{x.state === 'no' && <X size={12} aria-label="Rejected" />}{x.name}
          </span>
        </span>
      ))}
    </span>
  );
}

export function Modal({ title, onClose, actions, width, children }: { title: string; onClose: () => void; actions: ReactNode; width?: number; children: ReactNode }) {
  const s = useParts();
  return (
    <Dialog open onOpenChange={(_, d) => !d.open && onClose()}>
      <DialogSurface style={{ maxWidth: width ?? 560 }}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent><div className={s.dialogBody}>{children}</div></DialogContent>
          <DialogActions><Button onClick={onClose}>Cancel</Button>{actions}</DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

/** Pick one record from a short list. */
export function Choices({ name, value, onChange, items }: { name: string; value: string; onChange: (key: string) => void; items: { key: string; title: string; tag: string; lines: ReactNode[] }[] }) {
  const s = useParts();
  return (
    <div className={s.choices} role="radiogroup" aria-label={name}>
      {items.map((x) => (
        <label key={x.key} className={mergeClasses(s.choice, value === x.key && s.choiceOn)}>
          <Radio name={name} value={x.key} checked={value === x.key} onChange={() => onChange(x.key)} aria-label={x.title} />
          <span className={s.choiceText}>
            <span className={s.text}><b>{x.title}</b> <span className={s.muted}>{x.tag}</span></span>
            {x.lines.map((l, i) => <span key={i} className={s.muted}>{l}</span>)}
          </span>
        </label>
      ))}
    </div>
  );
}

export function FileName({ children }: { children: ReactNode }) {
  const s = useParts();
  return <span className={s.file}><Paperclip aria-hidden />{children}</span>;
}

/** A dropdown for one value. With `field`, the label shows above it. */
export function Pick<K extends string>({ label, field, value, options, onChange, disabled, width, required }: {
  label: string; field?: boolean; value: K; options: { key: K; label: string; disabled?: boolean }[]; onChange: (k: K) => void; disabled?: boolean; width?: number; required?: boolean;
}) {
  const box: ReactElement = (
    <Dropdown aria-label={field ? undefined : label} style={{ minWidth: 0, width: width ?? (field ? '100%' : 200) }} expandIcon={<ChevronDown size={16} />} disabled={disabled}
      value={options.find((o) => o.key === value)?.label ?? value} selectedOptions={[value]} onOptionSelect={(_, d) => d.optionValue && onChange(d.optionValue as K)}>
      {options.map((o) => <Option key={o.key} value={o.key} disabled={o.disabled}>{o.label}</Option>)}
    </Dropdown>
  );
  return field ? <Field label={label} required={required}>{box}</Field> : box;
}

/** Over or under budget. Higher is good for revenue and margin, bad for cost. */
export function Diff({ value, goodWhenUp, className }: { value: number; goodWhenUp?: boolean; className?: string }) {
  const good = goodWhenUp ? value : -value;
  return <td className={cx('n', className, good < -0.5 ? 'bad' : good > 0.5 ? 'good' : 'soft')}>{Math.abs(value) < 0.5 ? '–' : `${value > 0 ? '+' : ''}${formatNumber(value)}`}</td>;
}
export const signedK = (v: number) => `${v > 0 ? '+' : ''}${formatK(v)}`;
