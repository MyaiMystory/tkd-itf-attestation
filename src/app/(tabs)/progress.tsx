import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Eyebrow, H, Icon, P, Press, ProgressBar, Ring, Screen, gupLabel, type IconName } from '../../components/ui';
import { CATEGORIES } from '../../content/reference';
import { badges, DAILY_GOAL, levelOf, loadProgress, rankOf, resetProgress, week, type Progress } from '../../lib/progress';
import { CAT_ICON, PASS_PCT } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { useSocial } from '../../lib/social';
import { Avatar, ShareSheet } from '../../components/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

export default function ProgressScreen() {
  const { t, lang } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [p, setP] = useState<Progress | null>(null);
  const [armed, setArmed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { enabled, me, session } = useSocial();
  const { gup } = useSettings();
  useFocusEffect(useCallback(() => { loadProgress().then(setP); setArmed(false); }, []));
  if (!p) return null;
  const tot = Object.values(p.cat).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
  const acc = tot[1] ? tot[0] / tot[1] : 0;
  const lv = levelOf(p.xp);
  const exams = p.exams.slice(-10);
  const cats = Object.keys(CATEGORIES).filter((k) => p.cat[k]).sort((a, b) => p.cat[a][0] / p.cat[a][1] - p.cat[b][0] / p.cat[b][1]);

  const days = week(p);
  const max = Math.max(DAILY_GOAL, ...days.map((d) => d.xp));
  const wd = lang === 'uk' ? ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const bs = badges(p);

  return (
    <Screen title={t({ uk: 'Профіль', en: 'Profile' })} subtitle={t({ uk: 'Ваш шлях до наступного поясу', en: 'Your road to the next belt' })}>
      {me ? (
        <View style={st.me}>
          <Press onPress={() => router.push('/profile-edit')} accessibilityLabel={t({ uk: 'Редагувати профіль', en: 'Edit profile' })}>
            <Avatar name={me.display_name} url={me.avatar_url} size={72} belt={me.belt} seed={me.username} />
            <View style={st.meEdit}><Icon name="pencil" size={12} color="#fff" /></View>
          </Press>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={st.meName} numberOfLines={1}>{me.display_name}</Text>
            <Text style={st.meSub} numberOfLines={1}>@{me.username}{me.club ? ` · ${me.club}` : ''}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Press onPress={() => router.push('/friends')} style={st.mePill}><Icon name="people" size={15} color={c.ink} /><Text style={st.mePillT}>{t({ uk: 'Друзі', en: 'Friends' })}</Text></Press>
              <Press onPress={() => setSharing(true)} style={st.mePill}><Icon name="share-social" size={15} color={c.ink} /><Text style={st.mePillT}>{t({ uk: 'Поділитись', en: 'Share' })}</Text></Press>
            </View>
          </View>
        </View>
      ) : enabled ? (
        <Press onPress={() => router.push(session ? '/profile-edit' : '/auth')} style={st.join}>
          <View style={st.joinIc}><Icon name="person-add" size={24} color="#fff" /></View>
          <View style={{ flex: 1 }}>
            <Text style={st.meName}>{session ? t({ uk: 'Завершіть профіль', en: 'Finish your profile' }) : t({ uk: 'Створіть профіль', en: 'Create a profile' })}</Text>
            <Text style={st.meSub}>{t({ uk: 'Фото, друзі, тижнева ліга й дуелі', en: 'Photo, friends, weekly league and duels' })}</Text>
          </View>
          <Icon name="chevron-forward" size={20} color={c.mute} />
        </Press>
      ) : (
        <Button kind="secondary" icon="share-social" label={t({ uk: 'Поділитись прогресом', en: 'Share progress' })} onPress={() => setSharing(true)} />
      )}
      <ShareSheet open={sharing} onClose={() => setSharing(false)}
        message={t({ uk: `Мій прогрес у «ТКД ITF Атестація»: рівень ${lv.level}, ${p.xp} XP, ${p.days} днів поспіль. Приєднуйся!`, en: `My progress in TKD ITF Grading: level ${lv.level}, ${p.xp} XP, ${p.days}-day streak. Join me!` })}
        data={{
          name: me?.display_name ?? t({ uk: 'Таеквондист', en: 'Taekwon-do student' }), username: me?.username, avatar: me?.avatar_url, belt: me?.belt ?? gup,
          eyebrow: t(rankOf(lv.level)), big: `${t({ uk: 'Рівень', en: 'Level' })} ${lv.level}`, bigSub: `${p.xp} XP · ${Math.round(acc * 100)}% ${t({ uk: 'точність', en: 'accuracy' })}`,
          stats: [
            { icon: 'flame', v: String(p.days), l: t({ uk: 'серія днів', en: 'day streak' }) },
            { icon: 'ribbon', v: String(bs.filter((b) => b.done).length), l: t({ uk: 'досягнень', en: 'badges' }) },
            { icon: 'checkmark-done', v: String(p.answered), l: t({ uk: 'відповідей', en: 'answers' }) },
          ],
        }} />
      <View style={st.hero}>
        <Ring value={lv.frac} size={132} stroke={13} color={c.gold} track="#ffffff24">
          <Text style={st.heroN}>{lv.level}</Text>
          <Text style={st.heroL}>{t({ uk: 'рівень', en: 'level' })}</Text>
        </Ring>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={st.heroRank}>{t(rankOf(lv.level))}</Text>
          <Text style={st.heroXp}>{p.xp} XP</Text>
          <Text style={st.heroNext}>{lv.to - p.xp} XP {t({ uk: 'до рівня', en: 'to level' })} {lv.level + 1}</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Mini icon="flame" color={c.red} v={`${p.days}`} l={t({ uk: 'днів поспіль', en: 'day streak' })} />
        <Mini icon="checkmark-done" color={c.ok} v={`${Math.round(acc * 100)}%`} l={t({ uk: 'точність', en: 'accuracy' })} />
        <Mini icon="flash" color={c.gold} v={`${p.bestStreak}`} l={t({ uk: 'краща серія', en: 'best combo' })} />
      </View>

      <Card>
        <H style={{ marginBottom: 16 }}>{t({ uk: 'Цей тиждень', en: 'This week' })}</H>
        <View style={st.weekRow}>
          {days.map((d, i) => (
            <View key={i} style={st.weekCol}>
              <View style={st.weekTrack}>
                <View style={[st.weekBar, { height: `${Math.max(d.xp ? 12 : 0, (d.xp / max) * 100)}%`, backgroundColor: d.xp >= DAILY_GOAL ? c.gold : c.red }]} />
              </View>
              <Text style={[st.weekT, i === 6 && { color: c.ink, fontFamily: F.bold }]}>{wd[d.date.getDay()]}</Text>
            </View>
          ))}
        </View>
      </Card>

      <H style={{ marginTop: 10 }}>{t({ uk: 'Досягнення', en: 'Achievements' })}</H>
      <View style={st.badges}>
        {bs.map((b) => (
          <View key={b.id} style={[st.badge, !b.done && { opacity: 0.4 }]} accessibilityLabel={`${t(b.name)}. ${t(b.hint)}`}>
            <View style={[st.badgeIc, { backgroundColor: b.done ? c.gold : c.bg2 }]}>
              <Icon name={(b.done ? b.icon : 'lock-closed') as IconName} size={24} color={b.done ? '#1A1300' : c.mute} />
            </View>
            <Text style={st.badgeT} numberOfLines={2}>{t(b.name)}</Text>
          </View>
        ))}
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
            <P small mute style={{ marginTop: 10 }}>
              {t({ uk: 'Пунктир — прохідний бал', en: 'Dashed line — pass mark' })} {PASS_PCT}% · {t({ uk: 'остання', en: 'last' })}: {exams[exams.length - 1].date}, {gupLabel(exams[exams.length - 1].gup, t)}
            </P>
          </>
        ) : <P mute>{t({ uk: 'Пройдіть пробну атестацію у вкладці «Тести», і тут зʼявиться графік.', en: 'Take a mock grading in the Quiz tab to see your chart here.' })}</P>}
      </Card>

      <Card>
        <H style={{ marginBottom: 4 }}>{t({ uk: 'Теми', en: 'Topics' })}</H>
        {cats.length ? <P small mute style={{ marginBottom: 8 }}>{t({ uk: 'Спочатку найслабші', en: 'Weakest first' })}</P> : null}
        {cats.map((k) => {
          const [ok, n] = p.cat[k], pc = ok / n;
          return (
            <View key={k} style={st.row}>
              <View style={st.rowIc}><Icon name={(CAT_ICON[k] ?? 'help') as IconName} size={18} color={c.ink} /></View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={st.rowT} numberOfLines={1}>{t(CATEGORIES[k])}</Text>
                  <Text style={st.rowV}>{Math.round(pc * 100)}%</Text>
                </View>
                <ProgressBar value={pc} height={6} color={pc >= PASS_PCT / 100 ? c.ok : c.red} track={c.bg2} />
              </View>
            </View>
          );
        })}
        {!cats.length && <P mute>{t({ uk: 'Пройдіть перший тест, і тут зʼявиться статистика за темами.', en: 'Take your first quiz to see stats by topic.' })}</P>}
      </Card>

      <Button kind="ghost" icon={armed ? 'warning' : 'trash-outline'}
        label={armed ? t({ uk: 'Натисніть ще раз для підтвердження', en: 'Tap again to confirm' }) : t({ uk: 'Скинути прогрес', en: 'Reset progress' })}
        onPress={async () => { if (!armed) { setArmed(true); return; } await resetProgress(); setP(await loadProgress()); setArmed(false); }} />
      <P small mute style={{ textAlign: 'center' }}>{me ? t({ uk: 'XP і серія синхронізуються з лігою. Відповіді зберігаються на цьому пристрої.', en: 'XP and streak sync to the league. Answers are stored on this device.' }) : t({ uk: 'Прогрес зберігається лише на цьому пристрої.', en: 'Progress is stored on this device only.' })}</P>
    </Screen>
  );
}

function Mini({ icon, color, v, l }: { icon: IconName; color: string; v: string; l: string }) {
  const st = useStyles(mk);
  return (
    <View style={st.mini}>
      <Icon name={icon} size={22} color={color} />
      <Text style={st.miniV}>{v}</Text>
      <Text style={st.miniL} numberOfLines={1}>{l}</Text>
    </View>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.card, borderRadius: R.xl, padding: 16, ...shadow(c, dark, 0.6) },
  meName: { fontFamily: F.display, fontSize: 21, color: c.ink, letterSpacing: -0.6 },
  meSub: { fontFamily: F.medium, fontSize: 13.5, color: c.mute },
  meEdit: { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.card },
  mePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.cardAlt, borderRadius: R.pill, paddingHorizontal: 12, minHeight: 34 },
  mePillT: { fontFamily: F.semi, fontSize: 13, color: c.ink },
  join: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderRadius: R.lg, padding: 16, ...shadow(c, dark, 0.6) },
  joinIc: { width: 52, height: 52, borderRadius: 18, backgroundColor: c.blue, alignItems: 'center', justifyContent: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 20, backgroundColor: dark ? c.card : '#111116', borderRadius: R.xl, padding: 22 },
  heroN: { fontFamily: F.display, fontSize: 48, lineHeight: 52, color: '#fff', letterSpacing: -2 },
  heroL: { fontFamily: F.medium, fontSize: 12, color: '#ffffff99', marginTop: -4 },
  heroRank: { fontFamily: F.display, fontSize: 26, lineHeight: 30, color: '#fff', letterSpacing: -0.8 },
  heroXp: { fontFamily: F.bold, fontSize: 17, color: c.gold },
  heroNext: { fontFamily: F.medium, fontSize: 13, color: '#ffffff99' },
  mini: { flex: 1, backgroundColor: c.card, borderRadius: R.lg, padding: 16, gap: 4, ...shadow(c, dark, 0.6) },
  miniV: { fontFamily: F.display, fontSize: 26, color: c.ink, letterSpacing: -0.8 },
  miniL: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  weekRow: { flexDirection: 'row', gap: 8, height: 130 },
  weekCol: { flex: 1, alignItems: 'center', gap: 8 },
  weekTrack: { flex: 1, width: '100%', maxWidth: 30, borderRadius: 10, backgroundColor: c.bg2, justifyContent: 'flex-end', overflow: 'hidden' },
  weekBar: { width: '100%', borderRadius: 10 },
  weekT: { fontFamily: F.medium, fontSize: 12, color: c.mute },
  badges: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  badge: { width: '25%', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  badgeIc: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  badgeT: { fontFamily: F.medium, fontSize: 12, lineHeight: 15, color: c.ink, textAlign: 'center' },
  chart: { height: 130, marginTop: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  passLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.mute },
  col: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  colV: { position: 'absolute', top: -18, left: -10, right: -10, textAlign: 'center', fontFamily: F.semi, fontSize: 12, color: c.mute },
  colBar: { width: '100%', maxWidth: 30, borderRadius: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  rowIc: { width: 40, height: 40, borderRadius: 14, backgroundColor: c.cardAlt, alignItems: 'center', justifyContent: 'center' },
  rowT: { fontFamily: F.semi, fontSize: 15, color: c.ink },
  rowV: { fontFamily: F.bold, fontSize: 15, color: c.ink },
});
