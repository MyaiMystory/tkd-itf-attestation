import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar, PersonRow, ShareSheet, Spinner } from '../../components/social';
import { Button, Card, Eyebrow, H, Icon, P, Press, Screen, Segmented, gupLabel } from '../../components/ui';
import { useSettings } from '../../lib/settings';
import { daysLeftInWeek, duelState, leaderboard, myDuels, profilesByIds, useSocial, type Duel, type LeagueRow, type Profile, type Scope } from '../../lib/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../../lib/theme';

/** Weekly XP league with friends / club / everyone, plus friend duels. */
export default function League() {
  const { t } = useSettings();
  const { enabled, ready, session, me } = useSocial();
  if (!enabled || !ready || !session || !me) {
    return (
      <Screen title={t({ uk: 'Ліга', en: 'League' })} subtitle={t({ uk: 'Змагайтесь з друзями щотижня', en: 'Compete with friends every week' })}>
        {!ready ? <Spinner /> : <Welcome state={!enabled ? 'off' : !session ? 'out' : 'noProfile'} />}
      </Screen>
    );
  }
  return <Board me={me} />;
}

/** Signed-out hero: what the league is, with a sample podium. */
function Welcome({ state }: { state: 'off' | 'out' | 'noProfile' }) {
  const { t } = useSettings();
  const st = useStyles(mk);
  const sample = [
    { n: 'Олена', b: 6, xp: 420 }, { n: 'Андрій', b: 8, xp: 610 }, { n: 'Софія', b: 4, xp: 380 },
  ];
  return (
    <>
      <LinearGradient colors={['#2B5CFF', '#7B2BFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.welcome}>
        <View style={st.podiumMini}>
          {sample.map((s, i) => (
            <View key={i} style={{ alignItems: 'center', gap: 6, marginTop: i === 1 ? 0 : 22 }}>
              <Avatar name={s.n} size={i === 1 ? 64 : 52} belt={s.b} />
              <Text style={st.wXp}>{s.xp} XP</Text>
            </View>
          ))}
        </View>
        <Text style={st.wT}>{t({ uk: 'Тижнева ліга', en: 'Weekly league' })}</Text>
        <Text style={st.wS}>{t({ uk: 'Відповідайте на питання, заробляйте XP і обганяйте друзів та одноклубників. Щопонеділка — новий тиждень.', en: 'Answer questions, earn XP and overtake friends and clubmates. New week every Monday.' })}</Text>
      </LinearGradient>
      <View style={{ gap: 10 }}>
        <Feature icon="people" text={t({ uk: 'Знаходьте друзів за іменем або @ніком', en: 'Find friends by name or @username' })} />
        <Feature icon="flash" text={t({ uk: 'Дуелі: ті самі питання — хто більше?', en: 'Duels: same questions — who scores more?' })} />
        <Feature icon="share-social" text={t({ uk: 'Діліться результатами картинкою', en: 'Share your results as an image' })} />
        <Feature icon="camera" text={t({ uk: 'Ваше фото і пояс у профілі', en: 'Your photo and belt on your profile' })} />
      </View>
      {state === 'off' ? (
        <Card><P small mute>{t({ uk: 'Сервер для акаунтів ще не підключено (Supabase). Інструкція — у README, розділ «Друзі та ліга».', en: 'The account server (Supabase) is not connected yet. See README → "Friends and leagues".' })}</P></Card>
      ) : (
        <Button icon={state === 'out' ? 'person-add' : 'create'} label={state === 'out' ? t({ uk: 'Створити профіль', en: 'Create profile' }) : t({ uk: 'Завершити профіль', en: 'Finish your profile' })}
          onPress={() => router.push(state === 'out' ? '/auth' : '/profile-edit')} />
      )}
    </>
  );
}

function Feature({ icon, text }: { icon: 'people' | 'flash' | 'share-social' | 'camera'; text: string }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  return (
    <View style={st.feat}>
      <View style={st.featIc}><Icon name={icon} size={20} color={c.blue} /></View>
      <Text style={st.featT}>{text}</Text>
    </View>
  );
}

function Board({ me }: { me: Profile }) {
  const { t, lang } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const [scope, setScope] = useState<Scope>('friends');
  const [rows, setRows] = useState<LeagueRow[] | null>(null);
  const [duels, setDuels] = useState<Duel[]>([]);
  const [people, setPeople] = useState<Record<string, Profile>>({});
  const [err, setErr] = useState<string | null>(null);
  const [invite, setInvite] = useState(false);

  useFocusEffect(useCallback(() => {
    let live = true;
    setErr(null);
    leaderboard(scope).then((r) => live && setRows(r)).catch((e) => live && setErr(e.message));
    myDuels(me.id).then(async (d) => {
      if (!live) return;
      setDuels(d);
      setPeople(await profilesByIds([...new Set(d.flatMap((x) => [x.challenger, x.opponent]))]));
    }).catch(() => {});
    return () => { live = false; };
  }, [scope, me.id]));

  const myRow = rows?.findIndex((r) => r.id === me.id) ?? -1;
  const left = daysLeftInWeek();
  const top = rows?.slice(0, 3) ?? [];
  const pending = duels.filter((d) => duelState(d, me.id) === 'mine');
  const waiting = duels.filter((d) => duelState(d, me.id) === 'theirs');
  const done = duels.filter((d) => duelState(d, me.id) === 'done').slice(0, 5);
  const daysWord = lang === 'uk' ? (left === 1 ? 'день' : left < 5 ? 'дні' : 'днів') : left === 1 ? 'day' : 'days';

  return (
    <Screen title={t({ uk: 'Ліга', en: 'League' })} subtitle={`${t({ uk: 'До кінця тижня', en: 'Week ends in' })} ${left} ${daysWord}`} trigger={scope}>
      <Segmented<Scope> value={scope} onChange={(s) => { setRows(null); setScope(s); }}
        options={[['friends', t({ uk: 'Друзі', en: 'Friends' })], ['club', t({ uk: 'Клуб', en: 'Club' })], ['global', t({ uk: 'Усі', en: 'Everyone' })]]} />

      {pending.length ? (
        <View style={{ gap: 10 }}>
          {pending.map((d) => {
            const o = people[d.challenger === me.id ? d.opponent : d.challenger];
            return (
              <Press key={d.id} onPress={() => router.push({ pathname: '/quiz', params: { start: 'duel', duel: d.id, n: String(Date.now()) } })} style={st.challenge}>
                <Avatar name={o?.display_name ?? '?'} url={o?.avatar_url} size={48} belt={o?.belt} seed={o?.username} />
                <View style={{ flex: 1 }}>
                  <Text style={st.chT}>{o?.display_name ?? '…'} {t({ uk: 'викликає вас!', en: 'challenges you!' })}</Text>
                  <Text style={st.chS}>{d.questions.length} {t({ uk: 'питань', en: 'questions' })}{(d.challenger === me.id ? d.opponent_score : d.challenger_score) !== null ? ` · ${t({ uk: 'суперник уже зіграв', en: 'opponent already played' })}` : ''}</Text>
                </View>
                <View style={st.chGo}><Icon name="flash" size={20} color={c.red} /></View>
              </Press>
            );
          })}
        </View>
      ) : null}

      {scope === 'club' && !me.club ? (
        <Card style={{ gap: 12 }}>
          <H size="m">{t({ uk: 'Вкажіть свій клуб', en: 'Add your club' })}</H>
          <P mute>{t({ uk: 'Усі, хто вкаже ту саму назву клубу, потраплять у спільну клубну лігу. Зручно для тренера й групи.', en: 'Everyone with the same club name joins one club league. Handy for a coach and their group.' })}</P>
          <Button kind="secondary" icon="create-outline" label={t({ uk: 'Редагувати профіль', en: 'Edit profile' })} onPress={() => router.push('/profile-edit')} />
        </Card>
      ) : err ? (
        <Card><P mute>{err}</P></Card>
      ) : !rows ? <Spinner /> : (
        <>
          {top.length >= 2 ? (
            <View style={st.podium}>
              {[1, 0, 2].map((i) => top[i] ? (
                <Press key={top[i].id} onPress={() => router.push({ pathname: '/u/[username]', params: { username: top[i].username } })} style={[st.pod, { marginTop: i === 0 ? 0 : 26 }]}>
                  <View>
                    <Avatar name={top[i].display_name} url={top[i].avatar_url} size={i === 0 ? 78 : 62} belt={top[i].belt} seed={top[i].username} />
                    <View style={[st.medal, { backgroundColor: [c.gold, '#A7A9B4', '#C77B3B'][i] }]}><Text style={st.medalT}>{i + 1}</Text></View>
                  </View>
                  <Text style={st.podN} numberOfLines={1}>{top[i].id === me.id ? t({ uk: 'Ви', en: 'You' }) : top[i].display_name.split(' ')[0]}</Text>
                  <Text style={st.podX}>{top[i].week_xp} XP</Text>
                </Press>
              ) : <View key={i} style={st.pod} />)}
            </View>
          ) : null}
          <Card style={{ padding: 8 }}>
            {rows.map((r, i) => (
              <PersonRow key={r.id} rank={i + 1} name={r.display_name} username={r.username} url={r.avatar_url} belt={r.belt}
                highlight={r.id === me.id} sub={`${gupLabel(r.belt, t)}${r.streak ? ` · 🔥 ${r.streak}` : ''}`}
                onPress={() => router.push({ pathname: '/u/[username]', params: { username: r.username } })}
                right={<Text style={st.xp}>{r.week_xp} XP</Text>} />
            ))}
            {rows.length <= 1 ? (
              <View style={{ padding: 12, gap: 6 }}>
                <H size="m">{scope === 'friends' ? t({ uk: 'Поки тут лише ви', en: "It's just you for now" }) : t({ uk: 'Ще ніхто не набрав XP цього тижня', en: 'Nobody has XP this week yet' })}</H>
                <P small mute>{t({ uk: 'Запросіть друзів з клубу — змагатись разом веселіше.', en: 'Invite friends from your club — it is more fun together.' })}</P>
              </View>
            ) : null}
          </Card>
          {myRow >= 0 && rows.length > 1 ? (
            <P small mute style={{ textAlign: 'center' }}>
              {myRow === 0 ? t({ uk: 'Ви лідер тижня! Тримайте темп 💪', en: 'You lead the week! Keep it up 💪' })
                : `${t({ uk: 'До', en: 'To reach' })} ${myRow}-${t({ uk: 'го місця', en: ' place' })}: ${rows[myRow - 1].week_xp - rows[myRow].week_xp + 1} XP`}
            </P>
          ) : null}
        </>
      )}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Press onPress={() => router.push('/friends')} style={[st.action, { backgroundColor: c.blue }]}>
          <Icon name="person-add" size={24} color="#fff" />
          <Text style={st.actionT}>{t({ uk: 'Знайти друзів', en: 'Find friends' })}</Text>
        </Press>
        <Press onPress={() => setInvite(true)} style={[st.action, { backgroundColor: c.gold }]}>
          <Icon name="paper-plane" size={24} color="#1A1300" />
          <Text style={[st.actionT, { color: '#1A1300' }]}>{t({ uk: 'Запросити', en: 'Invite' })}</Text>
        </Press>
      </View>

      {waiting.length || done.length ? (
        <>
          <H style={{ marginTop: 8 }}>{t({ uk: 'Дуелі', en: 'Duels' })}</H>
          <Card style={{ padding: 8 }}>
            {[...waiting, ...done].map((d) => {
              const mineIsCh = d.challenger === me.id;
              const o = people[mineIsCh ? d.opponent : d.challenger];
              const my = (mineIsCh ? d.challenger_score : d.opponent_score) ?? 0;
              const their = mineIsCh ? d.opponent_score : d.challenger_score;
              const res = their === null ? null : my > their ? 'win' : my < their ? 'loss' : 'draw';
              return (
                <PersonRow key={d.id} name={o?.display_name ?? '…'} username={o?.username ?? ''} url={o?.avatar_url} belt={o?.belt}
                  sub={res === null ? t({ uk: 'Чекаємо на суперника…', en: 'Waiting for opponent…' }) : `${my} : ${their}`}
                  onPress={o ? () => router.push({ pathname: '/u/[username]', params: { username: o.username } }) : undefined}
                  right={<Text style={[st.res, { color: res === 'win' ? c.ok : res === 'loss' ? c.red : c.mute }]}>
                    {res === 'win' ? t({ uk: 'Перемога', en: 'Win' }) : res === 'loss' ? t({ uk: 'Поразка', en: 'Loss' }) : res === 'draw' ? t({ uk: 'Нічия', en: 'Draw' }) : '⏳'}
                  </Text>} />
              );
            })}
          </Card>
        </>
      ) : (
        <Card style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={st.duelIc}><Icon name="flash" size={24} color={c.red} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <H size="m">{t({ uk: 'Викличте друга на дуель', en: 'Challenge a friend' })}</H>
            <P small mute>{t({ uk: 'Відкрийте профіль друга → «Дуель». Ті самі 10 питань, хто більше?', en: "Open a friend's profile → Duel. Same 10 questions — who scores more?" })}</P>
          </View>
        </Card>
      )}

      <ShareSheet open={invite} onClose={() => setInvite(false)}
        message={t({ uk: `Готуюсь до атестації з таеквон-до ITF у додатку «ТКД ITF Атестація». Змагаймося! Мій нік: @${me.username}`, en: `I'm preparing for my ITF Taekwon-do grading in the TKD ITF Grading app. Let's compete! My username: @${me.username}` })}
        data={{
          name: me.display_name, username: me.username, avatar: me.avatar_url, belt: me.belt,
          eyebrow: t({ uk: 'Цього тижня', en: 'This week' }), big: `${rows?.find((r) => r.id === me.id)?.week_xp ?? 0} XP`,
          bigSub: t({ uk: 'Приєднуйся до моєї ліги!', en: 'Join my league!' }),
          stats: [
            { icon: 'flash', v: String(me.xp), l: t({ uk: 'усього XP', en: 'total XP' }) },
            { icon: 'flame', v: String(me.streak), l: t({ uk: 'серія днів', en: 'day streak' }) },
            { icon: 'ribbon', v: me.best_exam !== null ? `${me.best_exam}%` : '—', l: t({ uk: 'кращий екзамен', en: 'best exam' }) },
          ],
        }} />
    </Screen>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  welcome: { borderRadius: R.xl, padding: 22, gap: 8, overflow: 'hidden' },
  podiumMini: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginBottom: 10 },
  wXp: { fontFamily: F.bold, fontSize: 12, color: '#fff' },
  wT: { fontFamily: F.display, fontSize: 30, color: '#fff', letterSpacing: -1 },
  wS: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: '#ffffffdd' },
  feat: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featIc: { width: 40, height: 40, borderRadius: 14, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' },
  featT: { flex: 1, fontFamily: F.semi, fontSize: 15, color: c.ink },
  podium: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 10, paddingVertical: 6 },
  pod: { flex: 1, alignItems: 'center', gap: 6 },
  medal: { position: 'absolute', bottom: -4, right: -4, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.bg },
  medalT: { fontFamily: F.display, fontSize: 12, color: '#1A1300' },
  podN: { fontFamily: F.semi, fontSize: 14, color: c.ink, marginTop: 4 },
  podX: { fontFamily: F.bold, fontSize: 13, color: c.mute },
  xp: { fontFamily: F.display, fontSize: 15, color: c.ink },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: R.lg, backgroundColor: c.redSoft },
  chT: { fontFamily: F.display, fontSize: 16, color: c.ink, letterSpacing: -0.3 },
  chS: { fontFamily: F.medium, fontSize: 13, color: c.mute },
  chGo: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
  action: { flex: 1, borderRadius: R.lg, padding: 16, gap: 10, minHeight: 100, justifyContent: 'space-between', ...shadow(c, dark, 0.6) },
  actionT: { fontFamily: F.display, fontSize: 17, color: '#fff', letterSpacing: -0.3 },
  res: { fontFamily: F.bold, fontSize: 14 },
  duelIc: { width: 52, height: 52, borderRadius: 18, backgroundColor: c.redSoft, alignItems: 'center', justifyContent: 'center' },
});
