import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Belt, Card, Chip, FadeIn, Icon, P, Screen, gupLabel, type IconName } from '../../components/ui';
import { COUNTING, GUPS, TENETS, TERMS, TULS } from '../../content/reference';
import { useSettings } from '../../lib/settings';
import { F, R, useStyles, useTheme, type Palette } from '../../lib/theme';

type Tab = 'tuls' | 'terms' | 'tenets' | 'count' | 'belts' | 'notes';
const TABS: [Tab, IconName, string, string][] = [
  ['tuls', 'walk', 'Тулі', 'Patterns'], ['terms', 'chatbubbles', 'Терміни', 'Terms'], ['tenets', 'shield-checkmark', 'Принципи', 'Tenets'],
  ['count', 'keypad', 'Рахунок', 'Counting'], ['belts', 'ribbon', 'Пояси', 'Belts'], ['notes', 'information-circle', 'Примітки', 'Notes'],
];

export default function Reference() {
  const { t, lang } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [tab, setTab] = useState<Tab>('tuls');
  const [q, setQ] = useState('');

  let body;
  if (tab === 'tuls') {
    body = TULS.map((x) => {
      const g = x.level > 0 ? Math.max(0, x.level - 1) : 0;
      return (
        <Card key={x.name} style={st.tul}>
          <View style={{ alignItems: 'center', gap: 6, width: 64 }}>
            <Belt gup={g} w={52} h={14} />
            <Text style={st.lvl}>{x.level > 0 ? `${x.level} ${t({ uk: 'гуп', en: 'gup' })}` : `${-x.level} ${t({ uk: 'дан', en: 'dan' })}`}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={st.tulN}>{x.name}</Text>
              {x.moves ? <View style={st.moves}><Text style={st.movesT}>{x.moves} {t({ uk: 'рух.', en: 'moves' })}</Text></View> : null}
            </View>
            {x.meaning ? <P small mute>{t(x.meaning)}</P> : null}
          </View>
        </Card>
      );
    });
  } else if (tab === 'terms') {
    const f = TERMS.filter((x) => !q || `${x.term.uk} ${x.term.en} ${x.korean} ${x.meaning.uk} ${x.meaning.en}`.toLowerCase().includes(q.toLowerCase()));
    body = (
      <>
        <View style={st.search}>
          <Icon name="search" size={18} color={c.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder={t({ uk: 'Пошук терміну', en: 'Search a term' })} placeholderTextColor={c.mute} style={st.input} />
          {q ? <Icon name="close-circle" size={18} color={c.mute} onPress={() => setQ('')} /> : null}
        </View>
        <Card style={{ paddingVertical: 4 }}>
          {f.length ? f.map((x, i) => (
            <View key={x.korean} style={[st.term, i > 0 && st.line]}>
              <Text style={st.termK}>{lang === 'uk' ? x.term.uk : x.korean}</Text>
              <P style={{ flex: 1 }}>{t(x.meaning)}</P>
            </View>
          )) : <P mute style={{ padding: 12 }}>{t({ uk: 'Нічого не знайдено', en: 'Nothing found' })}</P>}
        </Card>
      </>
    );
  } else if (tab === 'tenets') {
    body = TENETS.map((x, i) => (
      <Card key={x.korean.en} style={st.tenet}>
        <View style={st.tenetN}><Text style={st.tenetNT}>{i + 1}</Text></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.tenetH}>{t(x.korean)}</Text>
          <P mute>{t(x.meaning)}</P>
        </View>
      </Card>
    ));
  } else if (tab === 'count') {
    body = (
      <View style={st.grid}>
        {COUNTING.map((x, i) => {
          const [ko, lat] = x.split(' · ');
          return (
            <Card key={x} style={st.cnt}>
              <Text style={st.cntN}>{i + 1}</Text>
              <Text style={st.cntW}>{lang === 'uk' ? ko : lat ?? ko}</Text>
              {lat ? <P small mute>{lang === 'uk' ? lat : ko}</P> : null}
            </Card>
          );
        })}
      </View>
    );
  } else if (tab === 'belts') {
    body = (
      <Card style={{ paddingVertical: 4 }}>
        {GUPS.map((g, i) => (
          <View key={g.gup} style={[st.beltRow, i > 0 && st.line]}>
            <Belt gup={g.gup} w={64} h={16} />
            <Text style={st.beltG}>{gupLabel(g.gup, t)}</Text>
            <P style={{ flex: 1 }}>{t(g.name)}</P>
          </View>
        ))}
      </Card>
    );
  } else {
    body = (lang === 'uk'
      ? ['У файлі теорії рахунок «2 — туль»; правильно «дуль» (둘). «Туль» означає комплекс вправ.', 'Значення Тої-Ге та Чунг-Му доповнено за Енциклопедією ITF.', 'Транслітерація корейських термінів у різних школах відрізняється.', 'Усі питання й пози мають бути перевірені сертифікованим інструктором перед публікацією.']
      : ['The theory file lists "2 — tul"; the correct word is "dul" (둘). "Tul" means pattern.', 'Meanings of Toi-Gye and Choong-Moo were completed from the ITF Encyclopedia.', 'Romanisation of Korean terms differs between schools.', 'All questions and poses must be checked by a certified instructor before release.']
    ).map((n) => (
      <Card key={n} style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name="information-circle" size={22} color={c.blue} />
        <P style={{ flex: 1 }}>{n}</P>
      </Card>
    ));
  }

  return (
    <Screen
      title={t({ uk: 'Довідник', en: 'Reference' })}
      subtitle={t({ uk: 'Тулі, терміни, принципи й пояси', en: 'Patterns, terms, tenets and belts' })}
      trigger={tab}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -16 }}>
        <View style={{ width: 8 }} />
        {TABS.map(([k, ic, uk, en]) => <Chip key={k} icon={ic} active={tab === k} label={lang === 'uk' ? uk : en} onPress={() => { setTab(k); setQ(''); }} />)}
        <View style={{ width: 8 }} />
      </ScrollView>
      <FadeIn trigger={tab} style={{ gap: 10 }}>{body}</FadeIn>
    </Screen>
  );
}

const mk = (c: Palette) => StyleSheet.create({
  tul: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  lvl: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  tulN: { fontFamily: F.display, fontSize: 21, color: c.ink, letterSpacing: 0.3 },
  moves: { backgroundColor: c.redSoft, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 2 },
  movesT: { fontFamily: F.semi, fontSize: 12, color: c.red },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: R.md, paddingHorizontal: 14, minHeight: 50, borderWidth: 1, borderColor: c.line },
  input: { flex: 1, fontFamily: F.body, fontSize: 16, color: c.ink, minHeight: 48 },
  term: { flexDirection: 'row', gap: 12, paddingVertical: 12, paddingHorizontal: 4 },
  termK: { width: 130, fontFamily: F.semi, fontSize: 15, color: c.ink },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
  tenet: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  tenetN: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  tenetNT: { fontFamily: F.display, fontSize: 20, color: c.blue },
  tenetH: { fontFamily: F.display, fontSize: 20, color: c.ink, letterSpacing: 0.3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cnt: { width: '30%', flexGrow: 1, alignItems: 'center', gap: 2, paddingVertical: 14 },
  cntN: { fontFamily: F.display, fontSize: 30, color: c.red },
  cntW: { fontFamily: F.semi, fontSize: 15, color: c.ink },
  beltRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  beltG: { width: 56, fontFamily: F.semi, fontSize: 14, color: c.ink },
});
