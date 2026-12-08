import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Eyebrow, H, Icon, P, ProgressBar, Ring, Screen, gupLabel, type IconName } from '../../components/ui';
import { CATEGORIES } from '../../content/reference';
import { levelOf, loadProgress, rankOf, resetProgress, type Progress } from '../../lib/progress';
import { CAT_ICON, PASS_PCT } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { F, R, useStyles, useTheme, type Palette } from '../../lib/theme';

export default function ProgressScreen() {
  const { t } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [p, setP] = useState<Progress | null>(null);
  const [armed, setArmed] = useState(false);
  useFocusEffect(useCallback(() => { loadProgress().then(setP); setArmed(false); }, []));
  if (!p) return null;
  const tot = Object.values(p.cat).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
  const acc = tot[1] ? tot[0] / tot[1] : 0;
  const lv = levelOf(p.xp);
  const exams = p.exams.slice(-10);
  const cats = Object.keys(CATEGORIES).filter((k) => p.cat[k]).sort((a, b) => p.cat[a][0] / p.cat[a][1] - p.cat[b][0] / p.cat[b][1]);

  return (
    <Screen title={t({ uk: 'Прогрес', en: 'Progress' })} subtitle={t({ uk: 'Ваш шлях до наступного поясу', en: 'Your road to the next belt' })}>
      <Card style={st.levelCard}>
        <View style={st.levelBadge}><Text style={st.levelN}>{lv.level}</Text></View>
        <View style={{ flex: 1, gap: 6 }}>
          <Eyebrow style={{ marginBottom: 0 }}>{t({ uk: 'Рівень', en: 'Level' })}</Eyebrow>
          <H>{t(rankOf(lv.level))}</H>
          <ProgressBar value={lv.frac} color={c.gold} />
          <P small mute>{p.xp} / {lv.to} XP</P>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1.2, alignItems: 'center', gap: 6 }}>
          <Ring value={acc} size={118} stroke={12} color={acc >= PASS_PCT / 100 ? c.ok : c.red}>
            <Text style={st.ringV}>{Math.round(acc * 100)}%</Text>
          </Ring>
          <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'точність', en: 'accuracy' })} · {tot[0]}/{tot[1]}</P>
        </Card>
        <View style={{ flex: 1, gap: 12 }}>
          <Mini icon="flame" color={c.red} v={p.days} l={t({ uk: 'днів поспіль', en: 'day streak' })} />
          <Mini icon="flash" color={c.gold} v={p.bestStreak} l={t({ uk: 'краща серія', en: 'best combo' })} />
        </View>
      </View>

      <Card>
        <H style={{ marginBottom: 10 }}>{t({ uk: 'Пробні атестації', en: 'Mock gradings' })}</H>
        {exams.length ? (
          <>
            <View style={st.chart}>
              <View style={[st.passLine, { bottom: `${PASS_PCT}%` }]} />
              {exams.map((e, i) => (
                <View key={i} style={st.col}>
                  <View style={[st.colBar, { height: `${Math.max(4, e.pct)}%`, backgroundColor: e.pct >= PASS_PCT ? c.ok : c.red }]}>
                    <Text style={st.colV}>{e.pct}</Text>
                  </View>
                </View>
              ))}
            </View>
            <P small mute style={{ marginTop: 8 }}>
              {t({ uk: 'Пунктир — прохідний бал', en: 'Dashed line — pass mark' })} {PASS_PCT}% · {t({ uk: 'остання', en: 'last' })}: {exams[exams.length - 1].date}, {gupLabel(exams[exams.length - 1].gup, t)}
            </P>
          </>
        ) : <P mute>{t({ uk: 'Пройдіть пробну атестацію у вкладці «Тести», і тут зʼявиться графік.', en: 'Take a mock grading in the Quiz tab to see your chart here.' })}</P>}
      </Card>

      <Card>
        <H style={{ marginBottom: 4 }}>{t({ uk: 'Теми', en: 'Topics' })}</H>
        {cats.length ? <P small mute style={{ marginBottom: 6 }}>{t({ uk: 'Спочатку найслабші', en: 'Weakest first' })}</P> : null}
        {cats.map((k) => {
          const [ok, n] = p.cat[k], pc = ok / n;
          return (
            <View key={k} style={st.row}>
              <Icon name={(CAT_ICON[k] ?? 'help') as IconName} size={18} color={c.mute} />
              <Text style={st.rowT} numberOfLines={1}>{t(CATEGORIES[k])}</Text>
              <View style={{ flex: 1 }}><ProgressBar value={pc} height={6} color={pc >= PASS_PCT / 100 ? c.ok : c.red} /></View>
              <Text style={st.rowV}>{Math.round(pc * 100)}%</Text>
            </View>
          );
        })}
        {!cats.length && <P mute>{t({ uk: 'Пройдіть перший тест, і тут зʼявиться статистика за темами.', en: 'Take your first quiz to see stats by topic.' })}</P>}
      </Card>

      <Button kind="secondary" icon={armed ? 'warning' : 'trash-outline'}
        label={armed ? t({ uk: 'Натисніть ще раз для підтвердження', en: 'Tap again to confirm' }) : t({ uk: 'Скинути прогрес', en: 'Reset progress' })}
        onPress={async () => { if (!armed) { setArmed(true); return; } await resetProgress(); setP(await loadProgress()); setArmed(false); }} />
      <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Прогрес зберігається лише на цьому пристрої.', en: 'Progress is stored on this device only.' })}</P>
    </Screen>
  );
}

function Mini({ icon, color, v, l }: { icon: IconName; color: string; v: number; l: string }) {
  const st = useStyles(mk);
  return (
    <Card style={{ flex: 1, justifyContent: 'center', gap: 2, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={20} color={color} />
        <Text style={st.miniV}>{v}</Text>
      </View>
      <P small mute>{l}</P>
    </Card>
  );
}

const mk = (c: Palette) => StyleSheet.create({
  levelCard: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  levelBadge: { width: 68, height: 68, borderRadius: 34, backgroundColor: c.goldSoft, borderWidth: 3, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' },
  levelN: { fontFamily: F.display, fontSize: 30, color: c.ink },
  ringV: { fontFamily: F.display, fontSize: 30, color: c.ink },
  miniV: { fontFamily: F.display, fontSize: 26, color: c.ink },
  chart: { height: 130, marginTop: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  passLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.mute },
  col: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  colV: { position: 'absolute', top: -16, left: -10, right: -10, textAlign: 'center', fontFamily: F.semi, fontSize: 11, color: c.mute },
  colBar: { width: '100%', maxWidth: 28, borderRadius: R.sm / 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rowT: { width: 110, fontFamily: F.medium, fontSize: 14, color: c.ink },
  rowV: { width: 42, textAlign: 'right', fontFamily: F.semi, fontSize: 14, color: c.ink },
});
