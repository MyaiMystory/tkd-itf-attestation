import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BODY_ZONES, BodyArt, StanceArt, StanceFigure, ToolArt, TOOL_KIND, hasStanceImage, toolView } from '../../components/art';
import { Card, FadeIn, Icon, P, Press, Screen, Segmented } from '../../components/ui';
import { EXTRA_TERMS, HANGUL, STANCES } from '../../content/extra';
import { TERMS } from '../../content/reference';
import type { L10n } from '../../content/types';
import { speakKorean } from '../../lib/advisor';
import { useSettings } from '../../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

type Tab = 'body' | 'tools' | 'stances';
interface Entry { korean: string; uk: string; meaning: L10n; verify?: boolean }

export default function Atlas() {
  const { t, lang } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [tab, setTab] = useState<Tab>('body');
  const [zone, setZone] = useState<string>('Mori');
  const dict = useMemo(() => {
    const m: Record<string, Entry> = {};
    TERMS.forEach((x) => { m[x.korean] = { korean: x.korean, uk: x.term.uk, meaning: x.meaning }; });
    EXTRA_TERMS.forEach((x) => { m[x.korean] = { korean: x.korean, uk: x.term.uk, meaning: x.meaning, verify: x.verify }; });
    return m;
  }, []);
  const name = (e: Entry) => (lang === 'uk' ? e.uk : e.korean);
  const say = (k: string) => speakKorean(HANGUL[k] ?? k);
  const Speak = ({ k }: { k: string }) => (
    <Press onPress={() => say(k)} style={st.say} accessibilityLabel={t({ uk: 'Послухати вимову', en: 'Hear the pronunciation' })}>
      <Icon name="volume-high" size={18} color={c.blue} />
    </Press>
  );

  let body;
  if (tab === 'body') {
    const cur = dict[zone];
    body = (
      <>
        <Card style={st.bodyCard}>
          <BodyArt zone={zone} size={400} />
          <View style={st.zoneList}>
            {BODY_ZONES.map((z) => dict[z] ? (
              <Press key={z} onPress={() => { setZone(z); say(z); }} accessibilityState={{ selected: zone === z }} style={[st.zone, zone === z && st.zoneOn]}>
                <Text style={[st.zoneT, zone === z && { color: '#fff' }]} numberOfLines={1}>{name(dict[z])}</Text>
              </Press>
            ) : null)}
          </View>
        </Card>
        {cur ? (
          <Card style={st.detail}>
            <View style={{ flex: 1 }}>
              <Text style={st.detailK}>{name(cur)}</Text>
              <Text style={st.detailH}>{HANGUL[zone] ? `${HANGUL[zone]} · ` : ''}{lang === 'uk' ? cur.korean : cur.uk}</Text>
              <Text style={st.detailM}>{t(cur.meaning)}</Text>
            </View>
            <Speak k={zone} />
          </Card>
        ) : null}
        <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Торкніться назви, щоб побачити частину тіла й почути вимову.', en: 'Tap a name to see the body part and hear it.' })}</P>
      </>
    );
  } else if (tab === 'tools') {
    const groups: [L10n, string[]][] = [
      [{ uk: 'Кулак', en: 'Fist' }, ['Ap joomuk', 'Dung joomuk', 'Yop joomuk']],
      [{ uk: 'Долоня і пальці', en: 'Open hand' }, ['Sonkal', 'Sonkal dung', 'Sun sonkut', 'Songarak badak', 'Jiap', 'Umji batang']],
      [{ uk: 'Передпліччя і лікоть', en: 'Forearm and elbow' }, ['Palmok', 'An palmok', 'Bakat palmok', 'Palkup']],
      [{ uk: 'Стопа', en: 'Foot' }, ['Ap kumchi', 'Dwit kumchi', 'Dwitchook', 'Balkal', 'Balkal dung', 'Balkut', 'Bal dung', 'Yop bal dung']],
      [{ uk: 'Коліно', en: 'Knee' }, ['Murup']],
    ];
    body = groups.map(([title, keys]) => (
      <View key={title.en} style={{ gap: 12 }}>
        <Text style={st.group}>{t(title)}</Text>
        <View style={st.grid}>
          {keys.filter((k) => dict[k] && TOOL_KIND[k]).map((k) => (
            <Press key={k} onPress={() => say(k)} style={st.tool} accessibilityLabel={`${name(dict[k])}: ${t(dict[k].meaning)}`}>
              <View style={st.toolArt}><ToolArt zone={k} size={TOOL_KIND[k] === 'body' ? 120 : 104} /></View>
              <Text style={st.toolK} numberOfLines={1}>{name(dict[k])}</Text>
              <Text style={st.toolM} numberOfLines={2}>{t(dict[k].meaning)}</Text>
              <View style={st.toolFoot}>
                <Text style={st.toolV} numberOfLines={1}>{HANGUL[k] ?? t(toolView(k))}</Text>
                <Icon name="volume-high" size={16} color={c.blue} />
              </View>
            </Press>
          ))}
        </View>
      </View>
    ));
  } else {
    body = (
      <>
        <P small mute>{t({ uk: 'Спортсмен у стійці, поруч відбитки стоп (спортсмен дивиться вгору). Відсотки показують розподіл ваги; бліда стопа з червоною плямою означає, що на підлозі лише подушечка або стопа піднята.', en: 'The athlete in the stance, next to footprints (the athlete faces up). Percentages show the weight split; a faded foot with a red spot rests only on the ball or is raised.' })}</P>
        {STANCES.map((s) => {
          const e = dict[s.korean];
          if (!e) return null;
          return (
            <Card key={s.korean} style={st.stance}>
              <View style={st.stanceArts}>
                {hasStanceImage(s.korean) ? <StanceFigure korean={s.korean} height={230} /> : null}
                <View style={st.stanceArt}><StanceArt spec={s} size={132} /></View>
              </View>
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={[st.toolK, { flex: 1, fontSize: 19 }]}>{name(e)}</Text>
                  <Speak k={s.korean} />
                </View>
                <Text style={st.detailH}>{HANGUL[s.korean] ? `${HANGUL[s.korean]} · ` : ''}{lang === 'uk' ? e.korean : e.uk}</Text>
                <Text style={[st.detailM, { fontSize: 15 }]}>{t(e.meaning)}</Text>
                <P small mute>{t(s.note)}</P>
              </View>
            </Card>
          );
        })}
      </>
    );
  }

  const deck = tab === 'stances' ? 'stances' : 'body';
  return (
    <Screen title={t({ uk: 'Атлас', en: 'Atlas' })} subtitle={t({ uk: 'Частини тіла і стійки корейською', en: 'Body parts and stances in Korean' })} trigger={tab}>
      <Segmented<Tab> value={tab} onChange={setTab} options={[['body', t({ uk: 'Тіло', en: 'Body' })], ['tools', t({ uk: 'Рука і стопа', en: 'Hand & foot' })], ['stances', t({ uk: 'Стійки', en: 'Stances' })]]} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Press onPress={() => router.push({ pathname: '/cards', params: { deck } })} style={[st.act, { backgroundColor: c.blue }]}>
          <Icon name="albums" size={18} color="#fff" /><Text style={st.actT}>{t({ uk: 'Вчити картки', en: 'Flashcards' })}</Text>
        </Press>
        <Press onPress={() => router.push({ pathname: '/quiz', params: { start: 'cat', cat: deck === 'stances' ? 'stances' : 'body', n: String(Date.now()), from: 'atlas' } })} style={[st.act, { backgroundColor: c.red }]}>
          <Icon name="school" size={18} color="#fff" /><Text style={st.actT}>{t({ uk: 'Пройти тест', en: 'Take a quiz' })}</Text>
        </Press>
      </View>
      <FadeIn trigger={tab} style={{ gap: 14 }}>{body}</FadeIn>
      <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Схеми умовні. Назви й розміри стійок звірено з Енциклопедією таеквон-до; уточнюйте деталі у тренера.', en: 'Diagrams are schematic. Names and stance dimensions follow the Encyclopedia of Taekwon-Do; confirm details with your instructor.' })}</P>
    </Screen>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  bodyCard: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 14 },
  zoneList: { flex: 1, gap: 6 },
  zone: { minHeight: 34, borderRadius: R.pill, backgroundColor: c.cardAlt, justifyContent: 'center', paddingHorizontal: 14 },
  zoneOn: { backgroundColor: c.red },
  zoneT: { fontFamily: F.semi, fontSize: 14, color: c.ink },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailK: { fontFamily: F.display, fontSize: 30, lineHeight: 36, color: c.ink, letterSpacing: -1 },
  detailH: { fontFamily: F.medium, fontSize: 14, color: c.mute },
  detailM: { fontFamily: F.semi, fontSize: 17, color: c.ink, marginTop: 4 },
  say: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  group: { fontFamily: F.display, fontSize: 22, color: c.ink, letterSpacing: -0.4, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tool: { width: '47%', flexGrow: 1, backgroundColor: c.card, borderRadius: R.lg, padding: 14, gap: 2, ...shadow(c, dark, 0.6) },
  toolArt: { height: 124, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  toolK: { fontFamily: F.display, fontSize: 17, color: c.ink, letterSpacing: -0.4 },
  toolM: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: c.mute, minHeight: 34 },
  toolFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  toolV: { flex: 1, fontFamily: F.medium, fontSize: 12, color: c.mute },
  stance: { gap: 12, padding: 14 },
  stanceArts: { flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  stanceArt: { backgroundColor: c.cardAlt, borderRadius: R.md },
  act: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: R.pill },
  actT: { fontFamily: F.bold, fontSize: 15, color: '#fff', letterSpacing: -0.2 },
});
