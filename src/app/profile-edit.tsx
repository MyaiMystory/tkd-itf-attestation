import * as ImagePicker from 'expo-image-picker';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, Field, Page, Spinner } from '../components/social';
import { Belt, Button, Icon, P, Press, gupLabel } from '../components/ui';
import { GUPS } from '../content/reference';
import { useSettings } from '../lib/settings';
import { deleteAccount, saveProfile, suggestUsername, takePendingInvite, uploadAvatar, useSocial, usernameFree, USERNAME_RE } from '../lib/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../lib/theme';

/** Create or edit your public profile: photo, name, @username, belt, club. */
export default function ProfileEdit() {
  const { t, gup, setGup } = useSettings();
  const { c } = useTheme();
  const st = useStyles(mk);
  const { session, me, refresh, signOut, ready } = useSocial();
  const params = useLocalSearchParams<{ name?: string }>();
  const creating = !me;
  const [name, setName] = useState(me?.display_name ?? params.name ?? '');
  const [username, setUsername] = useState(me?.username ?? '');
  const [touchedUser, setTouchedUser] = useState(!!me);
  const [belt, setBelt] = useState(me?.belt ?? gup);
  const [club, setClub] = useState(me?.club ?? '');
  const [photo, setPhoto] = useState<string | null>(me?.avatar_url ?? null);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [userErr, setUserErr] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const loaded = useRef(!!me);

  // the profile may arrive after the screen opened
  useEffect(() => {
    if (!me || loaded.current) return;
    loaded.current = true;
    setName(me.display_name); setUsername(me.username); setTouchedUser(true); setBelt(me.belt); setClub(me.club ?? ''); setPhoto(me.avatar_url);
  }, [me]);
  useEffect(() => { if (!touchedUser && name.trim()) setUsername(suggestUsername(name)); }, [name, touchedUser]);
  useEffect(() => {
    if (!session) return;
    setUserErr(null);
    if (!username) return;
    if (!USERNAME_RE.test(username)) { setUserErr(t({ uk: '3–20 символів: латиниця, цифри, _ або .', en: '3–20 characters: a–z, 0–9, _ or .' })); return; }
    const id = setTimeout(() => usernameFree(username, session.user.id).then((free) => !free && setUserErr(t({ uk: 'Це імʼя вже зайняте', en: 'This username is taken' }))).catch(() => {}), 400);
    return () => clearTimeout(id);
  }, [username, session, t]);

  if (!ready) return <Page title="…"><Spinner /></Page>;
  if (!session) return <Redirect href="/auth" />;

  const pick = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setErr(t({ uk: 'Дайте доступ до фото в налаштуваннях телефону', en: 'Allow photo access in your phone settings' })); return; }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
    const r = camera ? await ImagePicker.launchCameraAsync({ ...opts, cameraType: ImagePicker.CameraType.front }) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled && r.assets[0]) setLocalPhoto(r.assets[0].uri);
  };

  const submit = async () => {
    setErr(null);
    if (!name.trim()) { setErr(t({ uk: 'Вкажіть імʼя', en: 'Enter your name' })); return; }
    if (userErr || !USERNAME_RE.test(username)) { setUserErr(userErr ?? t({ uk: 'Оберіть імʼя користувача', en: 'Choose a username' })); return; }
    setBusy(true);
    try {
      const uid = session.user.id;
      let avatar = photo;
      if (creating) await saveProfile(uid, { username, display_name: name.trim(), belt, club: club.trim() || null }, true);
      if (localPhoto) avatar = await uploadAvatar(uid, localPhoto);
      await saveProfile(uid, { username, display_name: name.trim(), belt, club: club.trim() || null, avatar_url: avatar }, false);
      setGup(belt);
      await refresh();
      const invite = creating ? await takePendingInvite() : null;
      if (invite) router.replace({ pathname: '/u/[username]', params: { username: invite, invited: '1' } });
      else if (creating) router.replace('/friends');
      else router.back();
    } catch (x) {
      const m = (x as Error).message;
      if (m === 'username_taken') setUserErr(t({ uk: 'Це імʼя вже зайняте', en: 'This username is taken' }));
      else setErr(m);
    } finally { setBusy(false); }
  };

  return (
    <Page title={creating ? t({ uk: 'Ваш профіль', en: 'Your profile' }) : t({ uk: 'Редагувати профіль', en: 'Edit profile' })}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Press onPress={() => pick(false)} accessibilityLabel={t({ uk: 'Змінити фото', en: 'Change photo' })}>
          <Avatar name={name || '?'} url={localPhoto ?? photo} size={124} belt={belt} seed={username} />
          <View style={st.cam}><Icon name="camera" size={18} color="#fff" /></View>
        </Press>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Press onPress={() => pick(false)} style={st.pill}><Icon name="images-outline" size={16} color={c.ink} /><Text style={st.pillT}>{t({ uk: 'Галерея', en: 'Library' })}</Text></Press>
          <Press onPress={() => pick(true)} style={st.pill}><Icon name="camera-outline" size={16} color={c.ink} /><Text style={st.pillT}>{t({ uk: 'Селфі', en: 'Selfie' })}</Text></Press>
          {(localPhoto || photo) ? <Press onPress={() => { setLocalPhoto(null); setPhoto(null); }} style={st.pill}><Icon name="trash-outline" size={16} color={c.mute} /></Press> : null}
        </View>
      </View>

      <Field label={t({ uk: 'Імʼя', en: 'Name' })} value={name} onChangeText={setName} placeholder={t({ uk: 'Михайло Федоренко', en: 'Alex Kim' })} maxLength={40} autoComplete="name" />
      <Field label={t({ uk: 'Імʼя користувача', en: 'Username' })} value={username} onChangeText={(v) => { setTouchedUser(true); setUsername(v.toLowerCase().replace(/\s/g, '')); }}
        autoCapitalize="none" autoCorrect={false} maxLength={20} placeholder="mykhailo_f" error={userErr}
        hint={t({ uk: 'За ним вас знайдуть друзі: @', en: 'Friends find you by it: @' }) + (username || '…')} />
      <Field label={t({ uk: 'Клуб або місто', en: 'Club or city' })} value={club} onChangeText={setClub} maxLength={60} placeholder={t({ uk: 'напр. «Тигр», Київ', en: 'e.g. Tiger, Kyiv' })}
        hint={t({ uk: 'Однакова назва = спільна клубна ліга', en: 'Same name = shared club league' })} />

      <View style={{ gap: 8 }}>
        <Text style={st.label}>{t({ uk: 'Готуюсь до атестації на', en: 'Preparing for' })}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {GUPS.map((g) => (
            <Press key={g.gup} onPress={() => setBelt(g.gup)} style={[st.belt, belt === g.gup && st.beltOn]} accessibilityState={{ selected: belt === g.gup }}>
              <Belt gup={g.gup} w={40} h={12} />
              <Text style={st.beltT}>{gupLabel(g.gup, t)}</Text>
            </Press>
          ))}
        </ScrollView>
      </View>

      {err ? <P small style={{ color: c.red }}>{err}</P> : null}
      <Button label={busy ? '…' : creating ? t({ uk: 'Готово', en: 'Done' }) : t({ uk: 'Зберегти', en: 'Save' })} onPress={submit} disabled={busy} />

      {!creating ? (
        <View style={{ gap: 4, marginTop: 12 }}>
          <Button kind="secondary" icon="log-out-outline" label={t({ uk: 'Вийти з акаунта', en: 'Sign out' })} onPress={async () => { await signOut(); router.replace('/progress'); }} />
          <Button kind="ghost" icon={armed ? 'warning' : 'trash-outline'}
            label={armed ? t({ uk: 'Натисніть ще раз — акаунт буде видалено', en: 'Tap again — the account will be deleted' }) : t({ uk: 'Видалити акаунт', en: 'Delete account' })}
            onPress={async () => { if (!armed) { setArmed(true); return; } try { await deleteAccount(); await signOut(); router.replace('/progress'); } catch (x) { setErr((x as Error).message); } }} />
          <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Прогрес на цьому телефоні залишиться.', en: 'Progress on this phone stays.' })}</P>
        </View>
      ) : null}
    </Page>
  );
}

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  cam: { position: 'absolute', right: 2, bottom: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: c.bg },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.card, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 40, ...shadow(c, dark, 0.4) },
  pillT: { fontFamily: F.semi, fontSize: 14, color: c.ink },
  label: { fontFamily: F.semi, fontSize: 13, color: c.mute, letterSpacing: 0.3 },
  belt: { alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: c.card, borderWidth: 2, borderColor: 'transparent' },
  beltOn: { borderColor: c.red, backgroundColor: c.redSoft },
  beltT: { fontFamily: F.medium, fontSize: 13, color: c.ink },
});
