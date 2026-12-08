import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Belt, Card, Chip, TopBar, s } from '../../components/ui';
import { COUNTING, GUPS, TENETS, TERMS, TULS } from '../../content/reference';
import { useSettings } from '../../lib/settings';
import { C } from '../../lib/theme';

type Tab = 'tuls' | 'terms' | 'tenets' | 'count' | 'belts' | 'notes';

export default function Reference() {
  const { t, lang } = useSettings();
  const [tab, setTab] = useState<Tab>('tuls');
  const [q, setQ] = useState('');
  const tabs: [Tab, string, string][] = [['tuls', 'Тулі', 'Patterns'], ['terms', 'Терміни', 'Terms'], ['tenets', 'Принципи', 'Tenets'], ['count', 'Рахунок', 'Counting'], ['belts', 'Пояси', 'Belts'], ['notes', 'Примітки', 'Notes']];
  let body;
  if (tab === 'tuls') {
    body = TULS.map((x) => (
      <View key={x.name} style={st.row}>
        <View style={{ width: 92, gap: 4 }}>
          {x.level > 0 ? <Belt gup={Math.max(0, x.level - 1)} /> : <Belt gup={0} />}
          <Text style={s.small}>{x.level > 0 ? `${x.level} ${t({ uk: 'гуп', en: 'gup' })}` : `${-x.level} ${t({ uk: 'дан', en: 'dan' })}`}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.body, { fontWeight: '700' }]}>{x.name}{x.moves ? ` · ${x.moves}` : ''}</Text>
          {x.meaning ? <Text style={s.small}>{t(x.meaning)}</Text> : null}
        </View>
      </View>
    ));
  } else if (tab === 'terms') {
    const f = TERMS.filter((x) => !q || `${x.term.uk} ${x.korean} ${x.meaning.uk} ${x.meaning.en}`.toLowerCase().includes(q.toLowerCase()));
    body = (
      <>
        <TextInput value={q} onChangeText={setQ} placeholder={t({ uk: 'Пошук терміну', en: 'Search a term' })} placeholderTextColor={C.mute} style={st.input} />
        {f.length ? f.map((x) => (
          <View key={x.korean} style={st.row}>
            <Text style={[s.body, { fontWeight: '700', width: 150 }]}>{lang === 'uk' ? x.term.uk : x.korean}</Text>
            <Text style={[s.body, { flex: 1 }]}>{t(x.meaning)}</Text>
          </View>
        )) : <Text style={s.small}>{t({ uk: 'Нічого не знайдено', en: 'Nothing found' })}</Text>}
      </>
    );
  } else if (tab === 'tenets') {
    body = TENETS.map((x) => (
      <View key={x.korean.en} style={st.row}>
        <Text style={[s.body, { fontWeight: '700', width: 150 }]}>{t(x.korean)}</Text>
        <Text style={[s.body, { flex: 1 }]}>{t(x.meaning)}</Text>
      </View>
    ));
  } else if (tab === 'count') {
    body = <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{COUNTING.map((c, i) => (
      <View key={c} style={st.cnt}><Text style={{ fontSize: 22, fontWeight: '800', color: C.red }}>{i + 1}</Text><Text style={s.body}>{c}</Text></View>
    ))}</View>;
  } else if (tab === 'belts') {
    body = GUPS.map((g) => (
      <View key={g.gup} style={[st.row, { alignItems: 'center' }]}>
        <Belt gup={g.gup} w={40} />
        <Text style={[s.body, { width: 70 }]}>{g.gup ? `${g.gup} ${t({ uk: 'гуп', en: 'gup' })}` : ''}</Text>
        <Text style={[s.body, { flex: 1 }]}>{t(g.name)}</Text>
      </View>
    ));
  } else {
    body = (lang === 'uk'
      ? ['У файлі теорії рахунок «2 — туль»; правильно «дуль» (둘). «Туль» означає комплекс вправ.', 'Значення Тої-Ге та Чунг-Му доповнено за Енциклопедією ITF.', 'Транслітерація корейських термінів у різних школах відрізняється.', 'Усі питання й пози мають бути перевірені сертифікованим інструктором перед публікацією.']
      : ['The theory file lists "2 — tul"; the correct word is "dul" (둘). "Tul" means pattern.', 'Meanings of Toi-Gye and Choong-Moo were completed from the ITF Encyclopedia.', 'Romanisation of Korean terms differs between schools.', 'All questions and poses must be checked by a certified instructor before release.']
    ).map((n) => <Text key={n} style={[s.body, { marginBottom: 8 }]}>• {n}</Text>);
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Text style={s.h2}>{t({ uk: 'Довідник', en: 'Reference' })}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {tabs.map(([k, uk, en]) => <Chip key={k} active={tab === k} label={lang === 'uk' ? uk : en} onPress={() => setTab(k)} />)}
        </ScrollView>
        <Card>{body}</Card>
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  input: { minHeight: 46, borderColor: C.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16, color: C.ink, backgroundColor: C.bg, marginBottom: 6 },
  cnt: { backgroundColor: C.bg, borderRadius: 12, padding: 10, minWidth: 130, flexDirection: 'row', gap: 8, alignItems: 'center' },
});
