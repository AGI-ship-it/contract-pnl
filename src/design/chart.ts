/**
 * Chart colours, from the design system palette. The order is fixed: in it, neighbours stay apart
 * for colour-blind readers in light and dark. Set as CSS variables on the app root.
 */
import { createContext } from 'react';
import { ds } from './colors';

/** Charts are drawn on a canvas, so they need to know when the theme changes. */
export const DarkMode = createContext(false);

const LIGHT = { '--chart-1': ds.purple600, '--chart-2': ds.teal600, '--chart-3': ds.orange800, '--chart-4': ds.magenta400, '--chart-good': ds.green600, '--chart-bad': ds.danger, '--chart-track': ds.neutral200 };
const DARK = { ...LIGHT, '--chart-1': ds.purple200, '--chart-good': ds.green400, '--chart-bad': '#FF9EA1', '--chart-track': '#3D3D3D' };
export const chartVars = (dark: boolean) => (dark ? DARK : LIGHT) as Record<string, string>;

export const SERIES = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
