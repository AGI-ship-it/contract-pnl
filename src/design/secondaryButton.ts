import { makeStyles, mergeClasses } from '@fluentui/react-components';
import { ds } from './colors';

/**
 * Secondary buttons app-wide: white with a light purple border and purple text, light purple on hover.
 * Fluent's secondary and outline buttons paint with these tokens, so redefining them on
 * the button itself restyles every one, while a button's own colours (like the dark
 * primary actions) still win.
 */
const useSecondary = makeStyles({
  root: {
    '--colorNeutralStroke1': ds.purple150,
    '--colorNeutralStroke1Hover': ds.purple150,
    '--colorNeutralStroke1Pressed': ds.purple150,
    '--colorNeutralStrokeAccessible': ds.purple150,
    '--colorNeutralForeground1': ds.purple600,
    '--colorNeutralForeground1Hover': ds.purple800,
    '--colorNeutralForeground1Pressed': ds.purple800,
    '--colorNeutralForeground2': ds.purple600,
    '--colorNeutralForeground2Hover': ds.purple800,
    '--colorNeutralForeground2Pressed': ds.purple800,
    '--colorNeutralForeground2BrandHover': ds.purple800,
    '--colorNeutralForeground2BrandPressed': ds.purple800,
    '--colorNeutralBackground1Hover': ds.purple50,
    '--colorNeutralBackground1Pressed': ds.purple100,
  },
});

type ButtonState = { appearance?: string; disabled?: boolean; disabledFocusable?: boolean; root: { className?: string } };

/** Light theme only. Both hooks call useSecondary so switching theme never changes the hook order. */
export function useSecondaryButtonStyles(state: unknown) {
  const s = useSecondary();
  const b = state as ButtonState;
  if ((b.appearance ?? 'secondary') !== 'secondary' && b.appearance !== 'outline') return;
  if (b.disabled || b.disabledFocusable) return;
  b.root.className = mergeClasses(b.root.className, s.root);
}

export function useNoSecondaryButtonStyles(_state: unknown) {
  useSecondary();
}

const LIGHT = { useButtonStyles_unstable: useSecondaryButtonStyles, useMenuButtonStyles_unstable: useSecondaryButtonStyles, useToggleButtonStyles_unstable: useSecondaryButtonStyles };
const DARK = { useButtonStyles_unstable: useNoSecondaryButtonStyles, useMenuButtonStyles_unstable: useNoSecondaryButtonStyles, useToggleButtonStyles_unstable: useNoSecondaryButtonStyles };
export const secondaryButtonHooks = (dark: boolean) => (dark ? DARK : LIGHT);

/** The same look for buttons that set their own colours in makeStyles: spread it in last. */
export const SECONDARY = {
  border: `1px solid ${ds.purple150}`, color: ds.purple600, backgroundColor: ds.white,
  '& .fui-Button__icon': { color: 'inherit' },
  ':hover': { border: `1px solid ${ds.purple150}`, color: ds.purple800, backgroundColor: ds.purple50 },
  ':hover:active': { border: `1px solid ${ds.purple150}`, color: ds.purple800, backgroundColor: ds.purple100 },
} as const;
