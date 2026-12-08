import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useTabBarHidden } from '../lib/chrome';
import { FEATURES } from '../lib/features';
import { tap } from '../lib/feedback';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../lib/theme';
import { Glass, Icon, type IconName } from './ui';

const ICONS: Record<string, [IconName, IconName]> = {
  index: ['today', 'today-outline'],
  atlas: ['body', 'body-outline'],
  trainer: ['videocam', 'videocam-outline'],
  quiz: ['school', 'school-outline'],
  reference: ['book', 'book-outline'],
  league: ['trophy', 'trophy-outline'],
  progress: ['person-circle', 'person-circle-outline'],
};

/** Floating frosted-glass tab bar; the active tab expands into a red pill with its label. */
export default function TabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  const st = useStyles(mk);
  const hidden = useTabBarHidden();
  const off = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(off, { toValue: hidden ? 1 : 0, useNativeDriver: true, damping: 20, stiffness: 220 }).start();
  }, [hidden, off]);
  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={[st.wrap, { bottom: Math.max(insets.bottom, 12), transform: [{ translateY: off.interpolate({ inputRange: [0, 1], outputRange: [0, 140] }) }] }]}
    >
      <Glass radius={R.pill} intensity={60} style={st.bar}>
        <View style={st.row}>
          {state.routes.map((r, i) => (r.name === 'trainer' && !FEATURES.trainer ? null : (
            <Tab key={r.key} name={r.name} label={String(descriptors[r.key]?.options.title ?? r.name)} active={state.index === i} onPress={() => { tap(); navigateToTab(r.key); }} />
          )))}
        </View>
      </Glass>
    </Animated.View>
  );
}

function Tab({ name, label, active, onPress }: { name: string; label: string; active: boolean; onPress: () => void }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  const v = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: active ? 1 : 0, useNativeDriver: false, damping: 18, stiffness: 220 }).start();
  }, [active, v]);
  const [on, offI] = ICONS[name] ?? ['ellipse', 'ellipse-outline'];
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label} onPress={onPress} style={[st.tab, { flexGrow: active ? 3 : 1 }]}>
      <Animated.View style={[st.pill, { backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [c.red + '00', c.red] }) }]}>
        <Icon name={active ? on : offI} size={22} color={active ? '#fff' : c.mute} />
        {active ? <Text numberOfLines={1} style={st.label}>{label}</Text> : null}
      </Animated.View>
    </Pressable>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, ...shadow(c, dark, 1.6) },
  bar: { borderWidth: StyleSheet.hairlineWidth, borderColor: dark ? '#ffffff22' : '#00000010' },
  row: { flexDirection: 'row', padding: 7, gap: 4 },
  tab: { flexBasis: 0, minHeight: 52, justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 52, borderRadius: R.pill, paddingHorizontal: 10 },
  label: { fontFamily: F.bold, fontSize: 13.5, color: '#fff', letterSpacing: -0.2 },
});
