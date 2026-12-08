// Design tokens. Plus One is dark only: glass over moving colour.
// Use these instead of raw values in components.

import type { TextStyle } from 'react-native';

/** Colours. `rgb` values are 0–1 triples for Skia shader uniforms. */
export const C = {
  night: '#0B0614',
  ink: '#FFFFFF',
  ink2: 'rgba(255,255,255,0.74)',
  ink3: 'rgba(255,255,255,0.5)',
  ink4: 'rgba(255,255,255,0.28)',

  // Glass
  glassFill: 'rgba(255,255,255,0.07)',
  glassFillStrong: 'rgba(255,255,255,0.13)',
  glassFlat: 'rgba(40,28,64,0.72)', // low-power stand-in for blur
  glassTint: 'rgba(120,90,170,0.16)', // Android's glass (no native blur)
  glassEdge: 'rgba(255,255,255,0.16)',
  glassEdgeTop: 'rgba(255,255,255,0.34)',
  scrim: 'rgba(11,6,20,0.55)',

  // Accents
  ember: '#FF6B35',
  rose: '#FF4D8D',
  violet: '#8B5CF6',
  teal: '#2DD4BF',
} as const;

/** The gradient mesh palette (0–1 RGB), drawn over `C.night`. */
export const MESH = {
  base: [0.043, 0.024, 0.078],
  violet: [0.43, 0.16, 0.85],
  plum: [0.55, 0.09, 0.4],
  indigo: [0.19, 0.18, 0.51],
  ember: [1.0, 0.42, 0.21],
  teal: [0.06, 0.46, 0.43],
} as const;

/**
 * Font faces. Pick the face with `fontFamily`; never set `fontWeight`, or
 * Android substitutes a system font. Names match the files in assets/fonts
 * (and their PostScript names, which iOS uses).
 */
export const F = {
  hairline: 'Urbanist-ExtraLight',
  light: 'Urbanist-Light',
  regular: 'Urbanist-Regular',
  medium: 'Urbanist-Medium',
  semibold: 'Urbanist-SemiBold',
} as const;

/** Font files, for Skia text (wordmark, kinetic type drawn on canvas). */
export const FONT_FILES = {
  hairline: require('../assets/fonts/Urbanist-ExtraLight.ttf'),
  light: require('../assets/fonts/Urbanist-Light.ttf'),
} as const;

/** Type scale. */
export const T = {
  display: {
    fontFamily: F.hairline,
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1,
  },
  title: {
    fontFamily: F.light,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  name: {
    fontFamily: F.light,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  heading: { fontFamily: F.regular, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 23 },
  label: {
    fontFamily: F.medium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily: F.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  overline: {
    fontFamily: F.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

/** Corner radii. Glass and cards are soft; pills are fully round. */
export const R = {
  card: 32,
  panel: 28,
  tile: 20,
  field: 18,
  pill: 999,
} as const;

/** Spacing on a 4 pt grid. */
export const S = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  page: 20,
} as const;

/** Blur amounts for native glass (0–100). */
export const BLUR = {
  pill: 18,
  panel: 28,
  bar: 36,
} as const;

/** Motion. Springs for anything touch-driven; timings only for ambient loops. */
export const M = {
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
  springSoft: { damping: 22, stiffness: 120, mass: 1 },
  springBouncy: { damping: 11, stiffness: 180, mass: 0.8 },
  /** 120 bpm: one beat every 500 ms. The pulse lands on beats 2 and 4. */
  beatMs: 500,
  stagger: 32,
} as const;
