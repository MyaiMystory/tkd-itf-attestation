import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Chip, TopBar, s } from '../../components/ui';
import { CATEGORIES } from '../../content/reference';
import { QUESTIONS } from '../../content/questions';
import { loadProgress, recordAnswer, recordExam } from '../../lib/progress';
import { buildQuiz, PASS_PCT, poolFor, type QuizItem, type QuizKind } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { C } from '../../lib/theme';

interface Run { kind: QuizKind; cat?: string; items: QuizItem[]; n: number; answers: (number | null)[] }

export default function Quiz() {
  const { t, gup } = useSettings();
  const [run, setRun] = useState<Run | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  useFocusEffect(useCallback(() => { loadProgress().then((p) => setWrong(p.wrong)); }, [run]));

  const start = (kind: QuizKind, cat?: string) => {
    const items = buildQuiz(kind, gup, { cat, wrong });
    if (items.length) setRun({ kind, cat, items, n: 0, answers: items.map(() => null) });
  };

  let body;
  if (!run) {
    const cats = Object.keys(CATEGORIES);
    body = (
      <>
        <Text style={s.h2}>{t({ uk: 'Теорія до атестації', en: 'Grading theory' })}</Text>
        <Text style={s.small}>{poolFor(gup).length} {t({ uk: 'питань для обраного поясу', en: 'questions for the selected belt' })}</Text>
        <Pressable accessibilityRole="button" onPress={() => start('exam')} style={[st.mode, { backgroundColor: C.ink }]}>
          <Text style={[s.h3, { color: C.bg }]}>{t({ uk: 'Пробна атестація', en: 'Mock grading' })}</Text>
          <Text style={[s.small, { color: C.bg, opacity: 0.8 }]}>{t({ uk: `20 питань, прохідний бал ${PASS_PCT}%`, en: `20 questions, pass mark ${PASS_PCT}%` })}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => start('quick')} style={st.mode}>
          <Text style={s.h3}>{t({ uk: 'Швидкі 10', en: 'Quick 10' })}</Text>
          <Text style={s.small}>{t({ uk: 'Розминка на 2 хвилини', en: 'A 2-minute warm-up' })}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={!wrong.length} onPress={() => start('wrong')} style={[st.mode, !wrong.length && { opacity: 0.5 }]}>
          <Text style={s.h3}>{t({ uk: 'Робота над помилками', en: 'Review mistakes' })}</Text>
          <Text style={s.small}>{wrong.length ? `${wrong.length} ${t({ uk: 'питань з помилками', en: 'questions you missed' })}` : t({ uk: 'Помилок поки немає', en: 'No mistakes yet' })}</Text>
        </Pressable>
        <Text style={[s.h3, { marginTop: 8 }]}>{t({ uk: 'За темою', en: 'By topic' })}</Text>
        <View style={st.wrap}>
          {cats.map((c) => <Chip key={c} label={`${t(CATEGORIES[c])} · ${QUESTIONS.filter((q) => q.cat === c).length}`} onPress={() => start('cat', c)} />)}
        </View>
      </>
    );
  } else if (run.n < run.items.length) {
    const it = run.items[run.n], a = run.answers[run.n];
    const choose = (o: number) => {
      if (a !== null) return;
      const answers = run.answers.slice(); answers[run.n] = o;
      setRun({ ...run, answers });
      recordAnswer(it.q.id, it.q.cat, o === 0);
    };
    body = (
      <>
        <View style={[st.wrap, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <Text style={s.small}>{t(CATEGORIES[it.q.cat])} · {run.n + 1}/{run.items.length}</Text>
          <Button kind="ghost" label={t({ uk: 'Вийти', en: 'Exit' })} onPress={() => setRun(null)} />
        </View>
        <View style={st.bar}><View style={[st.barI, { width: `${(run.n / run.items.length) * 100}%` }]} /></View>
        <Text style={s.h2}>{t(it.q.q)}</Text>
        {it.order.map((o) => {
          const style = a === null ? null : o === 0 ? st.ok : o === a ? st.bad : null;
          return (
            <Pressable key={o} accessibilityRole="button" onPress={() => choose(o)} style={[st.opt, style]}>
              <Text style={s.body}>{t(it.q.options[o])}</Text>
            </Pressable>
          );
        })}
        {a !== null && (
          <>
            <Card style={{ backgroundColor: C.bg }}>
              <Text style={s.body}><Text style={{ fontWeight: '700' }}>{a === 0 ? t({ uk: 'Правильно. ', en: 'Correct. ' }) : t({ uk: 'Неправильно. ', en: 'Not quite. ' })}</Text>{t(it.q.explain)}</Text>
            </Card>
            <Button label={run.n + 1 < run.items.length ? t({ uk: 'Далі', en: 'Next' }) : t({ uk: 'Результат', en: 'Result' })} onPress={() => {
              const next = { ...run, n: run.n + 1 };
              if (next.n >= run.items.length && run.kind === 'exam') {
                const pct = Math.round((run.answers.filter((x) => x === 0).length / run.items.length) * 100);
                recordExam(gup, pct);
              }
              setRun(next);
            }} />
          </>
        )}
      </>
    );
  } else {
    const score = run.answers.filter((x) => x === 0).length, pct = Math.round((score / run.items.length) * 100), pass = pct >= PASS_PCT;
    const missed = run.items.filter((_, i) => run.answers[i] !== 0);
    body = (
      <Card>
        <Text style={[st.big, { color: pass ? C.ok : C.red }]}>{pct}%</Text>
        <Text style={s.h2}>{run.kind === 'exam' ? (pass ? t({ uk: 'Атестацію з теорії складено', en: 'Theory grading passed' }) : t({ uk: 'Ще трохи підготовки', en: 'A bit more practice needed' })) : t({ uk: 'Готово', en: 'Done' })}</Text>
        <Text style={s.small}>{score} / {run.items.length}</Text>
        {missed.length > 0 && <Text style={[s.h3, { marginTop: 12 }]}>{t({ uk: 'Варто повторити', en: 'Worth reviewing' })}</Text>}
        {missed.map((it) => (
          <View key={it.q.id} style={{ marginTop: 8 }}>
            <Text style={[s.body, { fontWeight: '600' }]}>{t(it.q.q)}</Text>
            <Text style={s.small}>{t(it.q.options[0])}</Text>
          </View>
        ))}
        <View style={[st.wrap, { marginTop: 14 }]}>
          <Button label={t({ uk: 'Ще раз', en: 'Again' })} onPress={() => start(run.kind === 'cat' ? 'cat' : run.kind, run.cat)} />
          <Button kind="ghost" label={t({ uk: 'До тестів', en: 'Back to quizzes' })} onPress={() => setRun(null)} />
        </View>
      </Card>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>{body}</ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  mode: { borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 16, backgroundColor: C.card, gap: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bar: { height: 8, backgroundColor: C.line, borderRadius: 9, overflow: 'hidden', marginVertical: 6 },
  barI: { height: 8, backgroundColor: C.red },
  opt: { borderWidth: 2, borderColor: C.line, backgroundColor: C.card, borderRadius: 14, padding: 14, minHeight: 52 },
  ok: { borderColor: C.ok, backgroundColor: '#e8f4ec' },
  bad: { borderColor: C.red, backgroundColor: '#fbeaea' },
  big: { fontSize: 64, fontWeight: '800' },
});
