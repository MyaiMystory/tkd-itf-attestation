import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GUPS } from '../content/reference';
import { useSettings } from '../lib/settings';
import { C } from '../lib/theme';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Chip({ label, onPress, active }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.chip, active && s.chipOn]}>
      <Text style={[s.chipT, active && { color: C.bg }]}>{label}</Text>
    </Pressable>
  );
}
export function Button({ label, onPress, kind = 'primary', disabled }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost'; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[kind === 'primary' ? s.btn : s.ghost, disabled && { opacity: 0.4 }]}>
      <Text style={kind === 'primary' ? s.btnT : s.ghostT}>{label}</Text>
    </Pressable>
  );
}
export function Belt({ gup, w = 34 }: { gup: number; w?: number }) {
  const g = GUPS.find((x) => x.gup === gup) ?? GUPS[0];
  return (
    <View style={[s.belt, { width: w, backgroundColor: g.color }]}>
      {g.stripe ? <View style={[s.stripe, { backgroundColor: g.stripe }]} /> : null}
    </View>
  );
}

/** Language switch + target belt selector shown at the top of every tab. */
export function TopBar() {
  const { lang, setLang, gup, setGup, t } = useSettings();
  return (
    <View style={s.top}>
      <View style={s.row}>
        <Text style={s.brand} numberOfLines={1}>{t({ uk: 'ТКД ITF · Атестація', en: 'TKD ITF · Grading' })}</Text>
        <View style={s.seg}>
          {(['uk', 'en'] as const).map((l) => (
            <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: lang === l }} onPress={() => setLang(l)} style={[s.segB, lang === l && { backgroundColor: C.ink }]}>
              <Text style={[s.segT, lang === l && { color: C.bg }]}>{l.toUpperCase()}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 8 }}>
        {GUPS.map((g) => (
          <Pressable key={g.gup} accessibilityRole="button" accessibilityLabel={t(g.name)} onPress={() => setGup(g.gup)} style={[s.gup, gup === g.gup && s.gupOn]}>
            <Belt gup={g.gup} w={24} />
            <Text style={s.gupT}>{g.gup ? `${g.gup}` : t({ uk: '1 дан', en: '1 dan' })}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 16 },
  chip: { borderColor: C.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipT: { fontSize: 14, color: C.ink, fontWeight: '500' },
  btn: { backgroundColor: C.red, borderRadius: 12, minHeight: 48, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' },
  btnT: { color: '#fff', fontWeight: '600', fontSize: 16 },
  ghost: { borderColor: C.line, borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center' },
  ghostT: { color: C.ink, fontWeight: '600', fontSize: 16 },
  belt: { height: 12, borderRadius: 2, borderWidth: 1, borderColor: '#0003', overflow: 'hidden' },
  stripe: { position: 'absolute', right: 5, top: 0, bottom: 0, width: 4 },
  top: { backgroundColor: C.card, borderBottomColor: C.line, borderBottomWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flex: 1, fontSize: 17, fontWeight: '800', color: C.ink },
  seg: { flexDirection: 'row', borderColor: C.line, borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  segB: { paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  segT: { fontWeight: '600', color: C.ink },
  gup: { flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: C.line, borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, minHeight: 36 },
  gupOn: { borderColor: C.red, borderWidth: 2 },
  gupT: { fontSize: 13, color: C.ink, fontWeight: '600' },
  h2: { fontSize: 22, fontWeight: '800', color: C.ink },
  h3: { fontSize: 17, fontWeight: '800', color: C.ink },
  body: { fontSize: 16, color: C.ink, lineHeight: 23 },
  small: { fontSize: 13, color: C.mute },
});
