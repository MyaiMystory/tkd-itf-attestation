import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View,
  type GestureResponderEvent, type PressableProps, type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { GUPS } from '../content/reference';
import { tap } from '../lib/feedback';
import { levelOf, loadProgress } from '../lib/progress';
import { useSettings } from '../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette, type ThemeMode } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = Ionicons;

/* ───────────── motion helpers ───────────── */

const APressable = Animated.createAnimatedComponent(Pressable);
/** Pressable that springs down slightly when touched. */
export function Press({ style, children, onPress, haptic = true, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode; haptic?: boolean }) {
  const k = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(k, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return (
    <APressable
      accessibilityRole="button"
      {...rest}
      style={[style, { transform: [{ scale: k }] }]}
      onPressIn={() => to(0.96)}
      onPressOut={() => to(1)}
      onPress={(e: GestureResponderEvent) => { if (haptic) tap(); onPress?.(e); }}
    >
      {children}
    </APressable>
  );
}

/** Fades and slides children in on mount (and whenever `trigger` changes). */
export function FadeIn({ children, delay = 0, trigger, style }: { children: ReactNode; delay?: number; trigger?: unknown; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 360, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [trigger, delay, v]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Animated horizontal progress bar. */
export function ProgressBar({ value, color, height = 8, track }: { value: number; color?: string; height?: number; track?: string }) {
  const { c } = useTheme();
  const w = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.timing(w, { toValue: value, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, w]);
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track ?? c.line, overflow: 'hidden' }}>
      <Animated.View style={{ height, borderRadius: height, backgroundColor: color ?? c.red, width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) }} />
    </View>
  );
}

const ACircle = Animated.createAnimatedComponent(Circle);
/** Circular progress ring with a label in the middle. */
export function Ring({ value, size = 120, stroke = 12, color, children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const { c } = useTheme();
  const r = (size - stroke) / 2, len = 2 * Math.PI * r;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, v]);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2} cy={size / 2} r={r} stroke={color ?? c.red} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${len} ${len}`}
          strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [len, 0], extrapolate: 'clamp' })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/* ───────────── basic building blocks ───────────── */

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const st = useStyles(mk);
  return <View style={[st.card, style]}>{children}</View>;
}

export function H({ children, size = 'l', style }: { children: ReactNode; size?: 'xl' | 'l' | 'm'; style?: StyleProp<TextStyle> }) {
  const st = useStyles(mk);
  return <Text style={[size === 'xl' ? st.hxl : size === 'l' ? st.hl : st.hm, style]}>{children}</Text>;
}
export function P({ children, mute, small, style, ...rest }: { children: ReactNode; mute?: boolean; small?: boolean; style?: StyleProp<TextStyle> } & ComponentProps<typeof Text>) {
  const st = useStyles(mk);
  return <Text {...rest} style={[small ? st.small : st.body, mute && st.mute, style]}>{children}</Text>;
}
/** Small uppercase label above a section. */
export function Eyebrow({ children, color, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const st = useStyles(mk);
  return <Text style={[st.eyebrow, color ? { color } : null, style]}>{children}</Text>;
}

export function Chip({ label, onPress, active, icon }: { label: string; onPress: () => void; active?: boolean; icon?: IconName }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  return (
    <Press accessibilityState={{ selected: !!active }} onPress={onPress} style={[st.chip, active && st.chipOn]}>
      {icon ? <Icon name={icon} size={16} color={active ? c.bg : c.ink} /> : null}
      <Text style={[st.chipT, active && { color: c.bg }]}>{label}</Text>
    </Press>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled, icon, style }: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const fg = kind === 'primary' ? c.onAccent : c.ink;
  return (
    <Press disabled={disabled} onPress={onPress} style={[st.btn, kind === 'primary' ? st.btnP : kind === 'secondary' ? st.btnS : st.btnG, disabled && { opacity: 0.4 }, style]}>
      {icon ? <Icon name={icon} size={19} color={fg} /> : null}
      <Text style={[st.btnT, { color: fg }]}>{label}</Text>
    </Press>
  );
}

export function Belt({ gup, w = 34, h = 12 }: { gup: number; w?: number; h?: number }) {
  const st = useStyles(mk);
  const g = GUPS.find((x) => x.gup === gup) ?? GUPS[0];
  return (
    <View style={[st.belt, { width: w, height: h, backgroundColor: g.color }]}>
      {g.stripe ? <View style={[st.stripe, { backgroundColor: g.stripe, width: Math.max(3, h / 3) }]} /> : null}
    </View>
  );
}
export const gupLabel = (g: number, t: (s: { uk: string; en: string }) => string) => g ? `${g} ${t({ uk: 'гуп', en: 'gup' })}` : t({ uk: '1 дан', en: '1 dan' });

/** Segmented control. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const st = useStyles(mk);
  return (
    <View style={st.seg}>
      {options.map(([k, label]) => (
        <Press key={k} accessibilityState={{ selected: value === k }} onPress={() => onChange(k)} style={[st.segB, value === k && st.segOn]}>
          <Text style={[st.segT, value === k && st.segTOn]}>{label}</Text>
        </Press>
      ))}
    </View>
  );
}

/* ───────────── screen chrome ───────────── */

/** Tiny emblem: the red/blue taegeuk split used by ITF-style branding. */
export function Emblem({ size = 30 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', transform: [{ rotate: '-30deg' }], borderWidth: 2, borderColor: '#fff' }}>
      <View style={{ flex: 1, backgroundColor: '#E63946' }} />
      <View style={{ flex: 1, backgroundColor: '#2F5BEA' }} />
    </View>
  );
}

/** Gradient header with brand, XP level and target-belt/settings button. */
export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const { gup, t } = useSettings();
  const insets = useSafeAreaInsets();
  const [xp, setXp] = useState(0);
  const [open, setOpen] = useState(false);
  useFocusEffect(useCallback(() => { loadProgress().then((p) => setXp(p.xp)); }, []));
  const lv = levelOf(xp);
  return (
    <LinearGradient colors={[c.heroA, c.heroB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.hero, { paddingTop: insets.top + 10 }]}>
      <View style={st.heroRow}>
        <Emblem />
        <Text style={st.brand}>TKD ITF</Text>
        <View style={{ flex: 1 }} />
        <View style={st.lvl} accessibilityLabel={`${t({ uk: 'Рівень', en: 'Level' })} ${lv.level}, ${xp} XP`}>
          <Icon name="flash" size={14} color="#FFC233" />
          <Text style={st.lvlT}>{t({ uk: 'Рів.', en: 'Lv' })} {lv.level}</Text>
          <View style={{ width: 34 }}><ProgressBar value={lv.frac} height={4} color="#FFC233" track="#ffffff33" /></View>
        </View>
        <Press onPress={() => setOpen(true)} style={st.beltBtn} accessibilityLabel={t({ uk: 'Налаштування і цільовий пояс', en: 'Settings and target belt' })}>
          <Belt gup={gup} w={22} h={9} />
          <Icon name="settings-sharp" size={16} color="#fff" />
        </Press>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={st.heroTitle}>{title}</Text>
          {subtitle ? <Text style={st.heroSub}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      <SettingsSheet open={open} onClose={() => setOpen(false)} />
    </LinearGradient>
  );
}

export function Screen({ title, subtitle, right, children, scroll = true, scrollProps, trigger }: {
  title: string; subtitle?: string; right?: ReactNode; children: ReactNode; scroll?: boolean; scrollProps?: ScrollViewProps; trigger?: unknown;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={title} subtitle={subtitle} right={right} />
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" {...scrollProps}>
          <FadeIn trigger={trigger} style={{ gap: 14 }}>{children}</FadeIn>
        </ScrollView>
      ) : children}
    </View>
  );
}

/** Bottom sheet: language, theme and the belt you are preparing for. */
export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const { lang, setLang, gup, setGup, theme, setTheme, t } = useSettings();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose} accessibilityLabel={t({ uk: 'Закрити', en: 'Close' })} />
      <SafeAreaView edges={['bottom']} style={st.sheet}>
        <View style={st.grab} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <H style={{ flex: 1 }}>{t({ uk: 'Налаштування', en: 'Settings' })}</H>
          <Press onPress={onClose} style={st.close} accessibilityLabel={t({ uk: 'Закрити', en: 'Close' })}><Icon name="close" size={22} color={c.ink} /></Press>
        </View>
        <Eyebrow style={{ marginTop: 14 }}>{t({ uk: 'Мова', en: 'Language' })}</Eyebrow>
        <Segmented value={lang} onChange={setLang} options={[['uk', 'Українська'], ['en', 'English']]} />
        <Eyebrow style={{ marginTop: 14 }}>{t({ uk: 'Тема', en: 'Theme' })}</Eyebrow>
        <Segmented<ThemeMode> value={theme} onChange={setTheme} options={[['system', t({ uk: 'Авто', en: 'Auto' })], ['light', t({ uk: 'Світла', en: 'Light' })], ['dark', t({ uk: 'Темна', en: 'Dark' })]]} />
        <Eyebrow style={{ marginTop: 14 }}>{t({ uk: 'Готуюсь до атестації на', en: 'Preparing for' })}</Eyebrow>
        <View style={st.beltGrid}>
          {GUPS.map((g) => (
            <Press key={g.gup} accessibilityLabel={t(g.name)} accessibilityState={{ selected: gup === g.gup }} onPress={() => setGup(g.gup)} style={[st.beltCell, gup === g.gup && st.beltCellOn]}>
              <Belt gup={g.gup} w={40} h={12} />
              <Text style={st.beltCellT}>{gupLabel(g.gup, t)}</Text>
            </Press>
          ))}
        </View>
        <Button label={t({ uk: 'Готово', en: 'Done' })} onPress={onClose} style={{ marginTop: 16 }} />
      </SafeAreaView>
    </Modal>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: R.lg, padding: 16, ...shadow(c, dark) },
  hxl: { fontFamily: F.display, fontSize: 30, color: c.ink, letterSpacing: 0.3 },
  hl: { fontFamily: F.display, fontSize: 22, color: c.ink, letterSpacing: 0.3 },
  hm: { fontFamily: F.semi, fontSize: 16, color: c.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: c.ink },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: c.ink },
  mute: { color: c.mute },
  eyebrow: { fontFamily: F.semi, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: c.mute, marginBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.cardAlt, borderColor: c.line, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 40 },
  chipOn: { backgroundColor: c.ink, borderColor: c.ink },
  chipT: { fontFamily: F.medium, fontSize: 14, color: c.ink },
  btn: { flexDirection: 'row', gap: 8, borderRadius: R.md, minHeight: 52, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' },
  btnP: { backgroundColor: c.red },
  btnS: { backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.line },
  btnG: { backgroundColor: 'transparent' },
  btnT: { fontFamily: F.semi, fontSize: 16 },
  belt: { borderRadius: 3, borderWidth: 1, borderColor: '#0003', overflow: 'hidden' },
  stripe: { position: 'absolute', right: '18%', top: 0, bottom: 0 },
  seg: { flexDirection: 'row', backgroundColor: c.bg2, borderRadius: R.md, padding: 4, gap: 4 },
  segB: { flex: 1, minHeight: 42, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: c.card, ...shadow(c, dark, 0.6) },
  segT: { fontFamily: F.medium, fontSize: 14, color: c.mute },
  segTOn: { color: c.ink, fontFamily: F.semi },
  hero: { paddingHorizontal: 18, paddingBottom: 20, borderBottomLeftRadius: R.xl, borderBottomRightRadius: R.xl },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { fontFamily: F.display, fontSize: 18, color: '#fff', letterSpacing: 1.5 },
  lvl: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#ffffff1f', borderRadius: R.pill, paddingHorizontal: 10, minHeight: 34 },
  lvlT: { fontFamily: F.semi, fontSize: 13, color: '#fff' },
  beltBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff1f', borderRadius: R.pill, paddingHorizontal: 12, minHeight: 40 },
  heroTitle: { fontFamily: F.display, fontSize: 34, color: '#fff', textTransform: 'uppercase', letterSpacing: 0.8, lineHeight: 42 },
  heroSub: { fontFamily: F.body, fontSize: 14, color: '#ffffffb3', marginTop: 2 },
  scrim: { flex: 1, backgroundColor: '#0009' },
  sheet: { backgroundColor: c.card, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.line, marginBottom: 12 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.cardAlt },
  beltGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  beltCell: { width: '31%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: R.md, backgroundColor: c.cardAlt, borderWidth: 2, borderColor: 'transparent' },
  beltCellOn: { borderColor: c.red, backgroundColor: c.redSoft },
  beltCellT: { fontFamily: F.medium, fontSize: 13, color: c.ink },
});
