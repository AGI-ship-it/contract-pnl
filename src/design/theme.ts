import { teamsDarkTheme, webLightTheme, type Theme } from '@fluentui/react-components';
import { ds } from './colors';

/**
 * App themes. Primary buttons are dark charcoal and controls
 * use slightly rounder corners. Dark mode keeps its own brand colour so primary buttons stay visible.
 */
/** Inter everywhere, including numbers and IDs (no monospace). */
const INTER = "'Dirham', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const FONTS = { fontFamilyBase: INTER, fontFamilyNumeric: INTER, fontFamilyMonospace: INTER };

/** Corner radii on Orbit's scale, the same as Tenders: 6 small, 10 controls, 14 cards, 18 dialogs. */
const RADII = { borderRadiusSmall: '6px', borderRadiusMedium: '10px', borderRadiusLarge: '14px', borderRadiusXLarge: '18px' };

export const lightTheme: Theme = {
  ...webLightTheme,
  ...FONTS,
  // Primary buttons use Purple 800, the same as the top bar
  colorBrandBackground: ds.purple800,
  colorBrandBackgroundHover: ds.purple1000,
  colorBrandBackgroundPressed: ds.purple1000,
  colorBrandBackgroundSelected: ds.purple800,
  // Design system (Mode 1 tokens): purple brand for links, focus and selected states
  colorBrandForeground1: ds.purple600,
  colorBrandForeground2: ds.purple800,
  colorBrandForegroundLink: ds.purple600,
  colorBrandForegroundLinkHover: ds.purple800,
  colorBrandForegroundLinkPressed: ds.purple1000,
  colorBrandStroke1: ds.purple400,
  colorBrandStroke2: ds.purple200,
  colorCompoundBrandStroke: ds.purple800,
  colorCompoundBrandStrokeHover: ds.purple1000,
  colorCompoundBrandStrokePressed: ds.purple800,
  colorCompoundBrandForeground1: ds.purple600,
  colorCompoundBrandBackground: ds.purple800,
  colorCompoundBrandBackgroundHover: ds.purple1000,
  colorCompoundBrandBackgroundPressed: ds.purple1000,
  colorBrandBackground2: ds.purple50,
  colorBrandBackground2Hover: ds.purple100,
  colorBrandStroke2Contrast: ds.purple150,
  // Text, error and radius follow Orbit, shared with the Tenders prototype
  colorNeutralForeground1: ds.ink,
  colorNeutralForeground1Hover: ds.ink,
  colorNeutralForeground1Pressed: ds.ink,
  colorNeutralForeground1Selected: ds.ink,
  colorNeutralForeground2: ds.inkSecondary,
  colorNeutralForeground3: ds.inkMuted,
  colorNeutralForeground4: ds.inkMuted,
  colorNeutralStroke1: ds.neutral400,
  colorNeutralStroke2: ds.neutral300,
  colorNeutralBackground2: ds.neutral200,
  colorNeutralBackground3: ds.neutral200,
  colorStrokeFocus2: ds.purple400,
  colorPaletteRedForeground1: ds.danger,
  colorPaletteRedForeground3: ds.danger,
  colorPaletteRedBorder2: ds.danger,
  colorPaletteRedBackground1: ds.dangerTint,
  colorStatusDangerForeground1: ds.danger,
  colorStatusDangerForeground3: ds.danger,
  colorStatusDangerBorder2: ds.danger,
  colorStatusDangerBackground1: ds.dangerTint,
  colorStatusDangerBackground3: ds.danger,
  colorPaletteGreenForeground1: ds.green600,
  // No green backgrounds: success states sit on neutral greys, with green text only
  colorStatusSuccessBackground1: ds.neutral200,
  colorStatusSuccessBackground2: ds.neutral300,
  colorStatusSuccessBackground3: ds.green600,
  colorStatusSuccessBorder1: ds.neutral400,
  colorPaletteGreenBackground1: ds.neutral200,
  colorPaletteGreenBackground2: ds.neutral300,
  colorPaletteLightGreenBackground1: ds.neutral200,
  ...RADII,
};
export const darkTheme: Theme = {
  ...teamsDarkTheme,
  ...FONTS,
  ...RADII,
  // Orbit dark mode text and error colours, as in Tenders
  colorNeutralForeground1: '#EDE7E3',
  colorNeutralForeground2: '#CCC2BC',
  colorNeutralForeground3: '#AA9D95',
  colorPaletteRedForeground1: '#FF9EA1',
  colorStatusDangerForeground1: '#FF9EA1',
};
