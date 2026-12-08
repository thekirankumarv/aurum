import { useColorScheme } from 'react-native';
import type { MetalId } from './price';

const dark = {
  dark: true,
  bg: '#070B16',
  surface: 'rgba(16,23,42,0.78)',
  surfaceSolid: '#10172A',
  sunken: 'rgba(0,0,0,0.28)',
  border: 'rgba(255,255,255,0.07)',
  highlight: 'rgba(255,255,255,0.06)',
  grid: 'rgba(255,255,255,0.025)',
  glow: 'rgba(229,192,123,0.16)',
  glow2: 'rgba(90,120,220,0.12)',
  text: '#F2EEE4',
  sub: '#AEB5C8',
  muted: '#7D86A0',
  faint: '#5D6680',
  accent: '#E5C07B',
  onAccent: '#0B1020',
  accentSoft: 'rgba(229,192,123,0.14)',
  up: '#8DD3A8',
  upSoft: 'rgba(141,211,168,0.14)',
  down: '#F08A80',
  downSoft: 'rgba(240,138,128,0.14)',
  warn: '#E0A458',
  warnSoft: 'rgba(224,164,88,0.14)',
  scrim: 'rgba(3,5,12,0.62)',
  metal: { gold: '#E5C07B', silver: '#C9D1DC', platinum: '#A9C4D6' } as Record<MetalId, string>,
};

const light: typeof dark = {
  dark: false,
  bg: '#FBF6EA',
  surface: 'rgba(255,255,255,0.86)',
  surfaceSolid: '#FFFFFF',
  sunken: 'rgba(42,34,22,0.05)',
  border: 'rgba(168,128,31,0.16)',
  highlight: 'rgba(255,255,255,0.9)',
  grid: 'rgba(168,128,31,0.05)',
  glow: 'rgba(212,165,60,0.18)',
  glow2: 'rgba(120,140,200,0.10)',
  text: '#2A2216',
  sub: '#5E5340',
  muted: '#8C806A',
  faint: '#B3A88F',
  accent: '#A8801F',
  onAccent: '#FFFFFF',
  accentSoft: 'rgba(168,128,31,0.12)',
  up: '#2F8A4A',
  upSoft: 'rgba(47,138,74,0.12)',
  down: '#C2483B',
  downSoft: 'rgba(194,72,59,0.12)',
  warn: '#B5701F',
  warnSoft: 'rgba(181,112,31,0.12)',
  scrim: 'rgba(42,34,22,0.4)',
  metal: { gold: '#A8801F', silver: '#6F7C8C', platinum: '#5B7C93' },
};

export type Theme = typeof dark;
export const useT = () => (useColorScheme() === 'light' ? light : dark);

export const FONT = { num: 'SpaceGrotesk_600SemiBold', numBold: 'SpaceGrotesk_700Bold', numMedium: 'SpaceGrotesk_500Medium' };

export const TYPE = {
  display: { fontSize: 44, letterSpacing: -1.4, fontFamily: FONT.num },
  headline: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 20, letterSpacing: -0.4, fontFamily: FONT.num },
  subtitle: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 14 },
  label: { fontSize: 12, fontWeight: '500' },
  caption: { fontSize: 11 },
  overline: { fontSize: 12, fontWeight: '600', letterSpacing: 3 },
} as const;

export const SPACE = { gutter: 20, card: 16, gap: 16 };
export const RADIUS = { inner: 8, control: 12, tile: 16, card: 20, sheet: 28, pill: 999 };

// One curve everywhere: quick start, soft landing, no overshoot.
export const EASE = [0.2, 0.8, 0.2, 1] as const;
