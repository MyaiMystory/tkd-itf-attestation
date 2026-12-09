import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar, Page, Spinner } from '../../components/social';
import { Belt, Button, Card, H, Icon, P, gupLabel, type IconName } from '../../components/ui';
import { levelOf, rankOf } from '../../lib/progress';
import { poolFor, shuffle } from '../../lib/quiz';
import { useSettings } from '../../lib/settings';
import { createDuel, follow, followingIds, profileByUsername, unfollow, useSocial, type Profile } from '../../lib/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

/** Someone's public profile: stats side by side with yours, follow, challenge to a duel. */
export default function UserPage() {
  const { username, invited } = useLocalSearchParams<{ username: string; invited?: string }>();
  const { t } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const { me, ready, session } = useSocial();
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    profileByUsername(username).then(setP).catch(() => setP(null));
    followingIds(me.id).then((s) => p && setOn(s.has(p.id))).catch(() => {});
  }, [username, me, p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <Page title="…"><Spinner /></Page>;
  if (!session || !me) return <Redirect href={{ pathname: '/invite/[code]', params: { code: username } }} />;
  if (p === undefined) return <Page title={`@${username}`}><Spinner /></Page>;
  if (p === null) return <Page title={`@${username}`}><P mute>{t({ uk: 'Користувача не знайдено.', en: 'User not found.' })}</P></Page>;
  const self = p.id === me.id;

  const toggle = async () => {
    setOn(!on);
    try { if (on) await unfollow(me.id, p.id); else await follow(me.id, p.id); } catch (x) { setOn(on); setErr((x as Error).message); }
  };
  const duel = async () => {
    setBusy(true); setErr(null);
    try {
      // questions both players should know: the pool of the less advanced belt
      const ids = shuffle(poolFor(Math.max(me.belt, p.belt))).slice(0, 10).map((q) => q.id);
      if (!on) { await follow(me.id, p.id); setOn(true); }
      const d = await createDuel(p.id, ids);
      router.push({ pathname: '/quiz', params: { start: 'duel', duel: d.id, n: String(Date.now()) } });
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  const lv = levelOf(p.xp);
  const rows: { icon: IconName; color: string; l: string; a: string; b: string; win: number }[] = [
    { icon: 'flash', color: c.gold, l: 'XP', a: String(me.xp), b: String(p.xp), win: Math.sign(me.xp - p.xp) },
    { icon: 'flame', color: c.red, l: t({ uk: 'Днів поспіль', en: 'Day streak' }), a: String(me.streak), b: String(p.streak), win: Math.sign(me.streak - p.streak) },
    { icon: 'ribbon', color: c.ok, l: t({ uk: 'Кращий екзамен', en: 'Best exam' }), a: me.best_exam !== null ? `${me.best_exam}%` : '—', b: p.best_exam !== null ? `${p.best_exam}%` : '—', win: Math.sign((me.best_exam ?? -1) - (p.best_exam ?? -1)) },
    { icon: 'checkmark-done', color: c.blue, l: t({ uk: 'Відповідей', en: 'Answers' }), a: String(me.answered), b: String(p.answered), win: Math.sign(me.answered - p.answered) },
  ];

  return (
    <Page title={`@${p.username}`} right={self ? <Button kind="ghost" label={t({ uk: 'Змінити', en: 'Edit' })} onPress={() => router.push('/profile-edit')} style={{ minHeight: 40, paddingHorizontal: 8 }} /> : undefined}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={p.display_name} url={p.avatar_url} size={120} belt={p.belt} seed={p.username} />
        <Text style={st.name}>{p.display_name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Belt gup={p.belt} w={28} h={10} />
          <P mute>{gupLabel(p.belt, t)} · {t({ uk: 'рівень', en: 'level' })} {lv.level} · {t(rankOf(lv.level))}</P>
        </View>
        {p.club ? <View style={st.club}><Icon name="home-outline" size={14} color={c.mute} /><P small mute>{p.club}</P></View> : null}
      </View>

      {invited && !self && !on ? (
        <Card style={{ backgroundColor: c.blueSoft, gap: 6 }}>
          <H size="m">{t({ uk: `${p.display_name.split(' ')[0]} запрошує вас!`, en: `${p.display_name.split(' ')[0]} invited you!` })}</H>
          <P small>{t({ uk: 'Додайте в друзі, щоб змагатися в одній лізі.', en: 'Add them as a friend to compete in one league.' })}</P>
        </Card>
      ) : null}

      {!self ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button style={{ flex: 1 }} kind="secondary" icon={on ? 'checkmark' : 'person-add'} label={on ? t({ uk: 'У друзях', en: 'Following' }) : t({ uk: 'Додати', en: 'Follow' })} onPress={toggle} />
          <Button style={{ flex: 1 }} icon="flash" label={busy ? '…' : t({ uk: 'Дуель', en: 'Duel' })} onPress={duel} disabled={busy} />
        </View>
      ) : null}
      {err ? <P small style={{ color: c.red }}>{err}</P> : null}

      <Card style={{ gap: 4 }}>
        {!self ? (
          <View style={st.vsHead}>
            <Avatar name={me.display_name} url={me.avatar_url} size={34} seed={me.username} />
            <Text style={st.vs}>VS</Text>
            <Avatar name={p.display_name} url={p.avatar_url} size={34} seed={p.username} />
          </View>
        ) : null}
        {rows.map((r) => (
          <View key={r.l} style={st.vsRow}>
            {!self ? <Text style={[st.vsV, { textAlign: 'left' }, r.win > 0 && { color: c.ok }]}>{r.a}</Text> : null}
            <View style={st.vsMid}><Icon name={r.icon} size={16} color={r.color} /><Text style={st.vsL}>{r.l}</Text></View>
            <Text style={[st.vsV, { textAlign: 'right' }, !self && r.win < 0 && { color: c.ok }]}>{r.b}</Text>
          </View>
        ))}
      </Card>
    </Page>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  name: { fontFamily: F.display, fontSize: 28, color: c.ink, letterSpacing: -0.8, marginTop: 6 },
  club: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6, ...shadow(c, dark, 0.4) },
  vsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingBottom: 6 },
  vs: { fontFamily: F.display, fontSize: 16, color: c.red, letterSpacing: 1 },
  vsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  vsV: { flex: 1, fontFamily: F.display, fontSize: 18, color: c.ink },
  vsMid: { flex: 1.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  vsL: { fontFamily: F.medium, fontSize: 13, color: c.mute },
});
