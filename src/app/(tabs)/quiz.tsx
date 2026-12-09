import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Confetti, Eyebrow, FadeIn, H, Icon, P, Press, ProgressBar, Ring, Screen, type IconName } from '../../components/ui';
import { QUESTIONS } from '../../content/bank';
import { CATEGORIES } from '../../content/reference';
import { setTabBarHidden } from '../../lib/chrome';
import { error as hapticError, success as hapticOk } from '../../lib/feedback';
import { DAILY_GOAL, EXAM_PASS_XP, levelOf, loadProgress, rankOf, recordAnswer, recordExam, week, xpFor, type Progress } from '../../lib/progress';
import { loadCards, stats as cardStats } from '../../lib/cards';
import { buildQuiz, CAT_ICON, EXAM_SECONDS, PASS_PCT, poolFor, starsFor, type QuizItem, type QuizKind } from '../../lib/quiz';
import { askPermission, planReminders, registerPush } from '../../lib/notify';
import { useSettings } from '../../lib/settings';
import { getDuel, profilesByIds, submitDuel, useSocial, type Duel, type Profile as SocialProfile } from '../../lib/social';
import { Avatar, ShareSheet } from '../../components/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

interface Run {
  kind: QuizKind; cat?: string; items: QuizItem[]; n: number; answers: (number | null)[];
  combo: number; maxCombo: number; xp: number; xpBefore: number;
  /** mock grading only: timestamp when time runs out */
  endsAt?: number;
  /** friend duel id (same questions for both players) */
  duel?: string;
}

export default function Quiz() {
  const { gup } = useSettings();
  const [run, setRun] = useState<Run | null>(null);
  const [p, setP] = useState<Progress | null>(null);
  useFocusEffect(useCallback(() => { loadProgress().then(setP); }, [run]));
  const playing = !!run && run.n < run.items.length;
  useEffect(() => { setTabBarHidden(playing); return () => setTabBarHidden(false); }, [playing]);

  const start = (kind: QuizKind, cat?: string, from: Progress | null = p, duel?: { id: string; ids: string[] }) => {
    const items = buildQuiz(kind, gup, { cat, wrong: from?.wrong ?? [], seen: from?.seen ?? {}, ids: duel?.ids });
    if (items.length) setRun({ kind, cat, items, n: 0, answers: items.map(() => null), combo: 0, maxCombo: 0, xp: 0, xpBefore: from?.xp ?? 0, endsAt: kind === 'exam' ? Date.now() + EXAM_SECONDS * 1000 : undefined, duel: duel?.id });
  };
  // Deep link from other tabs: /quiz?start=smart, /quiz?start=cat&cat=body, /quiz?start=duel&duel=<id> …
  const params = useLocalSearchParams<{ start?: QuizKind; cat?: string; n?: string; from?: string; duel?: string }>();
  const handled = useRef<string | null>(null);
  /** Screen that opened this quiz (e.g. the Atlas); leaving the quiz goes back there instead of the quiz menu. */
  const returnTo = useRef<string | null>(null);
  const leave = () => {
    const to = returnTo.current;
    returnTo.current = null;
    setRun(null);
    if (to) router.navigate(to as never);
  };
  useEffect(() => {
    if (!params.start || !params.n || handled.current === params.n) return;
    handled.current = params.n;
    returnTo.current = params.start === 'duel' ? '/league' : params.from ? `/${params.from}` : null;
    loadProgress().then(async (fresh) => {
      setP(fresh);
      if (params.start === 'duel') {
        const d = params.duel ? await getDuel(params.duel).catch(() => null) : null;
        if (d) start('duel', undefined, fresh, { id: d.id, ids: d.questions });
        return;
      }
      start(params.start!, params.cat, fresh);
    });
  }, [params.start, params.cat, params.n, params.duel]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!run) return <Menu p={p} start={start} />;
  if (playing) return <Play run={run} setRun={setRun} exit={leave} />;
  return <Result run={run} again={() => start(run.kind, run.cat)} exit={leave} toAtlas={returnTo.current === '/atlas'} />;
}

/* ───────────── menu ───────────── */

function Menu({ p, start }: { p: Progress | null; start: (k: QuizKind, cat?: string) => void }) {
  const { t, gup, lang } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const wrong = p?.wrong.length ?? 0;
  const best = Math.max(0, ...(p?.exams.filter((e) => e.gup === gup).map((e) => e.pct) ?? []));
  const days = p ? week(p) : [];
  const today = days.length ? days[6].xp : 0;
  const [cards, setCards] = useState({ due: 0, fresh: 0, learned: 0, total: 0 });
  useFocusEffect(useCallback(() => { loadCards().then((cs) => setCards(cardStats(cs, 'all', gup))); }, [gup]));
  const wd = lang === 'uk' ? ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return (
    <Screen title={t({ uk: 'Тести', en: 'Quizzes' })} subtitle={`${poolFor(gup).length} ${t({ uk: 'питань до вашої атестації', en: 'questions for your grading' })}`}>
      <View style={st.goal}>
        <Ring value={Math.min(1, today / DAILY_GOAL)} size={84} stroke={10} color={c.gold} track="#ffffff26">
          <Icon name={today >= DAILY_GOAL ? 'checkmark' : 'flash'} size={28} color={c.gold} />
        </Ring>
        <View style={{ flex: 1, gap: 10 }}>
          <View>
            <Text style={st.goalE}>{t({ uk: 'Ціль дня', en: 'Daily goal' })}</Text>
            <Text style={st.goalV}>{Math.min(today, 999)}<Text style={st.goalOf}> / {DAILY_GOAL} XP</Text></Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {days.map((d, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={[st.day, d.xp > 0 && { backgroundColor: c.gold }, i === 6 && d.xp === 0 && { borderWidth: 2, borderColor: c.gold }]}>
                  {d.xp > 0 ? <Icon name="checkmark" size={12} color="#000" /> : null}
                </View>
                <Text style={st.dayT}>{wd[d.date.getDay()]}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Press onPress={() => start('exam')} style={st.examWrap} accessibilityLabel={t({ uk: 'Почати пробну атестацію', en: 'Start mock grading' })}>
        <LinearGradient colors={['#FF4A5C', '#C3102B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.exam}>
          <Icon name="ribbon" size={190} color="#ffffff1c" style={st.examArt} />
          <View style={st.examTag}><Text style={st.examTagT}>{best > 0 ? `${t({ uk: 'Рекорд', en: 'Best' })} ${best}%` : t({ uk: 'Головний режим', en: 'Main mode' })}</Text></View>
          <Text style={st.examT}>{t({ uk: 'Екзамен\nна пояс', en: 'Belt\nexam' })}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={st.examS}>{t({ uk: `20 питань · ${EXAM_SECONDS / 60} хв · прохідний ${PASS_PCT}%`, en: `20 questions · ${EXAM_SECONDS / 60} min · pass ${PASS_PCT}%` })}</Text>
            <View style={st.examGo}><Icon name="arrow-forward" size={22} color="#C3102B" /></View>
          </View>
        </LinearGradient>
      </Press>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tile icon="sparkles" bg={c.gold} fg="#1A1300" title={t({ uk: 'Розумні 10', en: 'Smart 10' })} sub={t({ uk: 'Слабкі й нові', en: 'Weak and new' })} onPress={() => start('smart')} />
        <Tile icon="refresh" bg={c.blue} fg="#FFFFFF" title={t({ uk: 'Помилки', en: 'Mistakes' })}
          sub={wrong ? `${wrong} ${t({ uk: 'на повтор', en: 'to review' })}` : t({ uk: 'Поки немає', en: 'None yet' })}
          disabled={!wrong} onPress={() => start('wrong')} />
      </View>

      <Press onPress={() => router.push({ pathname: '/cards', params: { deck: 'all' } })} style={st.cards}>
        <View style={st.cardsIc}><Icon name="albums" size={24} color={c.blue} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.cardsT}>{t({ uk: 'Картки', en: 'Flashcards' })}</Text>
          <Text style={st.cardsS}>{cards.due + Math.min(cards.fresh, 12) > 0
            ? `${cards.due + Math.min(cards.fresh, 12)} ${t({ uk: 'на сьогодні', en: 'for today' })} · ${cards.learned}/${cards.total} ${t({ uk: 'вивчено', en: 'learned' })}`
            : t({ uk: 'На сьогодні все повторено', en: 'All caught up for today' })}</Text>
        </View>
        <Icon name="chevron-forward" size={20} color={c.mute} />
      </Press>

      <H size="l" style={{ marginTop: 10 }}>{t({ uk: 'Теми', en: 'Topics' })}</H>
      <View style={st.grid}>
        {Object.keys(CATEGORIES).map((k) => {
          const n = QUESTIONS.filter((q) => q.cat === k && q.minGup >= gup).length;
          if (!n) return null;
          const [ok, tot] = p?.cat[k] ?? [0, 0];
          const pct = tot ? ok / tot : 0;
          return (
            <Press key={k} onPress={() => start('cat', k)} style={st.topic}>
              <Ring value={pct} size={52} stroke={5} color={pct >= PASS_PCT / 100 ? c.ok : tot ? c.red : c.line}>
                <Icon name={(CAT_ICON[k] ?? 'help') as IconName} size={20} color={c.ink} />
              </Ring>
              <Text style={st.topicT} numberOfLines={1}>{t(CATEGORIES[k])}</Text>
              <Text style={st.topicN}>{tot ? `${Math.round(pct * 100)}% · ` : ''}{n} {t({ uk: 'пит.', en: 'q' })}</Text>
            </Press>
          );
        })}
      </View>
    </Screen>
  );
}

function Tile({ icon, bg, fg, title, sub, onPress, disabled }: { icon: IconName; bg: string; fg: string; title: string; sub: string; onPress: () => void; disabled?: boolean }) {
  const st = useStyles(mk);
  return (
    <Press disabled={disabled} onPress={onPress} style={[st.tile, { backgroundColor: bg }, disabled && { opacity: 0.45 }]}>
      <Icon name={icon} size={96} color={fg + '22'} style={st.tileArt} />
      <Icon name={icon} size={26} color={fg} />
      <View>
        <Text style={[st.tileT, { color: fg }]}>{title}</Text>
        <Text style={[st.tileS, { color: fg }]}>{sub}</Text>
      </View>
    </Press>
  );
}

/* ───────────── playing ───────────── */

function Play({ run, setRun, exit }: { run: Run; setRun: (r: Run | null) => void; exit: () => void }) {
  const { t, gup } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const insets = useSafeAreaInsets();
  const it = run.items[run.n], a = run.answers[run.n];
  const exam = run.kind === 'exam';
  const [left, setLeft] = useState(() => (run.endsAt ? Math.max(0, Math.ceil((run.endsAt - Date.now()) / 1000)) : 0));
  const live = useRef(run);
  live.current = run;
  const finish = (r: Run) => {
    const nx = { ...r, n: r.items.length };
    if (r.kind === 'exam') {
      const pct = Math.round((r.answers.filter((v) => v === 0).length / r.items.length) * 100);
      const bonus = pct >= PASS_PCT ? EXAM_PASS_XP : 0;
      nx.xp += bonus;
      recordExam(gup, pct, bonus);
    }
    setRun(nx);
  };
  useEffect(() => {
    if (!run.endsAt) return;
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((live.current.endsAt! - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) { clearInterval(id); finish(live.current); }
    }, 500);
    return () => clearInterval(id);
  }, [run.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const shake = useRef(new Animated.Value(0)).current;
  const panel = useRef(new Animated.Value(0)).current;
  const [gain, setGain] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); panel.setValue(0); }, [run.n, panel]);

  const choose = (o: number) => {
    if (a !== null) return;
    const ok = o === 0;
    const combo = ok ? run.combo + 1 : 0;
    const g = ok ? xpFor(combo) : 0;
    const answers = run.answers.slice(); answers[run.n] = o;
    const after = { ...run, answers, combo, maxCombo: Math.max(run.maxCombo, combo), xp: run.xp + g };
    setRun(after);
    recordAnswer(it.q.id, it.q.cat, ok, g, combo);
    setGain(g);
    if (exam) {
      // real exam: no hints, move on after a short pause
      setTimeout(() => (after.n + 1 >= after.items.length ? finish(after) : setRun({ ...after, n: after.n + 1 })), 380);
      return;
    }
    if (ok) hapticOk();
    else {
      hapticError();
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }).start();
    }
    Animated.spring(panel, { toValue: 1, useNativeDriver: true, damping: 20, stiffness: 230 }).start();
  };
  const next = () => (run.n + 1 >= run.items.length ? finish(run) : setRun({ ...run, n: run.n + 1 }));
  const shakeX = shake.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], outputRange: [0, -10, 10, -8, 8, -4, 0] });
  const good = a === 0;
  const last = run.n + 1 >= run.items.length;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={st.runTop}>
        <Press onPress={exit} style={st.x} accessibilityLabel={t({ uk: 'Вийти з тесту', en: 'Exit quiz' })}>
          <Icon name="close" size={26} color={c.mute} />
        </Press>
        <View style={{ flex: 1 }}><ProgressBar value={(run.n + (a !== null ? 1 : 0)) / run.items.length} height={14} color={c.ok} track={c.bg2} /></View>
        {exam ? (
          <View style={[st.timer, left <= 60 && { backgroundColor: c.redSoft }]} accessibilityLabel={t({ uk: 'Залишилось часу', en: 'Time left' })}>
            <Icon name="time" size={16} color={left <= 60 ? c.red : c.ink} />
            <Text style={[st.timerT, left <= 60 && { color: c.red }]}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</Text>
          </View>
        ) : (
          <View style={st.combo}>
            <Icon name="flame" size={20} color={run.combo >= 2 ? c.red : c.line} />
            <Text style={[st.comboT, { color: run.combo >= 2 ? c.red : c.mute }]}>{run.combo}</Text>
          </View>
        )}
      </View>

      <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: a !== null && !exam ? 300 : 40 }}>
        <FadeIn trigger={run.n} style={{ gap: 14 }}>
          <Eyebrow style={{ marginBottom: 0 }}>{t(CATEGORIES[it.q.cat])} · {run.n + 1} / {run.items.length}</Eyebrow>
          <Text style={st.q}>{t(it.q.q)}</Text>
          <Animated.View style={{ gap: 12, marginTop: 8, transform: [{ translateX: shakeX }] }}>
            {it.order.map((o) => {
              const state = a === null ? 'idle' : exam ? (o === a ? 'picked' : 'dim') : o === 0 ? 'ok' : o === a ? 'bad' : 'dim';
              return (
                <Press key={o} disabled={a !== null} haptic={false} onPress={() => choose(o)}
                  style={[st.opt, state === 'ok' && st.optOk, state === 'bad' && st.optBad, state === 'picked' && st.optPicked, state === 'dim' && { opacity: 0.45 }]}>
                  <Text style={[st.optT, state === 'ok' && { color: c.ok }, state === 'bad' && { color: c.red }]}>{t(it.q.options[o])}</Text>
                  {state === 'ok' ? <Icon name="checkmark-circle" size={26} color={c.ok} /> : state === 'bad' ? <Icon name="close-circle" size={26} color={c.red} /> : null}
                </Press>
              );
            })}
          </Animated.View>
        </FadeIn>
      </ScrollView>

      {a !== null && !exam && (
        <Animated.View style={[st.fb, { backgroundColor: good ? c.okSoft : c.redSoft, paddingBottom: insets.bottom + 16, transform: [{ translateY: panel.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }] }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={good ? 'checkmark-circle' : 'close-circle'} size={30} color={good ? c.ok : c.red} />
            <Text style={[st.fbH, { color: good ? c.ok : c.red }]}>{good ? t({ uk: 'Правильно!', en: 'Correct!' }) : t({ uk: 'Не зовсім', en: 'Not quite' })}</Text>
            {good && gain > 0 ? <View style={st.xp}><Icon name="flash" size={14} color="#1A1300" /><Text style={st.xpT}>+{gain}</Text></View> : null}
          </View>
          {!good && <P style={{ fontFamily: F.semi }}>{t({ uk: 'Відповідь: ', en: 'Answer: ' })}{t(it.q.options[0])}</P>}
          <P>{t(it.q.explain)}</P>
          {it.q.verify ? <Verify /> : null}
          <Press onPress={next} style={[st.fbBtn, { backgroundColor: good ? c.ok : c.red }]}>
            <Text style={st.fbBtnT}>{last ? t({ uk: 'Результат', en: 'See result' }) : t({ uk: 'Далі', en: 'Continue' })}</Text>
          </Press>
        </Animated.View>
      )}
    </View>
  );
}

/* ───────────── result ───────────── */

function Result({ run, again, exit, toAtlas }: { run: Run; again: () => void; exit: () => void; toAtlas?: boolean }) {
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
  const [sharing, setSharing] = useState(false);
  const { me } = useSocial();
  const { gup } = useSettings();
  const { lang, reminders } = useSettings();
  // a finished quiz is the natural moment to offer reminders (asked once by the system)
  useEffect(() => {
    if (!reminders) return;
    askPermission().then(async (ok) => { if (!ok) return; planReminders(await loadProgress(), lang, true); if (me) registerPush(lang); }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mode = run.kind === 'duel' ? t({ uk: 'Дуель', en: 'Duel' }) : run.kind === 'exam' ? t({ uk: 'Екзамен на пояс', en: 'Belt exam' }) : run.kind === 'smart' ? t({ uk: 'Розумні 10', en: 'Smart 10' }) : run.kind === 'quick' ? t({ uk: 'Швидкі 10', en: 'Quick 10' }) : run.kind === 'wrong' ? t({ uk: 'Робота над помилками', en: 'Mistakes review' }) : t(CATEGORIES[run.cat ?? ''] ?? { uk: '', en: '' });
  return (
    <View style={{ flex: 1 }}>
      <Screen title={title} subtitle={mode}>
        {run.duel ? <DuelOutcome id={run.duel} score={score} /> : null}
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 8 }}>
          <Ring value={pct / 100} size={200} stroke={18} color={pass ? c.ok : c.red}>
            <Text style={[st.ringV, { color: c.ink }]}>{pct}<Text style={st.ringP}>%</Text></Text>
            <P small mute>{score} {t({ uk: 'з', en: 'of' })} {run.items.length}</P>
          </Ring>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[0, 1, 2].map((i) => (
              <FadeIn key={i} delay={400 + i * 200}><Icon name="star" size={40} color={i < stars ? c.gold : c.bg2} /></FadeIn>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stat icon="flash" color={c.gold} v={`+${run.xp}`} l="XP" />
          <Stat icon="flame" color={c.red} v={`${run.maxCombo}`} l={t({ uk: 'серія', en: 'combo' })} />
          <Stat icon="close-circle" color={c.mute} v={`${missed.length}`} l={t({ uk: 'помилок', en: 'mistakes' })} />
        </View>
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <H size="m">{t({ uk: 'Рівень', en: 'Level' })} {after.level} · {t(rankOf(after.level))}</H>
            {after.level > before.level && <P small style={{ color: c.gold, fontFamily: F.bold }}>{t({ uk: 'Новий рівень!', en: 'Level up!' })}</P>}
          </View>
          <ProgressBar value={after.frac} color={c.gold} height={10} />
        </Card>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!run.duel ? <Button style={{ flex: 1 }} icon="refresh" label={t({ uk: 'Ще раз', en: 'Again' })} onPress={again} /> : null}
          <Button style={{ flex: 1 }} kind={run.duel ? 'primary' : 'secondary'} icon="share-social" label={t({ uk: 'Поділитись', en: 'Share' })} onPress={() => setSharing(true)} />
        </View>
        <Button kind="secondary" label={run.duel ? t({ uk: 'До ліги', en: 'To the league' }) : toAtlas ? t({ uk: 'Назад до Атласу', en: 'Back to Atlas' }) : t({ uk: 'До всіх тестів', en: 'All quizzes' })} onPress={exit} />
        <ShareSheet open={sharing} onClose={() => setSharing(false)}
          message={t({ uk: `${mode}: ${pct}% (${score} з ${run.items.length}) у «ТКД ITF Атестація». Спробуй перевершити!`, en: `${mode}: ${pct}% (${score} of ${run.items.length}) in TKD ITF Grading. Can you beat it?` })}
          data={{
            name: me?.display_name ?? t({ uk: 'Таеквондист', en: 'Taekwon-do student' }), username: me?.username, avatar: me?.avatar_url, belt: me?.belt ?? gup,
            eyebrow: mode, big: `${pct}%`, bigSub: `${score} ${t({ uk: 'з', en: 'of' })} ${run.items.length} · ${title}`, stars,
            stats: [
              { icon: 'flash', v: `+${run.xp}`, l: 'XP' },
              { icon: 'flame', v: String(run.maxCombo), l: t({ uk: 'серія', en: 'combo' }) },
              { icon: 'trophy', v: String(after.level), l: t({ uk: 'рівень', en: 'level' }) },
            ],
          }} />
        {missed.length > 0 && <H size="l" style={{ marginTop: 10 }}>{t({ uk: 'Розбір помилок', en: 'Review' })}</H>}
        {missed.map((it) => (
          <Card key={it.q.id} style={{ gap: 8 }}>
            <H size="m">{t(it.q.q)}</H>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Icon name="checkmark-circle" size={20} color={c.ok} />
              <P style={{ flex: 1, color: c.ok, fontFamily: F.semi }}>{t(it.q.options[0])}</P>
            </View>
            <P mute>{t(it.q.explain)}</P>
            {it.q.verify ? <Verify /> : null}
          </Card>
        ))}
      </Screen>
      {stars >= 2 ? <Confetti /> : null}
    </View>
  );
}

/** Submits my duel score and shows how I did against the opponent. */
function DuelOutcome({ id, score }: { id: string; score: number }) {
  const { t } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const { me } = useSocial();
  const [d, setD] = useState<Duel | null>(null);
  const [o, setO] = useState<SocialProfile | null>(null);
  useEffect(() => {
    if (!me) return;
    submitDuel(id, score).then(async (x) => {
      setD(x);
      const other = x.challenger === me.id ? x.opponent : x.challenger;
      setO((await profilesByIds([other]))[other] ?? null);
    }).catch(() => {});
  }, [id, score, me]);
  if (!d || !me) return null;
  const mine = d.challenger === me.id ? d.challenger_score : d.opponent_score;
  const theirs = d.challenger === me.id ? d.opponent_score : d.challenger_score;
  const res = theirs === null ? null : (mine ?? 0) > theirs ? 'win' : (mine ?? 0) < theirs ? 'loss' : 'draw';
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: res === 'win' ? c.okSoft : res === 'loss' ? c.redSoft : c.card }}>
      <Avatar name={me.display_name} url={me.avatar_url} size={44} seed={me.username} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={st.duelScore}>{mine ?? score} : {theirs ?? '?'}</Text>
        <P small mute>{res === null ? t({ uk: `Чекаємо, поки зіграє ${o?.display_name.split(' ')[0] ?? 'суперник'}`, en: `Waiting for ${o?.display_name.split(' ')[0] ?? 'opponent'} to play` })
          : res === 'win' ? t({ uk: 'Перемога! 🏆', en: 'You won! 🏆' }) : res === 'loss' ? t({ uk: 'Цього разу суперник сильніший', en: 'Your opponent won this time' }) : t({ uk: 'Нічия', en: 'Draw' })}</P>
      </View>
      <Avatar name={o?.display_name ?? '?'} url={o?.avatar_url} size={44} seed={o?.username} />
    </Card>
  );
}

/** Marks facts taken from the Encyclopedia rather than the club's own theory sheet. */
function Verify() {
  const { t } = useSettings();
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon name="book-outline" size={14} color={c.mute} />
      <P small mute style={{ flex: 1 }}>{t({ uk: 'За Енциклопедією таеквон-до. Уточніть у тренера.', en: 'From the Encyclopedia of Taekwon-Do. Check with your instructor.' })}</P>
    </View>
  );
}

function Stat({ icon, color, v, l }: { icon: IconName; color: string; v: string; l: string }) {
  const st = useStyles(mk);
  return (
    <View style={st.stat}>
      <Icon name={icon} size={20} color={color} />
      <Text style={st.statV}>{v}</Text>
      <Text style={st.statL}>{l}</Text>
    </View>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  goal: { flexDirection: 'row', alignItems: 'center', gap: 18, backgroundColor: dark ? c.card : '#111116', borderRadius: R.lg, padding: 20 },
  goalE: { fontFamily: F.semi, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: '#ffffff99' },
  goalV: { fontFamily: F.display, fontSize: 30, lineHeight: 36, color: '#fff', letterSpacing: -1 },
  goalOf: { fontFamily: F.medium, fontSize: 15, color: '#ffffff99', letterSpacing: 0 },
  day: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ffffff1f', alignItems: 'center', justifyContent: 'center' },
  dayT: { fontFamily: F.medium, fontSize: 10, color: '#ffffff99' },
  examWrap: { borderRadius: R.xl, shadowColor: '#F0243A', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 8 },
  exam: { borderRadius: R.xl, padding: 22, gap: 14, overflow: 'hidden' },
  examArt: { position: 'absolute', right: -34, top: -18 },
  examTag: { alignSelf: 'flex-start', backgroundColor: '#00000033', borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6 },
  examTagT: { fontFamily: F.semi, fontSize: 12, color: '#fff', letterSpacing: 0.3 },
  examT: { fontFamily: F.display, fontSize: 38, lineHeight: 40, color: '#fff', letterSpacing: -1.4 },
  examS: { flex: 1, fontFamily: F.medium, fontSize: 15, color: '#ffffffd9' },
  examGo: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, height: 150, borderRadius: R.lg, padding: 18, justifyContent: 'space-between', overflow: 'hidden' },
  tileArt: { position: 'absolute', right: -18, bottom: -18 },
  tileT: { fontFamily: F.display, fontSize: 21, letterSpacing: -0.6 },
  tileS: { fontFamily: F.medium, fontSize: 13, opacity: 0.75 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  topic: { width: '30%', flexGrow: 1, backgroundColor: c.card, borderRadius: R.lg, paddingVertical: 16, paddingHorizontal: 8, alignItems: 'center', gap: 6, ...shadow(c, dark, 0.6) },
  topicT: { fontFamily: F.semi, fontSize: 14, color: c.ink, letterSpacing: -0.2, marginTop: 4 },
  topicN: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  runTop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, height: 56 },
  x: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  combo: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 40, justifyContent: 'flex-end' },
  comboT: { fontFamily: F.bold, fontSize: 17 },
  q: { fontFamily: F.display, fontSize: 28, lineHeight: 35, color: c.ink, letterSpacing: -0.8 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 22, paddingHorizontal: 20, paddingVertical: 14, minHeight: 66, borderWidth: 2, borderColor: dark ? c.line : c.card, ...shadow(c, dark, 0.6) },
  optPicked: { borderColor: c.blue, backgroundColor: c.blueSoft },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 12, minHeight: 36 },
  timerT: { fontFamily: F.bold, fontSize: 15, color: c.ink, fontVariant: ['tabular-nums'] },
  cards: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderRadius: R.lg, padding: 16, ...shadow(c, dark, 0.6) },
  cardsIc: { width: 52, height: 52, borderRadius: 18, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  cardsT: { fontFamily: F.display, fontSize: 20, color: c.ink, letterSpacing: -0.5 },
  cardsS: { fontFamily: F.medium, fontSize: 13, color: c.mute },
  optOk: { borderColor: c.ok, backgroundColor: c.okSoft },
  optBad: { borderColor: c.red, backgroundColor: c.redSoft },
  optT: { flex: 1, fontFamily: F.semi, fontSize: 17, lineHeight: 23, color: c.ink, letterSpacing: -0.2 },
  fb: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, gap: 10 },
  fbH: { flex: 1, fontFamily: F.display, fontSize: 24, letterSpacing: -0.6 },
  xp: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: c.gold, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 5 },
  xpT: { fontFamily: F.bold, fontSize: 14, color: '#1A1300' },
  fbBtn: { minHeight: 58, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  fbBtnT: { fontFamily: F.bold, fontSize: 17, color: dark ? '#000' : '#fff', letterSpacing: -0.2 },
  duelScore: { fontFamily: F.display, fontSize: 30, color: c.ink, letterSpacing: -1 },
  ringV: { fontFamily: F.display, fontSize: 64, lineHeight: 70, letterSpacing: -3 },
  ringP: { fontSize: 28, letterSpacing: 0 },
  stat: { flex: 1, backgroundColor: c.card, borderRadius: R.lg, padding: 16, gap: 4, ...shadow(c, dark, 0.6) },
  statV: { fontFamily: F.display, fontSize: 26, color: c.ink, letterSpacing: -0.8 },
  statL: { fontFamily: F.medium, fontSize: 13, color: c.mute },
});
