/**
 * Chart colours: softer versions of the design system palette. The order is fixed: in it, neighbours stay apart
 * for colour-blind readers in light and dark. Set as CSS variables on the app root.
 */
import { createContext } from 'react';
import { ds } from './colors';

/** Charts are drawn on a canvas, so they need to know when the theme changes. */
export const DarkMode = createContext(false);

const LIGHT = { '--chart-1': '#9B7BD9', '--chart-2': '#3BAFA0', '--chart-3': '#E59A4C', '--chart-4': '#E06C9F', '--chart-other': '#B3ADA9', '--chart-good': '#72B27A', '--chart-warn': '#E8A860', '--chart-bad': '#E58585', '--chart-track': ds.neutral200 };
const DARK = { '--chart-1': '#9F82DC', '--chart-2': '#2EA192', '--chart-3': '#D28A3E', '--chart-4': '#D9659F', '--chart-other': '#8C8682', '--chart-good': '#6FAF77', '--chart-warn': '#D99A52', '--chart-bad': '#DE8080', '--chart-track': '#3D3D3D' };
export const chartVars = (dark: boolean) => (dark ? DARK : LIGHT) as Record<string, string>;

export const SERIES = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
/** Everything that has no colour of its own */
export const OTHER_COLOR = 'var(--chart-other)';
