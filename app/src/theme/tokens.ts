/**
 * Lumo Design Tokens
 *
 * UX & Visual principles applied:
 * - Von Restorff (isolation effect): `#FF5B2E` is the ONLY chromatic hue; everything
 *   else is near-black, charcoal, or neutral grayscale so primary actions and active
 *   indicators stand out immediately.
 * - Accessibility (WCAG AA):
 *   - `#FF5B2E` on `#0A0A0A` has ~6.4:1 contrast (passes 4.5:1 body & 3:1 large/icon).
 *   - `#0A0A0A` (`onAccent`) on `#FF5B2E` has ~6.4:1 contrast (passes 4.5:1 body & 3:1 large).
 *   - Error states use accent-tinted white-on-black surfaces rather than introducing a second hue.
 * - 4pt spacing grid & flat elevation hierarchy (subtle borders + surface steps, no heavy shadows).
 */

export type ThemeMode = 'dark' | 'light' | 'system';

export interface ColorPalette {
  mode: 'dark' | 'light';
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceOverlay: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textDisabled: string;
  accent: string;
  accentMuted: string;
  accentBorder: string;
  onAccent: string;
  /** Accessible accent text on the active canvas (WCAG AA >= 4.5:1) */
  accentText: string;
  /** Error states reuse accent-tinted dark/surface states, never a second hue */
  errorBg: string;
  errorBorder: string;
  errorText: string;
  /** Gradient scrims for photo-first overlays */
  scrimTop: string;
  scrimBottom: string;
  tabBarBg: string;
}

export const darkColors: ColorPalette = {
  mode: 'dark',
  background: '#0A0A0A',
  surface: '#141414',
  surfaceRaised: '#1C1C1C',
  surfaceOverlay: 'rgba(20, 20, 20, 0.88)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.64)',
  textDisabled: 'rgba(255, 255, 255, 0.38)',
  accent: '#FF5B2E',
  accentMuted: 'rgba(255, 91, 46, 0.16)',
  accentBorder: 'rgba(255, 91, 46, 0.48)',
  onAccent: '#0A0A0A',
  accentText: '#FF5B2E',
  errorBg: 'rgba(255, 91, 46, 0.16)',
  errorBorder: 'rgba(255, 91, 46, 0.55)',
  errorText: '#FFFFFF',
  scrimTop: 'rgba(10, 10, 10, 0.45)',
  scrimBottom: 'rgba(10, 10, 10, 0.88)',
  tabBarBg: 'rgba(20, 20, 20, 0.86)',
};

export const lightColors: ColorPalette = {
  mode: 'light',
  background: '#FFFFFF',
  surface: '#F5F5F5',
  surfaceRaised: '#EBEBEB',
  surfaceOverlay: 'rgba(245, 245, 245, 0.92)',
  border: 'rgba(10, 10, 10, 0.08)',
  borderStrong: 'rgba(10, 10, 10, 0.16)',
  textPrimary: '#0A0A0A',
  textSecondary: 'rgba(10, 10, 10, 0.64)',
  textDisabled: 'rgba(10, 10, 10, 0.38)',
  accent: '#FF5B2E',
  accentMuted: 'rgba(255, 91, 46, 0.12)',
  accentBorder: 'rgba(255, 91, 46, 0.45)',
  onAccent: '#0A0A0A',
  // Darkened slightly only when rendered as small text on #FFFFFF so contrast stays >= 4.5:1
  accentText: '#C73812',
  errorBg: '#141414',
  errorBorder: 'rgba(255, 91, 46, 0.72)',
  errorText: '#FFFFFF',
  scrimTop: 'rgba(10, 10, 10, 0.35)',
  scrimBottom: 'rgba(10, 10, 10, 0.84)',
  tabBarBg: 'rgba(245, 245, 245, 0.90)',
};

/** 4pt spatial grid */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  chip: 999,
  input: 16,
  card: 24,
  sheet: 28,
} as const;

/**
 * Type scale (Inter / system sans).
 * Screens combine at most 2 font weights (e.g. 700+400 or 600+400 or 600+500)
 * to preserve clean visual hierarchy (Aesthetic-Usability Effect).
 */
export const typography = {
  display: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
  },
} as const;

/**
 * Motion tokens (Doherty Threshold: < 400ms feedback; 150-250ms ease-out transitions)
 */
export const motion = {
  fast: 150,
  normal: 220,
  slow: 250,
  spring: {
    damping: 18,
    stiffness: 240,
    mass: 0.8,
  },
  sheetSpring: {
    damping: 22,
    stiffness: 260,
    mass: 0.9,
  },
} as const;

/** Minimum accessible touch target per Fitts's Law & Android Material guidelines */
export const HIT_TARGET_MIN = 48;
