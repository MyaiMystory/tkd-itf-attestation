import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { BlurView } from 'expo-blur';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Animated, Dimensions, Easing, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View,
  type GestureResponderEvent, type PressableProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { GUPS } from '../content/reference';
import { setKoreanVoice, speakKorean, type KoVoice } from '../lib/advisor';
import { tap } from '../lib/feedback';
import { loadProgress } from '../lib/progress';
import { askPermission } from '../lib/notify';
import { useSettings } from '../lib/settings';
import { F, R, TAB_SPACE, shadow, useStyles, useTheme, type Palette, type ThemeMode } from '../lib/theme';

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
export function Ring({ value, size = 120, stroke = 12, color, track, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const { c } = useTheme();
  const r = (size - stroke) / 2, len = 2 * Math.PI * r;
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [value, v]);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? c.bg2} strokeWidth={stroke} fill="none" />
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

/** Belt swatch. `dan` (1–9) draws a black belt with that many gold bars near the end. */
export function Belt({ gup, dan, w = 34, h = 12 }: { gup: number; dan?: number; w?: number; h?: number }) {
  const st = useStyles(mk);
  const g = GUPS.find((x) => x.gup === gup) ?? GUPS[0];
  if (dan) {
    const bw = Math.max(2, h / 5);
    return (
      <View style={[st.belt, { width: w, height: h, backgroundColor: '#141414', borderWidth: StyleSheet.hairlineWidth, borderColor: '#8a8a8a', flexDirection: 'row', justifyContent: 'flex-end', gap: Math.max(1.5, bw * 0.7), paddingRight: h * 0.5 }]}>
        {Array.from({ length: dan }, (_, i) => <View key={i} style={{ width: bw, height: '100%', backgroundColor: '#d4a72c' }} />)}
      </View>
    );
  }
  return (
    <View style={[st.belt, { width: w, height: h, backgroundColor: g.color }]}>
      {g.stripe ? <View style={[st.stripe, { backgroundColor: g.stripe, width: Math.max(3, h / 3) }]} /> : null}
    </View>
  );
}
export const gupLabel = (g: number, t: (s: { uk: string; en: string }) => string) => g ? `${g} ${t({ uk: 'куп', en: 'gup' })}` : t({ uk: '1 дан', en: '1 dan' });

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

/** Frosted-glass surface (real blur on iOS/web, tinted fallback elsewhere). */
export function Glass({ children, style, radius = R.lg, intensity = 50 }: { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; intensity?: number }) {
  const { c, dark } = useTheme();
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <BlurView intensity={intensity} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: c.glass }]} />
      {children}
    </View>
  );
}

/** Belt pill (opens settings) on the left, streak and XP counters on the right. */
export function TopStats({ onDark }: { onDark?: boolean }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const { gup, t } = useSettings();
  const [p, setP] = useState({ xp: 0, days: 0 });
  const [open, setOpen] = useState(false);
  useFocusEffect(useCallback(() => { loadProgress().then((x) => setP({ xp: x.xp, days: x.days })); }, []));
  const ink = onDark ? '#fff' : c.ink;
  return (
    <>
      <Press onPress={() => setOpen(true)} style={[st.beltBtn, onDark && { backgroundColor: '#ffffff24' }]} accessibilityLabel={t({ uk: 'Налаштування і цільовий пояс', en: 'Settings and target belt' })}>
        <Belt gup={gup} w={26} h={10} />
        <Text style={[st.beltBtnT, { color: ink }]}>{gupLabel(gup, t)}</Text>
        <Icon name="chevron-down" size={14} color={ink} />
      </Press>
      <View style={{ flex: 1 }} />
      <View style={st.stat} accessibilityLabel={`${p.days} ${t({ uk: 'днів поспіль', en: 'day streak' })}`}>
        <Icon name="flame" size={18} color={c.red} /><Text style={[st.statT, { color: ink }]}>{p.days}</Text>
      </View>
      <View style={st.stat} accessibilityLabel={`${p.xp} XP`}>
        <Icon name="flash" size={18} color={c.gold} /><Text style={[st.statT, { color: ink }]}>{p.xp}</Text>
      </View>
      <SettingsSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Screen with an iOS-style large title that collapses into a frosted top bar on scroll. */
export function Screen({ title, subtitle, children, trigger }: { title: string; subtitle?: string; children: ReactNode; trigger?: unknown }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  const BAR = 54;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + BAR + 8, paddingHorizontal: 20, paddingBottom: TAB_SPACE + insets.bottom + 16, gap: 16 }}
      >
        <Animated.View style={{
          opacity: y.interpolate({ inputRange: [0, 50], outputRange: [1, 0], extrapolate: 'clamp' }),
          transform: [{ scale: y.interpolate({ inputRange: [-120, 0], outputRange: [1.12, 1], extrapolateRight: 'clamp' }) }],
          transformOrigin: 'left bottom',
        }}>
          <Text style={st.big} accessibilityRole="header">{title}</Text>
          {subtitle ? <Text style={st.bigSub}>{subtitle}</Text> : null}
        </Animated.View>
        <FadeIn trigger={trigger} style={{ gap: 16 }}>{children}</FadeIn>
      </Animated.ScrollView>

      <View style={[st.bar, { height: insets.top + BAR, paddingTop: insets.top }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: y.interpolate({ inputRange: [8, 50], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
          <Glass radius={0} intensity={70} style={StyleSheet.absoluteFill} />
          <View style={st.barLine} />
        </Animated.View>
        <View style={st.barRow}>
          <TopStats />
          <Animated.Text pointerEvents="none" numberOfLines={1} style={[st.barTitle, {
            opacity: y.interpolate({ inputRange: [40, 70], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ translateY: y.interpolate({ inputRange: [40, 70], outputRange: [8, 0], extrapolate: 'clamp' }) }],
          }]}>{title}</Animated.Text>
        </View>
      </View>
    </View>
  );
}

/** Bottom sheet with spring-in, scrim and drag-to-dismiss on the handle. */
export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const H = Dimensions.get('window').height;
  const ty = useRef(new Animated.Value(H)).current;
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) {
      setShown(true);
      Animated.spring(ty, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240, mass: 0.9 }).start();
    } else if (shown) {
      Animated.timing(ty, { toValue: H, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setShown(false));
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
    onPanResponderMove: (_, g) => { if (g.dy > 0) ty.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 110 || g.vy > 0.9) onCloseRef.current();
      else Animated.spring(ty, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 240 }).start();
    },
  })).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: ty.interpolate({ inputRange: [0, H], outputRange: [0.55, 0], extrapolate: 'clamp' }) }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View style={[st.sheet, { paddingBottom: insets.bottom + 20, maxHeight: H - insets.top - 40, transform: [{ translateY: ty }] }]}>
          <View {...pan.panHandlers} style={st.sheetHead}>
            <View style={st.grab} />
            {title ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
                <Text style={[st.hl, { flex: 1 }]}>{title}</Text>
                <Press onPress={onClose} style={st.close} accessibilityLabel="Close"><Icon name="close" size={20} color={c.ink} /></Press>
              </View>
            ) : null}
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Language, theme and the belt you are preparing for. */
export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useStyles(mk);
  const { lang, setLang, gup, setGup, theme, setTheme, koVoice, setKoVoice, reminders, setReminders, t } = useSettings();
  return (
    <Sheet open={open} onClose={onClose} title={t({ uk: 'Налаштування', en: 'Settings' })}>
      <Eyebrow style={{ marginTop: 6 }}>{t({ uk: 'Готуюсь до атестації на', en: 'Preparing for' })}</Eyebrow>
      <View style={st.beltGrid}>
        {GUPS.filter((g) => g.gup < 10).map((g) => (
          <Press key={g.gup} accessibilityLabel={t(g.name)} accessibilityState={{ selected: gup === g.gup }} onPress={() => setGup(g.gup)} style={[st.beltCell, gup === g.gup && st.beltCellOn]}>
            <Belt gup={g.gup} w={44} h={13} />
            <Text style={st.beltCellT}>{gupLabel(g.gup, t)}</Text>
          </Press>
        ))}
      </View>
      <Eyebrow style={{ marginTop: 18 }}>{t({ uk: 'Мова', en: 'Language' })}</Eyebrow>
      <Segmented value={lang} onChange={setLang} options={[['uk', 'Українська'], ['en', 'English']]} />
      <Eyebrow style={{ marginTop: 18 }}>{t({ uk: 'Голос корейської озвучки', en: 'Korean voice' })}</Eyebrow>
      <Segmented<KoVoice> value={koVoice} onChange={(v) => { setKoVoice(v); setKoreanVoice(v); speakKorean('차렷'); }} options={[['f', t({ uk: 'Жіночий', en: 'Female' })], ['m', t({ uk: 'Чоловічий', en: 'Male' })], ['system', t({ uk: 'Системний', en: 'System' })]]} />
      <Eyebrow style={{ marginTop: 18 }}>{t({ uk: 'Нагадування о 19:00', en: 'Reminder at 7 pm' })}</Eyebrow>
      <Segmented<'on' | 'off'> value={reminders ? 'on' : 'off'} onChange={(v) => { setReminders(v === 'on'); if (v === 'on') askPermission(); }} options={[['on', t({ uk: 'Увімкнено', en: 'On' })], ['off', t({ uk: 'Вимкнено', en: 'Off' })]]} />
      <Eyebrow style={{ marginTop: 18 }}>{t({ uk: 'Тема', en: 'Theme' })}</Eyebrow>
      <Segmented<ThemeMode> value={theme} onChange={setTheme} options={[['system', t({ uk: 'Авто', en: 'Auto' })], ['light', t({ uk: 'Світла', en: 'Light' })], ['dark', t({ uk: 'Темна', en: 'Dark' })]]} />
    </Sheet>
  );
}

/** One-shot confetti burst from the top of the screen. */
export function Confetti({ count = 36 }: { count?: number }) {
  const { width, height } = Dimensions.get('window');
  const v = useRef(new Animated.Value(0)).current;
  const bits = useRef(Array.from({ length: count }, (_, i) => ({
    x: Math.random() * width, dx: (Math.random() - 0.5) * 160, rot: Math.random() * 720 - 360,
    delay: Math.random() * 0.35, w: 6 + Math.random() * 6, h: 10 + Math.random() * 8,
    col: ['#FF3B50', '#5C86FF', '#FFD23F', '#32D56F', '#FFFFFF'][i % 5],
  }))).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [v]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bits.map((b, i) => {
        const p = v.interpolate({ inputRange: [b.delay, 1], outputRange: [0, 1], extrapolate: 'clamp' });
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: b.x, top: -20, width: b.w, height: b.h, borderRadius: 2, backgroundColor: b.col,
            opacity: p.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.85] }) },
              { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) },
              { rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.rot}deg`] }) },
            ],
          }} />
        );
      })}
    </View>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: R.lg, padding: 20, ...shadow(c, dark) },
  hxl: { fontFamily: F.display, fontSize: 32, lineHeight: 38, color: c.ink, letterSpacing: -0.8 },
  hl: { fontFamily: F.display, fontSize: 22, lineHeight: 28, color: c.ink, letterSpacing: -0.4 },
  hm: { fontFamily: F.semi, fontSize: 17, lineHeight: 22, color: c.ink, letterSpacing: -0.2 },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 24, color: c.ink },
  small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: c.ink },
  mute: { color: c.mute },
  eyebrow: { fontFamily: F.semi, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: c.mute, marginBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 16, minHeight: 44, ...shadow(c, dark, 0.5) },
  chipOn: { backgroundColor: c.ink },
  chipT: { fontFamily: F.semi, fontSize: 14, color: c.ink },
  btn: { flexDirection: 'row', gap: 8, borderRadius: R.pill, minHeight: 58, paddingHorizontal: 24, justifyContent: 'center', alignItems: 'center' },
  btnP: { backgroundColor: c.red, shadowColor: c.red, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  btnS: { backgroundColor: c.cardAlt },
  btnG: { backgroundColor: 'transparent' },
  btnT: { fontFamily: F.bold, fontSize: 17, letterSpacing: -0.2 },
  belt: { borderRadius: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: '#0004', overflow: 'hidden' },
  stripe: { position: 'absolute', right: '18%', top: 0, bottom: 0 },
  seg: { flexDirection: 'row', backgroundColor: c.cardAlt, borderRadius: R.md, padding: 4, gap: 4 },
  segB: { flex: 1, minHeight: 44, borderRadius: R.sm + 2, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: dark ? '#34343C' : c.card, ...shadow(c, dark, 0.5) },
  segT: { fontFamily: F.medium, fontSize: 15, color: c.mute },
  segTOn: { color: c.ink, fontFamily: F.semi },
  big: { fontFamily: F.display, fontSize: 40, lineHeight: 46, color: c.ink, letterSpacing: -1.4 },
  bigSub: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: c.mute, marginTop: 4 },
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  barLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: c.line },
  barRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  barTitle: { position: 'absolute', left: 130, right: 130, textAlign: 'center', fontFamily: F.semi, fontSize: 17, color: c.ink, letterSpacing: -0.3 },
  beltBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 40, ...shadow(c, dark, 0.5) },
  beltBtnT: { fontFamily: F.semi, fontSize: 14 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 },
  statT: { fontFamily: F.bold, fontSize: 16, letterSpacing: -0.3 },
  sheet: { backgroundColor: dark ? '#17171B' : c.card, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, paddingHorizontal: 20 },
  sheetHead: { alignItems: 'center', paddingTop: 10, paddingBottom: 8 },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: c.line, marginBottom: 12 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.cardAlt },
  beltGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  beltCell: { width: '22%', flexGrow: 1, alignItems: 'center', gap: 8, paddingVertical: 12, borderRadius: R.md, backgroundColor: c.cardAlt, borderWidth: 2, borderColor: 'transparent' },
  beltCellOn: { borderColor: c.red, backgroundColor: c.redSoft },
  beltCellT: { fontFamily: F.medium, fontSize: 13, color: c.ink },
});
