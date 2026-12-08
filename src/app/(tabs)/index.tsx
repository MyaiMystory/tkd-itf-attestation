import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Icon, P, Press, ProgressBar, Ring, Screen, Sheet, gupLabel, type IconName } from '../../components/ui';
import { CATEGORIES, TENETS } from '../../content/reference';
import { loadCards, stats as cardStats } from '../../lib/cards';
import { DAILY_GOAL, loadProgress, week, type Progress } from '../../lib/progress';
import { CAT_ICON, poolFor, readiness } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysTo = (s: string) => Math.ceil((new Date(s + 'T00:00:00').getTime() - new Date(iso(new Date()) + 'T00:00:00').getTime()) / 86400000);
const go = (start: string, cat?: string) => router.push({ pathname: '/quiz', params: { start, ...(cat ? { cat } : {}), n: String(Date.now()) } });

export default function Today() {
  const { t, gup, lang, examDate, setExamDate } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [p, setP] = useState<Progress | null>(null);
  const [cards, setCards] = useState({ due: 0, fresh: 0, learned: 0, total: 0 });
  const [pick, setPick] = useState(false);
  useFocusEffect(useCallback(() => {
    loadProgress().then(setP);
    loadCards().then((s) => setCards(cardStats(s, 'all', gup)));
  }, [gup]));

  const pool = poolFor(gup);
  const ready = p ? readiness(gup, p.seen) : 0;
  const mastered = Math.round(ready * pool.length);
  const left = examDate ? daysTo(examDate) : null;
  const perDay = left && left > 0 ? Math.max(5, Math.ceil((pool.length - mastered) / left)) : null;
  const today = p ? week(p)[6].xp : 0;
  const weak = p ? Object.keys(p.cat).filter((k) => p.cat[k][1] >= 3 && CATEGORIES[k]).sort((a, b) => p.cat[a][0] / p.cat[a][1] - p.cat[b][0] / p.cat[b][1])[0] : undefined;
  const weakPct = weak && p ? Math.round((p.cat[weak][0] / p.cat[weak][1]) * 100) : 0;
  const todayCards = cards.due + Math.min(cards.fresh, 12);
  const tenet = TENETS[new Date().getDate() % TENETS.length];
  const fmt = (s: string) => new Date(s + 'T00:00:00').toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'long' });
  const shift = (n: number) => { const d = new Date((examDate ?? iso(new Date())) + 'T00:00:00'); d.setDate(d.getDate() + n); if (daysTo(iso(d)) >= 0) setExamDate(iso(d)); };
  const inWeeks = (w: number) => { const d = new Date(); d.setDate(d.getDate() + w * 7); setExamDate(iso(d)); };

  return (
    <Screen title={t({ uk: 'Сьогодні', en: 'Today' })} subtitle={`${t({ uk: 'Готуємось до атестації на', en: 'Preparing for grading to' })} ${gupLabel(gup, t)}`}>
      <View style={st.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Ring value={ready} size={112} stroke={12} color={ready >= 0.7 ? c.ok : c.gold} track="#ffffff24">
            <Text style={st.heroN}>{Math.round(ready * 100)}<Text style={st.heroPct}>%</Text></Text>
          </Ring>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={st.heroE}>{t({ uk: 'Готовність', en: 'Readiness' })}</Text>
            <Text style={st.heroT}>{left === null ? t({ uk: 'Коли атестація?', en: 'When is the grading?' }) : left > 0 ? t({ uk: `Ще ${left} дн.`, en: `${left} days left` }) : left === 0 ? t({ uk: 'Атестація сьогодні!', en: 'Grading is today!' }) : t({ uk: 'Дата минула', en: 'Date has passed' })}</Text>
            <Text style={st.heroS}>{mastered} / {pool.length} {t({ uk: 'питань засвоєно', en: 'questions mastered' })}</Text>
          </View>
        </View>
        {perDay ? (
          <View style={st.plan}>
            <Icon name="calendar" size={16} color="#fff" />
            <Text style={st.planT}>{t({ uk: `План: ${perDay} нових питань на день до ${fmt(examDate!)}`, en: `Plan: ${perDay} new questions a day until ${fmt(examDate!)}` })}</Text>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Press onPress={() => go('smart')} style={st.cta}>
            <Icon name="play" size={18} color="#111116" />
            <Text style={st.ctaT}>{t({ uk: 'Тренуватись', en: 'Practise now' })}</Text>
          </Press>
          <Press onPress={() => setPick(true)} style={st.date} accessibilityLabel={t({ uk: 'Дата атестації', en: 'Grading date' })}>
            <Icon name="calendar-outline" size={20} color="#fff" />
          </Press>
        </View>
      </View>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={st.h}>{t({ uk: 'Ціль дня', en: 'Daily goal' })}</Text>
          <Text style={st.goalV}>{today} / {DAILY_GOAL} XP</Text>
        </View>
        <ProgressBar value={Math.min(1, today / DAILY_GOAL)} color={c.gold} height={12} track={c.bg2} />
        <P small mute>{today >= DAILY_GOAL ? t({ uk: 'Ціль виконано. Чудова робота!', en: 'Goal reached. Great work!' }) : t({ uk: `Ще ${DAILY_GOAL - today} XP: це приблизно ${Math.ceil((DAILY_GOAL - today) / 12)} правильних відповідей.`, en: `${DAILY_GOAL - today} XP to go: about ${Math.ceil((DAILY_GOAL - today) / 12)} correct answers.` })}</P>
      </Card>

      <Text style={st.sec}>{t({ uk: 'На сьогодні', en: 'For today' })}</Text>
      <Row icon="albums" tint={c.blue} soft={c.blueSoft} title={t({ uk: 'Картки', en: 'Flashcards' })}
        sub={todayCards ? t({ uk: `${todayCards} карток до повторення`, en: `${todayCards} cards to review` }) : t({ uk: 'Усе повторено', en: 'All caught up' })}
        onPress={() => router.push({ pathname: '/cards', params: { deck: 'all' } })} />
      {p && p.wrong.length > 0 ? (
        <Row icon="refresh" tint={c.red} soft={c.redSoft} title={t({ uk: 'Робота над помилками', en: 'Review mistakes' })} sub={t({ uk: `${p.wrong.length} питань з помилками`, en: `${p.wrong.length} questions you missed` })} onPress={() => go('wrong')} />
      ) : null}
      {weak ? (
        <Row icon={(CAT_ICON[weak] ?? 'help') as IconName} tint={c.gold} soft={c.goldSoft} title={`${t({ uk: 'Слабка тема', en: 'Weak topic' })}: ${t(CATEGORIES[weak])}`} sub={t({ uk: `Точність ${weakPct}%. Підтягнемо?`, en: `Accuracy ${weakPct}%. Let’s fix it.` })} onPress={() => go('cat', weak)} />
      ) : null}
      <Row icon="body" tint={c.ok} soft={c.okSoft} title={t({ uk: 'Атлас тіла і стійок', en: 'Body and stance atlas' })} sub={t({ uk: 'Схеми з корейськими назвами і вимовою', en: 'Diagrams with Korean names and audio' })} onPress={() => router.push('/atlas')} />
      <Row icon="ribbon" tint={c.ink} soft={c.bg2} title={t({ uk: 'Екзамен на пояс', en: 'Belt exam' })} sub={t({ uk: '20 питань, 10 хвилин, без підказок', en: '20 questions, 10 minutes, no hints' })} onPress={() => go('exam')} />

      <Card style={{ gap: 6, backgroundColor: c.blueSoft }}>
        <Text style={st.tenetE}>{t({ uk: 'Принцип дня', en: 'Tenet of the day' })}</Text>
        <Text style={st.tenetK}>{t(tenet.korean)}</Text>
        <Text style={st.tenetM}>{t(tenet.meaning)}</Text>
      </Card>

      <Sheet open={pick} onClose={() => setPick(false)} title={t({ uk: 'Дата атестації', en: 'Grading date' })}>
        <P mute>{t({ uk: 'Вкажіть дату, і застосунок порахує, скільки питань проходити щодня.', en: 'Set the date and the app works out how many questions to do each day.' })}</P>
        <View style={st.stepper}>
          <Press onPress={() => shift(-1)} style={st.stepB} accessibilityLabel={t({ uk: 'На день раніше', en: 'One day earlier' })}><Icon name="remove" size={22} color={c.ink} /></Press>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={st.stepD}>{examDate ? fmt(examDate) : t({ uk: 'Не вказано', en: 'Not set' })}</Text>
            {examDate ? <P small mute>{t({ uk: `через ${Math.max(0, daysTo(examDate))} дн.`, en: `in ${Math.max(0, daysTo(examDate))} days` })}</P> : null}
          </View>
          <Press onPress={() => shift(1)} style={st.stepB} accessibilityLabel={t({ uk: 'На день пізніше', en: 'One day later' })}><Icon name="add" size={22} color={c.ink} /></Press>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          {[1, 2, 4, 8].map((w) => (
            <Press key={w} onPress={() => inWeeks(w)} style={st.wk}><Text style={st.wkT}>{t({ uk: `${w} тиж.`, en: `${w} wk` })}</Text></Press>
          ))}
        </View>
        <Button label={t({ uk: 'Готово', en: 'Done' })} onPress={() => setPick(false)} />
        {examDate ? <Button kind="ghost" label={t({ uk: 'Прибрати дату', en: 'Clear date' })} onPress={() => { setExamDate(null); setPick(false); }} /> : null}
      </Sheet>
    </Screen>
  );
}

function Row({ icon, tint, soft, title, sub, onPress }: { icon: IconName; tint: string; soft: string; title: string; sub: string; onPress: () => void }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  return (
    <Press onPress={onPress} style={st.row}>
      <View style={[st.rowIc, { backgroundColor: soft }]}><Icon name={icon} size={24} color={tint} /></View>
      <View style={{ flex: 1 }}>
        <Text style={st.rowT} numberOfLines={1}>{title}</Text>
        <Text style={st.rowS} numberOfLines={1}>{sub}</Text>
      </View>
      <Icon name="chevron-forward" size={20} color={c.mute} />
    </Press>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  hero: { backgroundColor: dark ? c.card : '#111116', borderRadius: R.xl, padding: 22, gap: 16 },
  heroN: { fontFamily: F.display, fontSize: 34, color: '#fff', letterSpacing: -1.5 },
  heroPct: { fontSize: 18, letterSpacing: 0 },
  heroE: { fontFamily: F.semi, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: '#ffffff99' },
  heroT: { fontFamily: F.display, fontSize: 26, lineHeight: 31, color: '#fff', letterSpacing: -0.8 },
  heroS: { fontFamily: F.medium, fontSize: 14, color: '#ffffff99' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff1a', borderRadius: R.md, padding: 12 },
  planT: { flex: 1, fontFamily: F.medium, fontSize: 14, color: '#fff' },
  cta: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 56, borderRadius: R.pill, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ctaT: { fontFamily: F.bold, fontSize: 17, color: '#111116', letterSpacing: -0.2 },
  date: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff24', alignItems: 'center', justifyContent: 'center' },
  h: { fontFamily: F.display, fontSize: 20, color: c.ink, letterSpacing: -0.5 },
  goalV: { fontFamily: F.bold, fontSize: 15, color: c.mute },
  sec: { fontFamily: F.display, fontSize: 22, color: c.ink, letterSpacing: -0.4, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderRadius: R.lg, padding: 14, marginTop: -4, ...shadow(c, dark, 0.6) },
  rowIc: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowT: { fontFamily: F.semi, fontSize: 16, color: c.ink, letterSpacing: -0.2 },
  rowS: { fontFamily: F.medium, fontSize: 13, color: c.mute, marginTop: 2 },
  tenetE: { fontFamily: F.semi, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: c.blue },
  tenetK: { fontFamily: F.display, fontSize: 26, color: c.ink, letterSpacing: -0.8 },
  tenetM: { fontFamily: F.medium, fontSize: 16, color: c.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  stepB: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
  stepD: { fontFamily: F.display, fontSize: 24, color: c.ink, letterSpacing: -0.6 },
  wk: { flex: 1, minHeight: 44, borderRadius: R.pill, backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
  wkT: { fontFamily: F.semi, fontSize: 14, color: c.ink },
});
