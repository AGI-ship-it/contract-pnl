import {
  Button,
  Caption1,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Subtitle2,
  Text,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components';
import { Check, Circle, CircleCheck } from 'lucide-react';
import { type ReactNode } from 'react';

export const useFormStyles = makeStyles({
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    boxShadow: tokens.shadow4,
  },
  // Header
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalL,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    flexWrap: 'wrap',
  },
  headerTitle: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalM, minWidth: 0, flex: '1 1 320px' },
  entityTile: {
    width: '40px', height: '40px', borderRadius: tokens.borderRadiusMedium, flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', color: '#fff',
  },
  titleText: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  recordName: { fontSize: tokens.fontSizeBase500, fontWeight: tokens.fontWeightSemibold, lineHeight: tokens.lineHeightBase500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  dirty: { color: tokens.colorStatusWarningForeground1 },
  headerFields: { display: 'flex', gap: tokens.spacingHorizontalXL, flexWrap: 'wrap' },
  headerField: { display: 'flex', flexDirection: 'column', minWidth: '96px', paddingLeft: tokens.spacingHorizontalM, borderLeft: `1px solid ${tokens.colorNeutralStroke2}` },
  muted: { color: tokens.colorNeutralForeground3 },
  // Business process flow
  bpf: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalL, padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`, borderTop: `1px solid ${tokens.colorNeutralStroke2}`, flexWrap: 'wrap' },
  bpfName: { display: 'flex', flexDirection: 'column', minWidth: '170px' },
  bpfStages: { display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, overflowX: 'auto' },
  bpfLine: { flex: "1 1 24px", minWidth: "16px", height: "2px", backgroundColor: tokens.colorNeutralStroke1 },
  bpfLineDense: { flex: "1 1 12px", minWidth: "6px" },
  bpfStageDense: { paddingLeft: "8px", paddingRight: "8px", gap: "6px" },
  bpfLineDone: { backgroundColor: tokens.colorBrandStroke1 },
  bpfStage: {
    display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS, flexShrink: 0,
    padding: `6px ${tokens.spacingHorizontalM}`, borderRadius: tokens.borderRadiusCircular,
    border: 'none', background: 'none', cursor: 'pointer', color: tokens.colorNeutralForeground2, font: 'inherit',
    ':hover': { backgroundColor: tokens.colorSubtleBackgroundHover },
  },
  bpfStageActive: { backgroundColor: tokens.colorBrandBackground2, color: tokens.colorBrandForeground2, fontWeight: tokens.fontWeightSemibold },
  bpfDot: { width: '20px', height: '20px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', flexShrink: 0 },
  bpfDotDone: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand },
  bpfDotActive: { backgroundColor: tokens.colorBrandBackground, boxShadow: `0 0 0 3px ${tokens.colorBrandBackground2}, 0 0 0 4px ${tokens.colorBrandStroke1}` },
  bpfDotTodo: { border: `2px solid ${tokens.colorNeutralStroke1}` },
  flyout: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalS, width: '260px' },
  step: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS },
  stepDone: { color: tokens.colorPaletteGreenForeground1 },
  stepTodo: { color: tokens.colorNeutralForeground4 },
  // Body
  tabs: { padding: `0 ${tokens.spacingHorizontalS}`, borderTop: `1px solid ${tokens.colorNeutralStroke2}` },
  summary: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
    gap: tokens.spacingHorizontalM,
    alignItems: 'start',
    '@media (max-width: 1000px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
  column: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalM, minWidth: 0 },
  section: { padding: tokens.spacingHorizontalL, display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalM },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2, fontWeight: tokens.fontWeightSemibold },
  fieldLabel: { minWidth: '140px' },
  noteRow: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalS, alignItems: 'flex-end' },
  fullWidth: { width: '100%' },
  list: { display: 'flex', flexDirection: 'column' },
  listRow: {
    display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalM, padding: `${tokens.spacingVerticalS} 0`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`, ':last-child': { borderBottom: 'none' },
  },
  listText: { display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 },
  fileIcon: { fontSize: '22px' },
});

/** Record header: entity tile, record name, and key fields on the right. */
export function RecordHeader({
  icon, color, entity, title, dirty, fields,
}: { icon: ReactNode; color: string; entity: string; title: string; dirty: boolean; fields: { label: string; value: ReactNode }[] }) {
  const s = useFormStyles();
  return (
    <div className={s.header}>
      <div className={s.headerTitle}>
        <span className={s.entityTile} style={{ backgroundColor: color }}>{icon}</span>
        <div className={s.titleText}>
          <Text as="h1" className={s.recordName} title={title}>{title}</Text>
          <Caption1 className={s.muted}>
            {entity}
            {dirty && <span className={s.dirty}> · Unsaved changes</span>}
          </Caption1>
        </div>
      </div>
      <div className={s.headerFields}>
        {fields.map((f) => (
          <div key={f.label} className={s.headerField}>
            <Text weight="semibold">{f.value}</Text>
            <Caption1 className={s.muted}>{f.label}</Caption1>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface BpfStage {
  name: string;
  steps: { label: string; done: boolean }[];
}

/** Business process flow: horizontal stage bar with a flyout per stage. */
export function BusinessProcessFlow({
  processName, stages, activeIndex, finished, activeSince, onNext, nextLabel = 'Next Stage', nextDisabled,
}: {
  processName: string;
  stages: BpfStage[];
  activeIndex: number;
  finished?: boolean;
  activeSince: string;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: string;
}) {
  const s = useFormStyles();
  const days = Math.max(0, Math.floor((Date.now() - new Date(activeSince).getTime()) / 86400_000));
  const dense = stages.length > 5;
  return (
    <div className={s.bpf} aria-label="Business process flow">
      <div className={s.bpfName}>
        <Text weight="semibold" size={200}>{processName}</Text>
        <Caption1 className={s.muted}>{finished ? 'Completed' : `Active for ${days === 0 ? 'less than a day' : `${days} day${days === 1 ? '' : 's'}`}`}</Caption1>
      </div>
      <div className={s.bpfStages}>
        {stages.map((stage, i) => {
          const done = finished || i < activeIndex;
          const active = !finished && i === activeIndex;
          return (
            <span key={stage.name} style={{ display: 'contents' }}>
              {i > 0 && <span className={mergeClasses(s.bpfLine, dense && s.bpfLineDense, (finished || i <= activeIndex) && s.bpfLineDone)} />}
              <Popover positioning="below" withArrow>
                <PopoverTrigger disableButtonEnhancement>
                  <button className={mergeClasses(s.bpfStage, dense && s.bpfStageDense, active && s.bpfStageActive)} aria-current={active ? 'step' : undefined}>
                    <span className={mergeClasses(s.bpfDot, done ? s.bpfDotDone : active ? s.bpfDotActive : s.bpfDotTodo)}>
                      {done && <Check strokeWidth={3} />}
                    </span>
                    {stage.name}
                    {active && !dense && <Caption1>(Active)</Caption1>}
                  </button>
                </PopoverTrigger>
                <PopoverSurface>
                  <div className={s.flyout}>
                    <Subtitle2>{stage.name}</Subtitle2>
                    {stage.steps.map((st) => {
                      const ok = done || st.done;
                      return (
                        <div key={st.label} className={s.step}>
                          {ok ? <CircleCheck className={s.stepDone} /> : <Circle className={s.stepTodo} />}
                          <Text size={200}>{st.label}</Text>
                        </div>
                      );
                    })}
                    {active && onNext && (
                      <Button appearance="primary" disabled={!!nextDisabled} onClick={onNext}>
                        {nextLabel}
                      </Button>
                    )}
                    {active && nextDisabled && <Caption1 className={s.muted}>{nextDisabled}</Caption1>}
                    {!done && !active && <Caption1 className={s.muted}>Complete the previous stage to continue.</Caption1>}
                  </div>
                </PopoverSurface>
              </Popover>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const s = useFormStyles();
  return (
    <section className={mergeClasses(s.card, s.section)} aria-label={title}>
      <Text className={s.sectionTitle}>{title}</Text>
      {children}
    </section>
  );
}

export function UnsavedDialog({
  open, onCancel, onDiscard, onSave,
}: { open: boolean; onCancel: () => void; onDiscard: () => void; onSave: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(_, d) => !d.open && onCancel()}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogContent>This record has changes that haven't been saved. Save them before leaving?</DialogContent>
          <DialogActions>
            <Button onClick={onCancel}>Cancel</Button>
            <Button onClick={onDiscard}>Discard</Button>
            <Button appearance="primary" onClick={onSave}>Save and continue</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
