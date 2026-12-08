import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, TopBar, s } from '../../components/ui';
import { CATEGORIES } from '../../content/reference';
import { loadProgress, resetProgress, type Progress } from '../../lib/progress';
import { useSettings } from '../../lib/settings';
import { C } from '../../lib/theme';

export default function ProgressScreen() {
  const { t } = useSettings();
  const [p, setP] = useState<Progress | null>(null);
  const [armed, setArmed] = useState(false);
  useFocusEffect(useCallback(() => { loadProgress().then(setP); setArmed(false); }, []));
  if (!p) return null;
  const tot = Object.values(p.cat).reduce((a, c) => [a[0] + c[0], a[1] + c[1]], [0, 0]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
        <Text style={s.h2}>{t({ uk: 'Ваш прогрес', en: 'Your progress' })}</Text>
        <Card>
          <Text style={st.big}>{tot[1] ? Math.round((tot[0] / tot[1]) * 100) : 0}%</Text>
          <Text style={s.small}>{t({ uk: 'правильних відповідей', en: 'correct answers' })} · {tot[0]}/{tot[1]}</Text>
          {Object.keys(CATEGORIES).filter((c) => p.cat[c]).map((c) => {
            const [ok, n] = p.cat[c], pc = Math.round((ok / n) * 100);
            return (
              <View key={c} style={st.row}>
                <Text style={[s.body, { width: 120 }]}>{t(CATEGORIES[c])}</Text>
                <View style={st.bar}><View style={[st.barI, { width: `${pc}%`, backgroundColor: pc >= 70 ? C.ok : C.red }]} /></View>
                <Text style={[s.body, { width: 46, textAlign: 'right' }]}>{pc}%</Text>
              </View>
            );
          })}
          {!tot[1] && <Text style={[s.body, { marginTop: 8 }]}>{t({ uk: 'Пройдіть перший тест, і тут з’явиться статистика за темами.', en: 'Take your first quiz to see stats by topic.' })}</Text>}
        </Card>
        <Card>
          <Text style={s.h3}>{t({ uk: 'Пробні атестації', en: 'Mock gradings' })}</Text>
          {p.exams.slice(-8).reverse().map((e, i) => (
            <View key={i} style={st.row}>
              <Text style={[s.body, { flex: 1 }]}>{e.date}</Text>
              <Text style={[s.body, { width: 80 }]}>{e.gup ? `${e.gup} ${t({ uk: 'гуп', en: 'gup' })}` : t({ uk: '1 дан', en: '1 dan' })}</Text>
              <Text style={[s.body, { width: 50, textAlign: 'right', color: e.pct >= 70 ? C.ok : C.red }]}>{e.pct}%</Text>
            </View>
          ))}
          {!p.exams.length && <Text style={s.small}>{t({ uk: 'Ще не було.', en: 'None yet.' })}</Text>}
          <View style={{ marginTop: 12 }}>
            <Button kind="ghost" label={armed ? t({ uk: 'Натисніть ще раз для підтвердження', en: 'Tap again to confirm' }) : t({ uk: 'Скинути прогрес', en: 'Reset progress' })}
              onPress={async () => { if (!armed) { setArmed(true); return; } await resetProgress(); setP(await loadProgress()); setArmed(false); }} />
          </View>
          <Text style={[s.small, { marginTop: 6 }]}>{t({ uk: 'Прогрес зберігається на цьому пристрої.', en: 'Progress is stored on this device.' })}</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  big: { fontSize: 56, fontWeight: '800', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  bar: { flex: 1, height: 8, backgroundColor: C.line, borderRadius: 9, overflow: 'hidden' },
  barI: { height: 8 },
});
