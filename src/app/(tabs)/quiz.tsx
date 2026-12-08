import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button, Card, Eyebrow, FadeIn, H, Icon, P, Press, ProgressBar, Ring, Screen, gupLabel, type IconName,
} from '../../components/ui';
import { QUESTIONS } from '../../content/questions';
import { CATEGORIES } from '../../content/reference';
import { error as hapticError, success as hapticOk } from '../../lib/feedback';
import { EXAM_PASS_XP, levelOf, loadProgress, rankOf, recordAnswer, recordExam, xpFor, type Progress } from '../../lib/progress';
import { buildQuiz, CAT_ICON, PASS_PCT, poolFor, starsFor, type QuizItem, type QuizKind } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

interface Run {
  kind: QuizKind; cat?: string; items: QuizItem[]; n: number; answers: (number | null)[];
  combo: number; maxCombo: number; xp: number; xpBefore: number;
}

export default function Quiz() {
  const { gup } = useSettings();
  const [run, setRun] = useState<Run | null>(null);
  const [p, setP] = useState<Progress | null>(null);
  useFocusEffect(useCallback(() => { loadProgress().then(setP); }, [run]));

  const start = (kind: QuizKind, cat?: string) => {
    const items = buildQuiz(kind, gup, { cat, wrong: p?.wrong ?? [] });
    if (items.length) setRun({ kind, cat, items, n: 0, answers: items.map(() => null), combo: 0, maxCombo: 0, xp: 0, xpBefore: p?.xp ?? 0 });
  };

  if (!run) return <Menu p={p} start={start} />;
  if (run.n < run.items.length) return <Play run={run} setRun={setRun} />;
  return <Result run={run} again={() => start(run.kind, run.cat)} exit={() => setRun(null)} />;
}

/* ───────────── menu ───────────── */

function Menu({ p, start }: { p: Progress | null; start: (k: QuizKind, cat?: string) => void }) {
  const { t, gup } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const wrong = p?.wrong.length ?? 0;
  const lv = levelOf(p?.xp ?? 0);
  const best = Math.max(0, ...(p?.exams.filter((e) => e.gup === gup).map((e) => e.pct) ?? []));
  const pool = poolFor(gup).length;
  return (
    <Screen title={t({ uk: 'Тести', en: 'Quizzes' })} subtitle={`${t({ uk: 'Теорія до атестації на', en: 'Theory for grading to' })} ${gupLabel(gup, t)} · ${pool} ${t({ uk: 'питань', en: 'questions' })}`}>
      <View style={st.stats}>
        <Stat icon="flash" color={c.gold} value={`${p?.xp ?? 0}`} label="XP" />
        <Stat icon="flame" color={c.red} value={`${p?.days ?? 0}`} label={t({ uk: 'днів поспіль', en: 'day streak' })} />
        <Stat icon="medal" color={c.blue} value={`${lv.level}`} label={t(rankOf(lv.level))} />
      </View>

      <Press onPress={() => start('exam')} style={st.examWrap}>
        <LinearGradient colors={['#E63946', '#8E1330']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.exam}>
          <View style={{ flex: 1, gap: 6 }}>
            <Eyebrow color="#ffffffcc" style={{ marginBottom: 0 }}>{t({ uk: 'Головний режим', en: 'Main mode' })}</Eyebrow>
            <Text style={st.examT}>{t({ uk: 'Пробна атестація', en: 'Mock grading' })}</Text>
            <Text style={st.examS}>{t({ uk: `20 питань · прохідний бал ${PASS_PCT}%`, en: `20 questions · pass mark ${PASS_PCT}%` })}</Text>
            {best > 0 && <View style={st.bestPill}><Icon name="trophy" size={13} color="#FFC233" /><Text style={st.bestT}>{t({ uk: 'Рекорд', en: 'Best' })} {best}%</Text></View>}
          </View>
          <View style={st.examGo}><Icon name="play" size={26} color="#E63946" /></View>
        </LinearGradient>
      </Press>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tile icon="flash" tint={c.gold} soft={c.goldSoft} title={t({ uk: 'Швидкі 10', en: 'Quick 10' })} sub={t({ uk: 'Розминка на 2 хв', en: '2-min warm-up' })} onPress={() => start('quick')} />
        <Tile icon="refresh" tint={c.blue} soft={c.blueSoft} title={t({ uk: 'Помилки', en: 'Mistakes' })}
          sub={wrong ? `${wrong} ${t({ uk: 'на повтор', en: 'to review' })}` : t({ uk: 'Поки немає', en: 'None yet' })}
          badge={wrong || undefined} disabled={!wrong} onPress={() => start('wrong')} />
      </View>

      <H style={{ marginTop: 6 }}>{t({ uk: 'За темами', en: 'By topic' })}</H>
      <Card style={{ padding: 6 }}>
        {Object.keys(CATEGORIES).map((k, i) => {
          const n = QUESTIONS.filter((q) => q.cat === k).length;
          if (!n) return null;
          const [ok, tot] = p?.cat[k] ?? [0, 0];
          const pct = tot ? ok / tot : 0;
          return (
            <Press key={k} onPress={() => start('cat', k)} style={[st.topic, i > 0 && st.topicLine]}>
              <View style={[st.topicIc, { backgroundColor: c.bg2 }]}><Icon name={(CAT_ICON[k] ?? 'help') as IconName} size={20} color={c.ink} /></View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={st.topicT}>{t(CATEGORIES[k])}</Text>
                  <Text style={st.topicN}>{tot ? `${Math.round(pct * 100)}%` : `${n} ${t({ uk: 'пит.', en: 'q' })}`}</Text>
                </View>
                <ProgressBar value={pct} height={5} color={pct >= PASS_PCT / 100 ? c.ok : c.red} />
              </View>
              <Icon name="chevron-forward" size={18} color={c.mute} />
            </Press>
          );
        })}
      </Card>
    </Screen>
  );
}

function Stat({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  const st = useStyles(mk);
  return (
    <View style={st.stat}>
      <Icon name={icon} size={18} color={color} />
      <Text style={st.statV}>{value}</Text>
      <Text style={st.statL} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function Tile({ icon, tint, soft, title, sub, onPress, disabled, badge }: { icon: IconName; tint: string; soft: string; title: string; sub: string; onPress: () => void; disabled?: boolean; badge?: number }) {
  const st = useStyles(mk);
  return (
    <Press disabled={disabled} onPress={onPress} style={[st.tile, disabled && { opacity: 0.55 }]}>
      <View style={[st.tileIc, { backgroundColor: soft }]}><Icon name={icon} size={22} color={tint} /></View>
      <Text style={st.tileT}>{title}</Text>
      <P small mute>{sub}</P>
      {badge ? <View style={[st.badge, { backgroundColor: tint }]}><Text style={st.badgeT}>{badge}</Text></View> : null}
    </Press>
  );
}

/* ───────────── playing ───────────── */

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function Play({ run, setRun }: { run: Run; setRun: (r: Run | null) => void }) {
  const { t, gup } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const insets = useSafeAreaInsets();
  const it = run.items[run.n], a = run.answers[run.n];
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const [gain, setGain] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [run.n]);

  const choose = (o: number) => {
    if (a !== null) return;
    const ok = o === 0;
    const combo = ok ? run.combo + 1 : 0;
    const g = ok ? xpFor(combo) : 0;
    const answers = run.answers.slice(); answers[run.n] = o;
    setRun({ ...run, answers, combo, maxCombo: Math.max(run.maxCombo, combo), xp: run.xp + g });
    recordAnswer(it.q.id, it.q.cat, ok, g, combo);
    setGain(g);
    if (ok) {
      hapticOk();
      pop.setValue(0);
      Animated.sequence([
        Animated.timing(pop, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
        Animated.delay(700),
        Animated.timing(pop, { toValue: 2, duration: 300, useNativeDriver: true }),
      ]).start();
    } else {
      hapticError();
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }).start();
    }
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250);
  };
  const next = () => {
    const nx = { ...run, n: run.n + 1 };
    if (nx.n >= run.items.length && run.kind === 'exam') {
      const pct = Math.round((run.answers.filter((x) => x === 0).length / run.items.length) * 100);
      const bonus = pct >= PASS_PCT ? EXAM_PASS_XP : 0;
      nx.xp += bonus;
      recordExam(gup, pct, bonus);
    }
    setRun(nx);
  };
  const shakeX = shake.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], outputRange: [0, -10, 10, -8, 8, -4, 0] });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={st.runTop}>
        <Press onPress={() => setRun(null)} style={st.x} accessibilityLabel={t({ uk: 'Вийти з тесту', en: 'Exit quiz' })}>
          <Icon name="close" size={22} color={c.ink} />
        </Press>
        <View style={{ flex: 1 }}><Segments run={run} /></View>
        <View style={st.xpPill}>
          <Icon name="flash" size={14} color={c.gold} />
          <Text style={st.xpT}>{run.xp}</Text>
          <Animated.Text pointerEvents="none" style={[st.gain, {
            opacity: pop.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
            transform: [{ translateY: pop.interpolate({ inputRange: [0, 1, 2], outputRange: [6, -18, -30] }) }],
          }]}>+{gain}</Animated.Text>
        </View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24 }}>
        <FadeIn trigger={run.n} style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={(CAT_ICON[it.q.cat] ?? 'help') as IconName} size={16} color={c.mute} />
            <Eyebrow style={{ marginBottom: 0, flex: 1 }}>{t(CATEGORIES[it.q.cat])} · {run.n + 1} / {run.items.length}</Eyebrow>
            {run.combo >= 2 && (
              <View style={st.combo}><Icon name="flame" size={14} color="#fff" /><Text style={st.comboT}>×{run.combo}</Text></View>
            )}
          </View>
          <Text style={st.q}>{t(it.q.q)}</Text>
          <Animated.View style={{ gap: 10, transform: [{ translateX: shakeX }] }}>
            {it.order.map((o, i) => {
              const state = a === null ? 'idle' : o === 0 ? 'ok' : o === a ? 'bad' : 'dim';
              return (
                <Press key={o} disabled={a !== null} haptic={false} onPress={() => choose(o)}
                  style={[st.opt, state === 'ok' && st.optOk, state === 'bad' && st.optBad, state === 'dim' && { opacity: 0.5 }]}>
                  <View style={[st.letter, state === 'ok' && { backgroundColor: c.ok }, state === 'bad' && { backgroundColor: c.red }]}>
                    {state === 'ok' ? <Icon name="checkmark" size={18} color="#fff" />
                      : state === 'bad' ? <Icon name="close" size={18} color="#fff" />
                        : <Text style={st.letterT}>{LETTERS[i]}</Text>}
                  </View>
                  <Text style={st.optT}>{t(it.q.options[o])}</Text>
                </Press>
              );
            })}
          </Animated.View>
          {a !== null && (
            <FadeIn>
              <View style={[st.explain, { backgroundColor: a === 0 ? c.okSoft : c.redSoft, borderColor: a === 0 ? c.ok : c.red }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name={a === 0 ? 'checkmark-circle' : 'alert-circle'} size={22} color={a === 0 ? c.ok : c.red} />
                  <Text style={[st.explainH, { color: a === 0 ? c.ok : c.red }]}>
                    {a === 0 ? t({ uk: 'Правильно!', en: 'Correct!' }) : t({ uk: 'Не зовсім', en: 'Not quite' })}
                  </Text>
                  {a === 0 && gain > 0 && <Text style={[st.explainXp, { color: c.gold }]}>+{gain} XP</Text>}
                </View>
                {a !== 0 && <P style={{ fontFamily: F.semi }}>{t({ uk: 'Правильна відповідь: ', en: 'Correct answer: ' })}{t(it.q.options[0])}</P>}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Icon name="bulb-outline" size={18} color={c.mute} style={{ marginTop: 2 }} />
                  <P style={{ flex: 1 }}>{t(it.q.explain)}</P>
                </View>
              </View>
            </FadeIn>
          )}
        </FadeIn>
      </ScrollView>

      {a !== null && (
        <View style={[st.bottom, { paddingBottom: 12 }]}>
          <Button icon={run.n + 1 < run.items.length ? 'arrow-forward' : 'podium'} label={run.n + 1 < run.items.length ? t({ uk: 'Далі', en: 'Next' }) : t({ uk: 'Результат', en: 'See result' })} onPress={next} />
        </View>
      )}
    </View>
  );
}

/** One segment per question, coloured by the answer. */
function Segments({ run }: { run: Run }) {
  const { c } = useTheme();
  const many = run.items.length > 24;
  if (many) {
    return <ProgressBar value={(run.n + (run.answers[run.n] !== null ? 1 : 0)) / run.items.length} height={10} />;
  }
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {run.items.map((_, i) => {
        const x = run.answers[i];
        const bg = x === null ? (i === run.n ? c.mute : c.line) : x === 0 ? c.ok : c.red;
        return <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: bg }} />;
      })}
    </View>
  );
}

/* ───────────── result ───────────── */

function Result({ run, again, exit }: { run: Run; again: () => void; exit: () => void }) {
  const { t } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const score = run.answers.filter((x) => x === 0).length;
  const pct = Math.round((score / run.items.length) * 100);
  const pass = pct >= PASS_PCT, stars = starsFor(pct);
  const before = levelOf(run.xpBefore), after = levelOf(run.xpBefore + run.xp);
  const missed = run.items.filter((_, i) => run.answers[i] !== 0);
  const title = run.kind === 'exam'
    ? (pass ? t({ uk: 'Теорію складено!', en: 'Theory passed!' }) : t({ uk: 'Ще трохи підготовки', en: 'A bit more practice' }))
    : stars >= 2 ? t({ uk: 'Чудова робота!', en: 'Great job!' }) : t({ uk: 'Тренування зараховано', en: 'Practice done' });
  return (
    <Screen title={t({ uk: 'Результат', en: 'Result' })} subtitle={run.kind === 'exam' ? t({ uk: 'Пробна атестація', en: 'Mock grading' }) : run.kind === 'quick' ? t({ uk: 'Швидкі 10', en: 'Quick 10' }) : run.kind === 'wrong' ? t({ uk: 'Робота над помилками', en: 'Mistakes review' }) : t(CATEGORIES[run.cat ?? ''] ?? { uk: '', en: '' })}>
      <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <FadeIn key={i} delay={300 + i * 180}><Icon name={i < stars ? 'star' : 'star-outline'} size={34} color={i < stars ? c.gold : c.line} /></FadeIn>
          ))}
        </View>
        <Ring value={pct / 100} size={150} stroke={14} color={pass ? c.ok : c.red}>
          <Text style={[st.ringV, { color: pass ? c.ok : c.red }]}>{pct}%</Text>
          <P small mute>{score} / {run.items.length}</P>
        </Ring>
        <H size="l" style={{ textAlign: 'center' }}>{title}</H>
        <View style={[st.stats, { alignSelf: 'stretch' }]}>
          <View style={st.statFlat}><Icon name="flash" size={18} color={c.gold} /><Text style={st.statV}>+{run.xp}</Text><Text style={st.statL}>XP</Text></View>
          <View style={st.statFlat}><Icon name="flame" size={18} color={c.red} /><Text style={st.statV}>{run.maxCombo}</Text><Text style={st.statL}>{t({ uk: 'макс. серія', en: 'best combo' })}</Text></View>
          <View style={st.statFlat}><Icon name="close-circle" size={18} color={c.mute} /><Text style={st.statV}>{missed.length}</Text><Text style={st.statL}>{t({ uk: 'помилок', en: 'mistakes' })}</Text></View>
        </View>
        <View style={{ alignSelf: 'stretch', gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <P small style={{ fontFamily: F.semi }}>{t({ uk: 'Рівень', en: 'Level' })} {after.level} · {t(rankOf(after.level))}</P>
            {after.level > before.level && <P small style={{ color: c.gold, fontFamily: F.bold }}>{t({ uk: 'Новий рівень!', en: 'Level up!' })}</P>}
          </View>
          <ProgressBar value={after.frac} color={c.gold} />
        </View>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button icon="refresh" label={t({ uk: 'Ще раз', en: 'Again' })} onPress={again} style={{ flex: 1 }} />
        <Button kind="secondary" icon="grid-outline" label={t({ uk: 'До тестів', en: 'All quizzes' })} onPress={exit} style={{ flex: 1 }} />
      </View>
      {missed.length > 0 && <H style={{ marginTop: 4 }}>{t({ uk: 'Розбір помилок', en: 'Review' })}</H>}
      {missed.map((it) => (
        <Card key={it.q.id} style={{ gap: 6 }}>
          <P style={{ fontFamily: F.semi }}>{t(it.q.q)}</P>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Icon name="checkmark-circle" size={18} color={c.ok} />
            <P style={{ flex: 1, color: c.ok, fontFamily: F.medium }}>{t(it.q.options[0])}</P>
          </View>
          <P small mute>{t(it.q.explain)}</P>
        </Card>
      ))}
    </Screen>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: c.card, borderRadius: R.md, padding: 12, gap: 2, ...shadow(c, dark) },
  statFlat: { flex: 1, backgroundColor: c.cardAlt, borderRadius: R.md, padding: 12, gap: 2, alignItems: 'center' },
  statV: { fontFamily: F.display, fontSize: 22, color: c.ink },
  statL: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  examWrap: { borderRadius: R.lg, ...shadow(c, dark, 1.6) },
  exam: { borderRadius: R.lg, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' },
  examT: { fontFamily: F.display, fontSize: 28, color: '#fff', textTransform: 'uppercase', letterSpacing: 0.5 },
  examS: { fontFamily: F.medium, fontSize: 14, color: '#ffffffd9' },
  examGo: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  bestPill: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 5, backgroundColor: '#0000002e', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
  bestT: { fontFamily: F.semi, fontSize: 12, color: '#fff' },
  tile: { flex: 1, backgroundColor: c.card, borderRadius: R.lg, padding: 16, gap: 4, ...shadow(c, dark) },
  tileIc: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileT: { fontFamily: F.display, fontSize: 19, color: c.ink, letterSpacing: 0.3 },
  badge: { position: 'absolute', top: 12, right: 12, minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeT: { fontFamily: F.bold, fontSize: 12, color: '#fff' },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, minHeight: 60 },
  topicLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
  topicIc: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  topicT: { fontFamily: F.semi, fontSize: 15, color: c.ink },
  topicN: { fontFamily: F.medium, fontSize: 13, color: c.mute },
  runTop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  x: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card },
  xpPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.goldSoft, borderRadius: R.pill, paddingHorizontal: 10, minHeight: 32 },
  xpT: { fontFamily: F.bold, fontSize: 14, color: c.ink },
  gain: { position: 'absolute', right: 6, top: 0, fontFamily: F.bold, fontSize: 14, color: c.gold },
  combo: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: c.red, borderRadius: R.pill, paddingHorizontal: 9, paddingVertical: 3 },
  comboT: { fontFamily: F.bold, fontSize: 13, color: '#fff' },
  q: { fontFamily: F.display, fontSize: 26, lineHeight: 34, color: c.ink, marginBottom: 4 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: R.md, padding: 12, minHeight: 60, borderWidth: 2, borderColor: dark ? c.line : 'transparent', ...(dark ? {} : shadow(c, dark, 0.6)) },
  optOk: { borderColor: c.ok, backgroundColor: c.okSoft },
  optBad: { borderColor: c.red, backgroundColor: c.redSoft },
  letter: { width: 34, height: 34, borderRadius: 10, backgroundColor: c.bg2, alignItems: 'center', justifyContent: 'center' },
  letterT: { fontFamily: F.bold, fontSize: 15, color: c.ink },
  optT: { flex: 1, fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: c.ink },
  explain: { borderRadius: R.md, borderWidth: 1, padding: 14, gap: 8 },
  explainH: { flex: 1, fontFamily: F.display, fontSize: 20, letterSpacing: 0.3 },
  explainXp: { fontFamily: F.bold, fontSize: 15 },
  bottom: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: c.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
  ringV: { fontFamily: F.display, fontSize: 40 },
});
