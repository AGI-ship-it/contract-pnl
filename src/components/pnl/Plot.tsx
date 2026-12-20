import { makeStyles, tokens } from '@fluentui/react-components';
import { BarController, BarElement, CategoryScale, Chart, LineController, LineElement, LinearScale, PointElement, Tooltip, type ChartDataset, type ChartOptions, type Plugin } from 'chart.js';
import { useContext, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DarkMode } from '../../design/chart';

Chart.register(BarController, BarElement, CategoryScale, LineController, LineElement, LinearScale, PointElement, Tooltip);

const useStyles = makeStyles({
  plot: { position: 'relative', width: '100%', minWidth: 0, borderRadius: '6px', ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '2px' } },
  hidden: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' },
});

export interface PlotSet {
  name: string;
  values: (number | null)[];
  /** One colour, or one for each value. Theme tokens and CSS variables work. */
  colors: { color: string; faded?: boolean }[];
  dashed?: boolean;
  /** This point belongs to the line before, so it has no dot and no tooltip row here */
  joinAt?: number;
}
interface PlotProps {
  label: string;
  type: 'bar' | 'line';
  labels: string[];
  sets: PlotSet[];
  /** Axis steps, lowest first */
  axis: number[];
  height: number;
  /** On the axis */
  fmt: (v: number) => string;
  /** In the tooltip */
  full: (v: number) => string;
  /** More tooltip lines for a category */
  extra?: (i: number) => string[];
  marks: { target?: number; budget?: number[]; totals?: string[]; /** Grey background behind the first n */ shaded?: number };
  onPick?: (i: number) => void;
}

// The motion of the design system's charts: marks grow one after another when the chart scrolls into view
const EASE = 'easeOutQuart';
const MOTION = { bar: { duration: 750, step: 70, perSet: 110 }, line: { duration: 900, step: 55, perSet: 140 } };
/** Long contracts: the last month still starts within this time */
const MAX_WAIT = 700;
const FADED = 0.65;
const DASH = [6, 4];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fade = (rgb: string) => rgb.replace(/^rgb\((.+)\)$/, `rgba($1, ${FADED})`);

type Ink = Record<'ink' | 'inverted' | 'muted' | 'line' | 'zero' | 'surface' | 'track' | 'hover' | 'font', string>;

/** What Chart.js does not draw itself: shaded months, the hovered column, budget and target lines, totals on the bars. */
const overlay = (latest: { current: PlotProps }, inks: { current: Ink }): Plugin => ({
  id: 'overlay',
  beforeDatasetsDraw(chart) {
    const { ctx, chartArea: area, scales: { x } } = chart;
    const { labels, marks } = latest.current;
    const slot = (area.right - area.left) / labels.length;
    const column = (from: number, to: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x.getPixelForValue(from) - slot / 2, area.top, slot * (to - from), area.bottom - area.top, 6); ctx.fill(); };
    ctx.save();
    if (marks.shaded) { ctx.globalCompositeOperation = 'destination-over'; column(0, marks.shaded, inks.current.track); ctx.globalCompositeOperation = 'source-over'; }
    const active = chart.getActiveElements()[0]?.index;
    if (active !== undefined && active < labels.length) column(active, active + 1, inks.current.hover);
    ctx.restore();
  },
  afterDatasetsDraw(chart) {
    const { ctx, chartArea: area, scales: { x, y } } = chart;
    const { labels, marks, sets } = latest.current;
    const ink = inks.current;
    const line = (from: number, to: number, v: number) => { ctx.beginPath(); ctx.moveTo(from, y.getPixelForValue(v)); ctx.lineTo(to, y.getPixelForValue(v)); ctx.stroke(); };
    ctx.save();
    ctx.lineWidth = 2;
    if (marks.budget) {
      const half = ((area.right - area.left) / labels.length) * 0.42;
      ctx.strokeStyle = ink.ink;
      marks.budget.forEach((v, i) => line(x.getPixelForValue(i) - half, x.getPixelForValue(i) + half, v));
    }
    if (marks.target !== undefined) { ctx.strokeStyle = ink.muted; ctx.setLineDash(DASH); line(area.left, area.right, marks.target); ctx.setLineDash([]); }
    if (marks.totals) {
      // Each total rides on the end of its bar while the bar grows. A halo keeps the target line off the number.
      ctx.font = `600 11px ${ink.font}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ink.surface;
      ctx.fillStyle = ink.ink;
      marks.totals.forEach((text, i) => {
        const ends = sets.flatMap((set, d) => (Math.abs(set.values[i] ?? 0) > 1e-9 ? [chart.getDatasetMeta(d).data[i]?.getProps(['y']).y ?? NaN] : [])).filter(Number.isFinite);
        const up = sets.some((set) => (set.values[i] ?? 0) > 1e-9);
        const zero = y.getPixelForValue(0);
        const at = !ends.length ? zero - 5 : up ? Math.min(zero, ...ends) - 5 : Math.max(zero, ...ends) + 13;
        ctx.strokeText(text, x.getPixelForValue(i), at);
        ctx.fillText(text, x.getPixelForValue(i), at);
      });
    }
    ctx.restore();
  },
});

/** One Chart.js canvas in the app's theme. New figures move on from the old ones; arrow keys walk through the values. */
export function Plot(props: PlotProps) {
  const { label, type, labels, sets, axis, height, marks, full, extra, onPick } = props;
  const s = useStyles();
  const dark = useContext(DarkMode);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const chart = useRef<Chart | null>(null);
  const latest = useRef(props);
  const inks = useRef<Ink>({} as Ink);
  const entered = useRef(false);
  const [seen, setSeen] = useState(false);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => { chart.current?.destroy(); chart.current = null; entered.current = false; }, []);

  // Redraw only when something on the chart changed, not on every render of the page
  const signature = JSON.stringify([type, labels, sets, axis, marks, dark]);
  const drawn = useRef('');
  useEffect(() => {
    latest.current = props;
    if (!seen || (chart.current && drawn.current === signature)) return;
    drawn.current = signature;
    // A canvas cannot read CSS variables, so the browser works each colour out first
    const css = (color: string) => { const el = probe.current!; el.style.color = color; return getComputedStyle(el).color; };
    inks.current = {
      ink: css(tokens.colorNeutralForeground1), inverted: css(tokens.colorNeutralForegroundInverted), muted: css(tokens.colorNeutralForeground3), line: css(tokens.colorNeutralStroke2), zero: css(tokens.colorNeutralStroke1),
      surface: css(tokens.colorNeutralBackground1), track: css('var(--chart-track)'), hover: css(tokens.colorSubtleBackgroundHover), font: getComputedStyle(box.current!).fontFamily,
    };
    const ink = inks.current;
    const tipBack = css(tokens.colorNeutralBackgroundInverted);

    // A hairline between stacked parts, left out where it would hide a thin part
    const perUnit = height / (axis[axis.length - 1] - axis[0] || 1);
    const datasets = sets.map((set, d): ChartDataset => {
      const fills = set.colors.map((c) => (c.faded ? fade(css(c.color)) : css(c.color)));
      if (type === 'bar') return { type: 'bar', label: set.name, data: set.values, backgroundColor: fills, hoverBackgroundColor: fills, borderColor: ink.surface, borderWidth: (c) => (sets.length > 1 && Math.abs(Number(c.raw)) * perUnit > 4 ? { top: 1 } : 0), borderRadius: 4, maxBarThickness: marks.budget || !marks.totals ? 44 : 24, categoryPercentage: 0.8, barPercentage: 0.9 };
      const dots = set.dashed ? 0 : 4;
      return {
        type: 'line', label: set.name, data: set.values, order: d, borderColor: fills[0], backgroundColor: fills[0], borderWidth: 2, borderDash: set.dashed ? DASH : [], tension: 0,
        pointRadius: set.values.map((_, i) => (i === set.joinAt ? 0 : dots)), pointHoverRadius: set.values.map((_, i) => (i === set.joinAt ? 0 : dots + 1)), pointBackgroundColor: fills[0], pointHoverBackgroundColor: fills[0], pointBorderColor: ink.surface, pointHoverBorderColor: ink.surface, pointBorderWidth: 1.5,
      };
    });

    const { duration, step, perSet } = MOTION[type];
    const gap = Math.min(step, MAX_WAIT / labels.length);
    const below = axis[0] < 0 && !!marks.totals;
    const options: ChartOptions = {
      responsive: true, maintainAspectRatio: false,
      animation: still() ? false : {
        duration, easing: EASE,
        // One after another the first time only; later changes move together
        delay: (c) => (entered.current || c.type !== 'data' ? 0 : c.dataIndex * gap + (type === 'line' ? c.datasetIndex * perSet : 0)),
        onComplete: () => { entered.current = true; },
      },
      ...(type === 'line' && !still() ? { animations: { y: { from: (c: { type: string; chart: Chart }) => (c.type === 'data' && !entered.current ? c.chart.chartArea?.bottom : undefined) } } } : {}),
      layout: { padding: { top: marks.totals ? 16 : 8, right: 4 } },
      interaction: { mode: 'index', intersect: false },
      onClick: (_, hit) => { if (hit[0]) latest.current.onPick?.(hit[0].index); },
      scales: {
        x: { stacked: type === 'bar', offset: true, grid: { display: false }, border: { display: false }, ticks: { color: ink.muted, font: { family: ink.font, size: 11 }, padding: below ? 16 : 4, maxRotation: 0, autoSkip: labels.length > 8 } },
        y: {
          stacked: type === 'bar', min: axis[0], max: axis.length > 1 ? axis[axis.length - 1] : 1, border: { display: false },
          grid: { drawTicks: false, color: (c) => (Math.abs(Number(c.tick?.value)) < 1e-9 ? ink.zero : ink.line) },
          ticks: { stepSize: axis.length > 1 ? axis[1] - axis[0] : 1, color: ink.muted, padding: 6, font: { family: ink.font, size: 11 }, callback: (v) => latest.current.fmt(Number(v)) },
          afterFit: (scale) => { scale.width = Math.max(scale.width, 44); },
        },
      },
      plugins: {
        tooltip: {
          backgroundColor: tipBack, titleColor: ink.inverted, bodyColor: ink.inverted, footerColor: ink.inverted, padding: 10, cornerRadius: 8, caretSize: 5, boxPadding: 4, usePointStyle: true,
          titleFont: { family: ink.font, size: 12, weight: 600 }, bodyFont: { family: ink.font, size: 12 }, footerFont: { family: ink.font, size: 12, weight: 600 },
          filter: (item) => latest.current.sets[item.datasetIndex]?.joinAt !== item.dataIndex,
          callbacks: {
            label: (item) => ` ${item.dataset.label}: ${latest.current.full(Number(item.raw))}`,
            footer: (items) => (items[0] ? latest.current.extra?.(items[0].dataIndex) ?? [] : []),
          },
        },
      },
    };

    if (!chart.current) {
      chart.current = new Chart(canvas.current!, { type, data: { labels, datasets }, options, plugins: [overlay(latest, inks)] });
      return;
    }
    // Keep the dataset objects, so Chart.js animates from the old figures instead of starting again
    const now = chart.current.data;
    now.labels = labels;
    now.datasets.length = Math.min(now.datasets.length, datasets.length);
    datasets.forEach((d, i) => { if (now.datasets[i]) Object.assign(now.datasets[i], d); else now.datasets.push(d); });
    chart.current.options = options;
    chart.current.update();
  });

  const show = (i: number | null) => {
    setAt(i);
    const c = chart.current;
    if (!c) return;
    const active = i === null ? [] : sets.flatMap((set, datasetIndex) => (set.values[i] === null ? [] : [{ datasetIndex, index: i }]));
    c.setActiveElements(active);
    c.tooltip?.setActiveElements(active, { x: 0, y: 0 });
    c.update('none');
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const last = labels.length - 1;
    const to = { ArrowRight: at === null ? 0 : Math.min(last, at + 1), ArrowLeft: at === null ? last : Math.max(0, at - 1), Home: 0, End: last }[e.key];
    if (to !== undefined) { e.preventDefault(); show(to); }
    else if (e.key === 'Escape') show(null);
    else if ((e.key === 'Enter' || e.key === ' ') && at !== null && onPick) { e.preventDefault(); onPick(at); }
  };
  const spoken = at === null || at >= labels.length ? '' : [
    labels[at], ...sets.flatMap((set) => (set.values[at] === null || set.joinAt === at ? [] : [`${set.name} ${full(set.values[at]!)}`])), ...(extra?.(at) ?? []),
  ].join(', ');

  return (
    <div ref={box} className={s.plot} style={{ height, cursor: onPick ? 'pointer' : undefined }} tabIndex={0} role="group"
      aria-label={`${label}. Use the arrow keys to read the values${onPick ? ' and Enter to open one' : ''}.`} onKeyDown={onKeyDown} onBlur={() => at !== null && show(null)}>
      <canvas ref={canvas} aria-hidden />
      <span ref={probe} hidden />
      <span className={s.hidden} role="status">{spoken}</span>
    </div>
  );
}
