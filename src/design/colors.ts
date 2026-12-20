/**
 * Design system colours: the single place colours are defined.
 *
 * System palettes come from the design tokens file (Mode 1.tokens): Purple, Magenta, Teal, Grey (called
 * "neutral" here), Orange, Gold and Green, at steps 200 to 1000, plus White.
 *
 * The UI also needs a few in-between steps the tokens file does not have. They are kept here, next to the
 * system steps, so every screen uses the same values:
 *   neutral 50, 300, 500    page tints, hairline borders, muted text
 *   purple 50, 100, 150     selected chips, quote box, soft highlights
 *   magenta 25, 50          lightest pink surfaces
 *   orange 25, 50           warning surfaces
 *   green 50                success surfaces
 *   teal 50                 info surfaces
 * Text, error and corner-radius values follow Orbit, the Figma library both prototypes share, so they
 * match the Tenders prototype. Fonts differ on purpose (Inter here, Geist in Tenders).
 * Use these names in code instead of hex values.
 */
export const ds = {
  white: '#FFFFFF',

  // Neutral (system Grey 200 to 1000, plus 50, 300 and 500)
  neutral50: '#FAFAFA',
  neutral200: '#F4F4F5',
  neutral300: '#E4E4E7',
  neutral400: '#D4D4D8',
  neutral500: '#A1A1AA',
  neutral600: '#71717A',
  neutral800: '#3F3F46',
  neutral1000: '#18181B',

  // Purple (primary)
  purple50: '#F9F0FF',
  purple100: '#F1E4FB',
  purple150: '#E9D5FB',
  purple200: '#C467FF',
  purple400: '#9B00FF',
  purple600: '#7200BB',
  purple800: '#410266',
  purple1000: '#30004F',

  // Magenta
  magenta25: '#FFF8FC',
  magenta50: '#FEF0F9',
  magenta200: '#FC98DA',
  magenta400: '#F148B7',
  magenta600: '#DE0090',
  magenta800: '#AC0080',
  magenta1000: '#700052',

  // Teal
  teal50: '#DFF8FA',
  teal200: '#8AEDF4',
  teal400: '#1DCEDA',
  teal600: '#00829B',
  teal800: '#005F74',
  teal1000: '#003347',

  // Orange
  orange25: '#FFFAF4',
  orange50: '#FFF4E4',
  orange200: '#FED7AA',
  orange400: '#FFAD41',
  orange600: '#FF9411',
  orange800: '#BB3F03',
  orange1000: '#781E00',

  // Gold
  gold200: '#E9DDD2',
  gold400: '#B5A290',
  gold600: '#8A725D',
  gold800: '#68594B',
  gold1000: '#46270B',

  // Green
  green50: '#E6EDDD',
  green200: '#D7F387',
  green400: '#B2D945',
  green600: '#4E7C0F',
  green800: '#365314',
  green1000: '#2A3800',

  // Text and error colours, shared with the Tenders prototype (Orbit theme, light mode)
  ink: '#2A2320',          // body text and titles (Orbit base/foreground)
  inkSecondary: '#3F3F46', // labels and secondary text (Orbit base/foreground-secondary)
  inkMuted: '#66574F',     // hints, captions, placeholders (Orbit muted/foreground)
  danger: '#D63330',       // errors, expired, destructive actions (Orbit status/danger-fg)
  dangerHover: '#B82A27',  // pressed destructive buttons
  dangerTint: '#FFF1F2',   // error surfaces (Orbit status/danger-bg)

  // Third-party brand marks
  whatsapp: '#25D366',
} as const;

export type DsColor = keyof typeof ds;
