/**
 * Shared contemplative design tokens verified for WCAG 2.2 AA contrast.
 * Mirrored as CSS custom properties in apps/web/src/style.css.
 */
export const colors = {
  bgCanvas: '#F8F5ED',
  bgSurface: '#FFFDF9',
  bgSubtle: '#F1EADF',
  bgTint: '#EFE6D4',
  bgLotusTint: '#EDF2EA',
  bgOverlay: 'rgba(48, 42, 36, 0.45)',
  bgPlayer: '#28221C',

  inkPrimary: '#302A24',
  inkSecondary: '#5E5347',
  inkMuted: '#6B5E4F',
  inkInverse: '#FFFDF9',

  accentPrimary: '#74502F',
  accentWarm: '#8A623C',
  accentLotus: '#586B50',
  accentLotusStrong: '#475940',
  /** Decorative rings and hairlines only (2.86:1 on warm ivory). */
  accentGoldDecorative: '#B58B45',
  accentGoldText: '#7A5B1F',

  borderSubtle: '#E2D8C7',
  /** Passes WCAG 1.4.11 Non-text Contrast (>= 3:1) on warm ivory. */
  borderControl: '#8D7B66',
  statusDanger: '#8B3A2B',
  focusRing: '#74502F',
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

export const touchTargets = {
  min: 44,
  primary: 48,
  nav: 52,
} as const;

export const motion = {
  fast: 150,
  base: 220,
  calm: 450,
} as const;

export const typography = {
  displayTimer: { fontSize: 54, lineHeight: 62 },
  // Myanmar glyphs need generous vertical leading so stacked marks such as
  // အသတ်, ဝဆွဲ and ိ/ီ do not collide or disappear on native text surfaces.
  h1: { fontSize: 24, lineHeight: 46 },
  h2: { fontSize: 19, lineHeight: 36 },
  h3: { fontSize: 16, lineHeight: 30 },
  body: { fontSize: 15, lineHeight: 29 },
  bodySmall: { fontSize: 14, lineHeight: 27 },
  caption: { fontSize: 13, lineHeight: 25 },
} as const;
