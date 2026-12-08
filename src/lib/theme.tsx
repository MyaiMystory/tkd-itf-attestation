import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

/** 2026 look: true-black / soft-white canvas, borderless elevated surfaces, one vivid ITF red, blue and gold accents. */
const light = {
  bg: '#F3F3F6',
  bg2: '#E9E9EE',
  card: '#FFFFFF',
  cardAlt: '#F1F1F5',
  ink: '#0A0A0E',
  mute: '#6E6E78',
  line: '#E4E4EA',
  red: '#F0243A',
  redSoft: '#FDE3E6',
  blue: '#2B5CFF',
  blueSoft: '#E3EAFF',
  ok: '#12A150',
  okSoft: '#DDF5E7',
  gold: '#F2A400',
  goldSoft: '#FFF1CC',
  onAccent: '#FFFFFF',
  stageA: '#FFFFFF',
  stageB: '#D5D8E2',
  glass: '#FFFFFFB8',
  shadow: '#1A1A2E',
};
export type Palette = typeof light;
const dark: Palette = {
  bg: '#000000',
  bg2: '#1C1C20',
  card: '#131316',
  cardAlt: '#1D1D22',
  ink: '#FFFFFF',
  mute: '#9292A0',
  line: '#26262C',
  red: '#FF3B50',
  redSoft: '#3B1218',
  blue: '#5C86FF',
  blueSoft: '#131E42',
  ok: '#32D56F',
  okSoft: '#0E2E1B',
  gold: '#FFD23F',
  goldSoft: '#33290A',
  onAccent: '#FFFFFF',
  stageA: '#24252E',
  stageB: '#050507',
  glass: '#1C1C21B8',
  shadow: '#000000',
};

/** Manrope: one modern geometric family with full Cyrillic; hierarchy comes from weight and size. */
export const F = {
  display: 'Manrope_800ExtraBold',
  displayM: 'Manrope_700Bold',
  body: 'Manrope_500Medium',
  medium: 'Manrope_600SemiBold',
  semi: 'Manrope_700Bold',
  bold: 'Manrope_800ExtraBold',
} as const;

export const R = { sm: 12, md: 18, lg: 26, xl: 34, pill: 999 } as const;
/** Height reserved at the bottom of scroll views for the floating tab bar. */
export const TAB_SPACE = 104;

export type ThemeMode = 'system' | 'light' | 'dark';
interface Theme { c: Palette; dark: boolean }
const Ctx = createContext<Theme>({ c: light, dark: false });

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const sys = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && sys === 'dark');
  const value = useMemo(() => ({ c: isDark ? dark : light, dark: isDark }), [isDark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useTheme = () => useContext(Ctx);

/** Build a StyleSheet from the current palette, memoised per theme. */
export function useStyles<T>(make: (c: Palette, dark: boolean) => T): T {
  const { c, dark: d } = useTheme();
  return useMemo(() => make(c, d), [c, d, make]);
}

/** Depth: soft, wide shadow in light mode; in dark mode surfaces separate by tone, not borders. */
export const shadow = (c: Palette, dark: boolean, lift = 1) =>
  dark
    ? {}
    : { shadowColor: c.shadow, shadowOpacity: 0.08 * lift, shadowRadius: 18 * lift, shadowOffset: { width: 0, height: 8 * lift }, elevation: 3 * lift };
