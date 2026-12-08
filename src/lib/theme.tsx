import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

/** Colour palettes inspired by ITF Taekwon-Do: dobok white, belt black, taegeuk red & blue, gold medals. */
const light = {
  bg: '#F3F4F8',
  bg2: '#E8EAF1',
  card: '#FFFFFF',
  cardAlt: '#F6F7FA',
  ink: '#0D1220',
  mute: '#626A7D',
  line: '#E0E3EB',
  red: '#D7263D',
  redSoft: '#FDE7EA',
  blue: '#1E4FD8',
  blueSoft: '#E5ECFF',
  ok: '#0F9D4F',
  okSoft: '#E1F5EA',
  gold: '#D99A00',
  goldSoft: '#FFF3D1',
  onAccent: '#FFFFFF',
  heroA: '#0D1220',
  heroB: '#1C2D63',
  stageA: '#EEF0F6',
  stageB: '#D9DEEA',
  tabBar: '#FFFFFF',
  shadow: '#0D1220',
};
export type Palette = typeof light;
const dark: Palette = {
  bg: '#090C15',
  bg2: '#10152A',
  card: '#141A2B',
  cardAlt: '#1A2135',
  ink: '#F1F3F9',
  mute: '#8A93A9',
  line: '#242C43',
  red: '#FF4D5E',
  redSoft: '#3A1720',
  blue: '#5B8CFF',
  blueSoft: '#162348',
  ok: '#2FD07A',
  okSoft: '#10301F',
  gold: '#FFC233',
  goldSoft: '#3A2D0C',
  onAccent: '#FFFFFF',
  heroA: '#1A0E1A',
  heroB: '#14224D',
  stageA: '#1B2236',
  stageB: '#0E1322',
  tabBar: '#10152A',
  shadow: '#000000',
};

/** Oswald: condensed, sporty display face; Inter: readable body text. Both have Cyrillic. */
export const F = {
  display: 'Oswald_700Bold',
  displayM: 'Oswald_500Medium',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const R = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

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

/** Soft card shadow that works on iOS, Android and web. */
export const shadow = (c: Palette, dark: boolean, lift = 1) =>
  dark
    ? { borderWidth: 1, borderColor: c.line }
    : { shadowColor: c.shadow, shadowOpacity: 0.07 * lift, shadowRadius: 12 * lift, shadowOffset: { width: 0, height: 4 * lift }, elevation: 2 * lift };
