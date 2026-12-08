import * as Clipboard from 'expo-clipboard';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Field, Page, PersonRow, Spinner } from '../components/social';
import { Card, H, Icon, P, Press, Segmented, gupLabel } from '../components/ui';
import { useSettings } from '../lib/settings';
import { clubmates, follow, followers, following, followingIds, inviteLink, searchPeople, unfollow, useSocial, type Profile } from '../lib/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../lib/theme';

/** Find people, follow them, see who follows you, invite by link or QR. */
export default function Friends() {
  const { t } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const { me, ready } = useSocial();
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Profile[] | null>(null);
  const [tab, setTab] = useState<'following' | 'followers'>('following');
  const [list, setList] = useState<Profile[] | null>(null);
  const [club, setClub] = useState<Profile[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const reload = useCallback(() => {
    if (!me) return;
    followingIds(me.id).then(setMine).catch(() => {});
    (tab === 'following' ? following(me.id) : followers(me.id)).then(setList).catch(() => setList([]));
    if (me.club) clubmates(me.id, me.club).then(setClub).catch(() => {});
  }, [me, tab]);
  useFocusEffect(reload);

  useEffect(() => {
    if (!me) return;
    if (q.trim().length < 2) { setFound(null); return; }
    const id = setTimeout(() => searchPeople(q, me.id).then(setFound).catch(() => setFound([])), 300);
    return () => clearTimeout(id);
  }, [q, me]);

  if (!ready) return <Page title="…"><Spinner /></Page>;
  if (!me) return <Redirect href="/auth" />;

  const toggle = async (p: Profile) => {
    const on = mine.has(p.id);
    setMine((s) => { const n = new Set(s); if (on) n.delete(p.id); else n.add(p.id); return n; });
    try { if (on) await unfollow(me.id, p.id); else await follow(me.id, p.id); } catch { reload(); }
    if (tab === 'following') following(me.id).then(setList).catch(() => {});
  };
  const FollowBtn = ({ p }: { p: Profile }) => {
    const on = mine.has(p.id);
    return (
      <Press onPress={() => toggle(p)} style={[st.follow, on ? { backgroundColor: c.cardAlt } : { backgroundColor: c.blue }]} accessibilityLabel={on ? t({ uk: 'Відписатися', en: 'Unfollow' }) : t({ uk: 'Підписатися', en: 'Follow' })}>
        <Icon name={on ? 'checkmark' : 'person-add'} size={16} color={on ? c.ink : '#fff'} />
        <Text style={[st.followT, { color: on ? c.ink : '#fff' }]}>{on ? t({ uk: 'Друг', en: 'Friend' }) : t({ uk: 'Додати', en: 'Add' })}</Text>
      </Press>
    );
  };
  const row = (p: Profile) => (
    <PersonRow key={p.id} name={p.display_name} username={p.username} url={p.avatar_url} belt={p.belt}
      sub={`@${p.username} · ${gupLabel(p.belt, t)}`} right={<FollowBtn p={p} />}
      onPress={() => router.push({ pathname: '/u/[username]', params: { username: p.username } })} />
  );
  const link = inviteLink(me.username);
  const msg = t({ uk: `Приєднуйся до мене в «ТКД ITF Атестація» — готуймося до атестації разом! Мій нік: @${me.username}\n${link}`, en: `Join me in TKD ITF Grading — let's prepare for our grading together! My username: @${me.username}\n${link}` });

  return (
    <Page title={t({ uk: 'Друзі', en: 'Friends' })}>
      <Field label={t({ uk: 'Пошук', en: 'Search' })} value={q} onChangeText={setQ} placeholder={t({ uk: 'Імʼя або @нік', en: 'Name or @username' })} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
      {found ? (
        <Card style={{ padding: 8 }}>
          {found.length ? found.map(row) : <P mute style={{ padding: 12 }}>{t({ uk: 'Нікого не знайдено. Запросіть друга посиланням нижче.', en: 'Nobody found. Invite a friend with the link below.' })}</P>}
        </Card>
      ) : null}

      <View style={st.invite}>
        <View style={st.qr}><QRCode value={link} size={112} backgroundColor="#fff" color="#0A0A0E" /></View>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={st.invT}>{t({ uk: 'Запросіть друзів', en: 'Invite friends' })}</Text>
          <Text style={st.invS}>{t({ uk: 'Покажіть QR на тренуванні або надішліть посилання.', en: 'Show the QR at training or send the link.' })}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Press onPress={() => Share.share({ message: msg }).catch(() => {})} style={st.invBtn}><Icon name="share-outline" size={16} color="#fff" /><Text style={st.invBtnT}>{t({ uk: 'Надіслати', en: 'Send' })}</Text></Press>
            <Press onPress={async () => { await Clipboard.setStringAsync(msg); setCopied(true); setTimeout(() => setCopied(false), 1500); }} style={[st.invBtn, { backgroundColor: '#ffffff26' }]}>
              <Icon name={copied ? 'checkmark' : 'copy-outline'} size={16} color="#fff" />
            </Press>
          </View>
        </View>
      </View>

      {club.some((p) => !mine.has(p.id)) ? (
        <>
          <H style={{ marginTop: 6 }}>{t({ uk: 'З вашого клубу', en: 'From your club' })}</H>
          <Card style={{ padding: 8 }}>{club.filter((p) => !mine.has(p.id)).slice(0, 8).map(row)}
          </Card>
        </>
      ) : null}

      <Segmented value={tab} onChange={(v) => { setList(null); setTab(v); }} options={[['following', t({ uk: 'Мої друзі', en: 'Following' })], ['followers', t({ uk: 'Підписники', en: 'Followers' })]]} />
      {!list ? <Spinner /> : (
        <Card style={{ padding: 8 }}>
          {list.length ? list.map(row) : (
            <P mute style={{ padding: 12 }}>{tab === 'following'
              ? t({ uk: 'Ви ще ні на кого не підписані. Знайдіть друзів через пошук або запросіть їх.', en: "You don't follow anyone yet. Search for friends or invite them." })
              : t({ uk: 'Поки ніхто не підписався. Поділіться своїм ніком!', en: 'No followers yet. Share your username!' })}</P>
          )}
        </Card>
      )}
    </Page>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  follow: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: R.pill, paddingHorizontal: 12, minHeight: 36 },
  followT: { fontFamily: F.bold, fontSize: 13 },
  invite: { flexDirection: 'row', gap: 16, alignItems: 'center', backgroundColor: dark ? c.card : '#111116', borderRadius: R.lg, padding: 16, ...shadow(c, dark) },
  qr: { padding: 8, backgroundColor: '#fff', borderRadius: 16 },
  invT: { fontFamily: F.display, fontSize: 19, color: '#fff', letterSpacing: -0.4 },
  invS: { fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: '#ffffffaa' },
  invBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.red, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 38 },
  invBtnT: { fontFamily: F.bold, fontSize: 14, color: '#fff' },
});
