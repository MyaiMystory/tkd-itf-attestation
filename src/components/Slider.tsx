import { useRef } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useTheme } from '../lib/theme';

/** Minimal timeline scrubber (no native dependency). */
export default function Slider({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  const { c } = useTheme();
  const width = useRef(1);
  const x0 = useRef(0);
  const set = (x: number) => onChange(Math.max(0, Math.min(max, (x / width.current) * max)));
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => { x0.current = e.nativeEvent.locationX; set(x0.current); },
      onPanResponderMove: (_, g) => set(x0.current + g.dx),
    }),
  ).current;
  const pct = `${(value / max) * 100}%` as const;
  return (
    <View
      accessibilityRole="adjustable"
      accessibilityValue={{ min: 0, max, now: Math.round(value) }}
      onLayout={(e: LayoutChangeEvent) => (width.current = e.nativeEvent.layout.width || 1)}
      style={st.hit}
      {...pan.panHandlers}
    >
      <View style={[st.track, { backgroundColor: c.line }]} pointerEvents="none"><View style={[st.fill, { width: pct, backgroundColor: c.red }]} /></View>
      <View style={[st.thumb, { left: pct, backgroundColor: c.card, borderColor: c.red }]} pointerEvents="none" />
    </View>
  );
}
const st = StyleSheet.create({
  hit: { height: 44, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6 },
  thumb: { position: 'absolute', width: 22, height: 22, marginLeft: -11, borderRadius: 11, borderWidth: 4 },
});
