import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Belt, Card, Chip, FadeIn, Icon, P, Press, Screen, gupLabel, type IconName } from '../../components/ui';
import { UK_TUL } from '../../content/bank';
import { DAN_TUL_MEANING, EXTRA_TERMS, HANGUL } from '../../content/extra';
import { speakKorean } from '../../lib/advisor';
import { COUNTING, GUPS, TENETS, TERMS, TULS } from '../../content/reference';

// Base glossary plus the extended terms; duplicates by Korean name are dropped.
const ALL_TERMS = [...TERMS, ...EXTRA_TERMS.filter((e) => !TERMS.some((b) => b.korean.toLowerCase() === e.korean.toLowerCase()))];
import { useSettings } from '../../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

// Black-belt degrees. ITF titles: 1–3 Boosabum (assistant instructor), 4–6 Sabum (instructor), 7–8 Sahyun (master), 9 Saseong (grandmaster).
const DAN_TITLE = [
  { uk: 'Чорний пояс · Бусабум (помічник інструктора)', en: 'Black belt · Boosabum (assistant instructor)' },
  { uk: 'Чорний пояс · Сабум (інструктор)', en: 'Black belt · Sabum (instructor)' },
  { uk: 'Чорний пояс · Сахьон (майстер)', en: 'Black belt · Sahyun (master)' },
  { uk: 'Чорний пояс · Сасонг (гросмайстер)', en: 'Black belt · Saseong (grandmaster)' },
];
const DANS = Array.from({ length: 9 }, (_, i) => ({ dan: i + 1, title: DAN_TITLE[i < 3 ? 0 : i < 6 ? 1 : i < 8 ? 2 : 3] }));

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
            <Text style={st.lvl}>{x.level > 0 ? `${x.level} ${t({ uk: 'куп', en: 'gup' })}` : `${-x.level} ${t({ uk: 'дан', en: 'dan' })}`}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={st.tulN}>{x.name}{UK_TUL[x.name] ? <Text style={st.tulUk}>{` (${UK_TUL[x.name]})`}</Text> : null}</Text>
              {x.moves ? <View style={st.moves}><Text style={st.movesT}>{x.moves} {t({ uk: 'рух.', en: 'moves' })}</Text></View> : null}
            </View>
            {x.meaning || DAN_TUL_MEANING[x.name] ? <P small mute>{t(x.meaning ?? DAN_TUL_MEANING[x.name])}</P> : null}
          </View>
        </Card>
      );
    });
  } else if (tab === 'terms') {
    const f = ALL_TERMS.filter((x) => !q || `${x.term.uk} ${x.term.en} ${x.korean} ${x.meaning.uk} ${x.meaning.en}`.toLowerCase().includes(q.toLowerCase()));
    body = (
      <>
        <View style={st.search}>
          <Icon name="search" size={18} color={c.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder={t({ uk: 'Пошук терміну', en: 'Search a term' })} placeholderTextColor={c.mute} style={st.input} />
          {q ? <Icon name="close-circle" size={18} color={c.mute} onPress={() => setQ('')} /> : null}
        </View>
        <Card style={{ paddingVertical: 6 }}>
          {f.length ? f.map((x, i) => (
            <View key={x.korean} style={[st.term, i > 0 && st.line]}>
              <Text style={st.termK}>{lang === 'uk' ? x.term.uk : x.korean}</Text>
              <P mute>{t(x.meaning)}</P>
            </View>
          )) : <P mute style={{ padding: 12 }}>{t({ uk: 'Нічого не знайдено', en: 'Nothing found' })}</P>}
        </Card>
        <P small mute>{t({ uk: `${ALL_TERMS.length} термінів. Частину взято з Енциклопедії таеквон-до ген. Чой Хон Хі; написання кирилицею у клубах різниться, тож звіряйте з тренером.`, en: `${ALL_TERMS.length} terms. Some come from Gen. Choi Hong Hi’s Encyclopedia of Taekwon-Do; check spellings with your coach.` })}</P>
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
            <Press key={x} onPress={() => speakKorean(HANGUL[lat] ?? lat ?? ko)} style={st.cntP} accessibilityLabel={`${i + 1}: ${ko}. ${t({ uk: 'Послухати вимову', en: 'Hear the pronunciation' })}`}>
              <Card style={st.cnt}>
                <Icon name="volume-medium" size={16} color={c.blue} style={st.cntSay} />
                <Text style={st.cntN}>{i + 1}</Text>
                <Text style={st.cntW}>{lang === 'uk' ? ko : lat ?? ko}</Text>
                {lat ? <P small mute>{lang === 'uk' ? lat : ko}{HANGUL[lat] ? ` · ${HANGUL[lat]}` : ''}</P> : null}
              </Card>
            </Press>
          );
        })}
      </View>
    );
  } else if (tab === 'belts') {
    body = (
      <Card style={{ paddingVertical: 6 }}>
        {GUPS.filter((g) => g.gup > 0).map((g, i) => (
          <View key={g.gup} style={[st.beltRow, i > 0 && st.line]}>
            <Belt gup={g.gup} w={64} h={16} />
            <Text style={st.beltG}>{gupLabel(g.gup, t)}</Text>
            <P style={{ flex: 1 }}>{t(g.name)}</P>
          </View>
        ))}
        {DANS.map((d) => (
          <View key={'d' + d.dan} style={[st.beltRow, st.line]}>
            <Belt gup={0} dan={d.dan} w={64} h={16} />
            <Text style={st.beltG}>{d.dan} {t({ uk: 'дан', en: 'dan' })}</Text>
            <P style={{ flex: 1 }}>{t(d.title)}</P>
          </View>
        ))}
      </Card>
    );
  } else {
    body = (lang === 'uk'
      ? ['У файлі теорії рахунок «2 — туль»; правильно «дуль» (둘). «Туль» означає комплекс вправ.', 'Значення Тої-Ге та Чунг-Му доповнено за Енциклопедією ITF.', 'Транслітерація корейських термінів у різних школах відрізняється.', 'Усі питання й пози мають бути перевірені сертифікованим інструктором перед публікацією.']
      : ['The theory file lists "2 — tul"; the correct word is "dul" (둘). "Tul" means pattern.', 'Meanings of Toi-Gye and Choong-Moo were completed from the ITF Encyclopedia.', 'Romanisation of Korean terms differs between schools.', 'All questions and poses must be checked by a certified instructor before release.']
    ).map((n, i) => (
      <Card key={n} style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name={i === 0 ? 'checkmark-circle' : 'information-circle'} size={22} color={i === 0 ? c.ok : c.blue} />
        <View style={{ flex: 1, gap: 4 }}>
          {i === 0 ? <Text style={[st.okTag, { color: c.ok }]}>{t({ uk: 'Підтверджено', en: 'Confirmed' })}</Text> : null}
          <P>{n}</P>
        </View>
      </Card>
    ));
  }

  return (
    <Screen
      title={t({ uk: 'Довідник', en: 'Reference' })}
      subtitle={t({ uk: 'Тулі, терміни, принципи й пояси', en: 'Patterns, terms, tenets and belts' })}
      trigger={tab}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 6 }} style={{ marginHorizontal: -20, marginVertical: -6 }}>
        <View style={{ width: 12 }} />
        {TABS.map(([k, ic, uk, en]) => <Chip key={k} icon={ic} active={tab === k} label={lang === 'uk' ? uk : en} onPress={() => { setTab(k); setQ(''); }} />)}
        <View style={{ width: 12 }} />
      </ScrollView>
      <FadeIn trigger={tab} style={{ gap: 12 }}>{body}</FadeIn>
    </Screen>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  tul: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18 },
  lvl: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  tulN: { fontFamily: F.display, fontSize: 21, color: c.ink, letterSpacing: -0.6, flexShrink: 1 },
  tulUk: { fontFamily: F.medium, fontSize: 15, color: c.mute, letterSpacing: 0 },
  okTag: { fontFamily: F.semi, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
  cntSay: { position: 'absolute', top: 10, right: 10 },
  moves: { backgroundColor: c.cardAlt, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3 },
  movesT: { fontFamily: F.semi, fontSize: 12, color: c.ink },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 18, minHeight: 54, ...shadow(c, dark, 0.5) },
  input: { flex: 1, fontFamily: F.body, fontSize: 16, color: c.ink, minHeight: 52 },
  term: { gap: 2, paddingVertical: 14 },
  termK: { fontFamily: F.bold, fontSize: 17, color: c.ink, letterSpacing: -0.3 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
  tenet: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  tenetN: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center' },
  tenetNT: { fontFamily: F.display, fontSize: 20, color: '#fff' },
  tenetH: { fontFamily: F.display, fontSize: 21, color: c.ink, letterSpacing: -0.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cntP: { width: '30%', flexGrow: 1 },
  cnt: { alignItems: 'center', gap: 2, paddingVertical: 18, paddingHorizontal: 6 },
  cntN: { fontFamily: F.display, fontSize: 36, lineHeight: 40, color: c.red, letterSpacing: -1.5 },
  cntW: { fontFamily: F.bold, fontSize: 15, color: c.ink },
  beltRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  beltG: { width: 56, fontFamily: F.bold, fontSize: 15, color: c.ink },
});
