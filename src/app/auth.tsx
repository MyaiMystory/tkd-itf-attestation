import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Field, Page } from '../components/social';
import { Button, Icon, P, Segmented } from '../components/ui';
import { useSettings } from '../lib/settings';
import { supabase } from '../lib/supabase';
import { F, R, useStyles, useTheme, type Palette } from '../lib/theme';

/** Sign up / sign in with email + password, or with Apple on iPhone. */
export default function Auth() {
  const { t } = useSettings();
  const { c, dark } = useTheme();
  const st = useStyles(mk);
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [apple, setApple] = useState(false);
  useEffect(() => { if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setApple).catch(() => {}); }, []);

  const done = (name?: string) => router.replace({ pathname: '/profile-edit', params: name ? { name } : {} });

  const submit = async () => {
    if (!supabase) return;
    setErr(null); setInfo(null);
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) { setErr(t({ uk: 'Перевірте email', en: 'Check your email' })); return; }
    if (pass.length < 6) { setErr(t({ uk: 'Пароль — щонайменше 6 символів', en: 'Password must be at least 6 characters' })); return; }
    setBusy(true);
    try {
      if (mode === 'up') {
        const { data, error } = await supabase.auth.signUp({ email: e, password: pass });
        if (error) throw error;
        if (!data.session) { setInfo(t({ uk: 'Ми надіслали лист для підтвердження. Відкрийте його, а потім увійдіть тут.', en: 'We sent you a confirmation email. Open it, then sign in here.' })); setMode('in'); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: e, password: pass });
        if (error) throw error;
      }
      done();
    } catch (x) {
      const m = (x as Error).message ?? '';
      setErr(/already registered/i.test(m) ? t({ uk: 'Цей email уже зареєстровано — увійдіть.', en: 'This email is already registered — sign in.' })
        : /invalid login/i.test(m) ? t({ uk: 'Неправильний email або пароль', en: 'Wrong email or password' })
        : /not confirmed/i.test(m) ? t({ uk: 'Спершу підтвердіть email (лист у пошті).', en: 'Confirm your email first (check your inbox).' })
        : m);
    } finally { setBusy(false); }
  };

  const withApple = async () => {
    if (!supabase) return;
    setErr(null);
    try {
      const cred = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL] });
      if (!cred.identityToken) throw new Error('No identity token');
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
      if (error) throw error;
      done([cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ') || undefined);
    } catch (x) {
      if ((x as { code?: string }).code === 'ERR_REQUEST_CANCELED') return;
      setErr((x as Error).message);
    }
  };

  if (!supabase) {
    return (
      <Page title={t({ uk: 'Акаунт', en: 'Account' })}>
        <P>{t({ uk: 'Акаунти ще не підключені: потрібен сервер Supabase. Інструкція — у README, розділ «Друзі та ліга».', en: 'Accounts are not connected yet: a Supabase server is needed. See README → "Friends and leagues".' })}</P>
      </Page>
    );
  }
  return (
    <Page title={mode === 'up' ? t({ uk: 'Реєстрація', en: 'Sign up' }) : t({ uk: 'Вхід', en: 'Sign in' })}>
      <View style={st.hero}>
        <View style={st.heroIc}><Icon name="people" size={34} color="#fff" /></View>
        <Text style={st.heroT}>{t({ uk: 'Тренуйся разом з друзями', en: 'Train with your friends' })}</Text>
        <P mute style={{ textAlign: 'center' }}>{t({ uk: 'Тижнева ліга, дуелі на питаннях атестації і твій прогрес на всіх пристроях.', en: 'Weekly league, duels on grading questions and your progress on every device.' })}</P>
      </View>
      <Segmented value={mode} onChange={(m) => { setMode(m); setErr(null); }} options={[['up', t({ uk: 'Новий акаунт', en: 'New account' })], ['in', t({ uk: 'Уже маю', en: 'I have one' })]]} />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="name@example.com" />
      <Field label={t({ uk: 'Пароль', en: 'Password' })} value={pass} onChangeText={setPass} secureTextEntry autoComplete={mode === 'up' ? 'new-password' : 'current-password'} textContentType={mode === 'up' ? 'newPassword' : 'password'} placeholder="••••••" error={err} onSubmitEditing={submit} />
      {info ? <View style={[st.note, { backgroundColor: c.okSoft }]}><Icon name="mail" size={18} color={c.ok} /><P small style={{ flex: 1 }}>{info}</P></View> : null}
      <Button label={busy ? '…' : mode === 'up' ? t({ uk: 'Створити акаунт', en: 'Create account' }) : t({ uk: 'Увійти', en: 'Sign in' })} onPress={submit} disabled={busy} />
      {apple ? (
        <>
          <Text style={st.or}>{t({ uk: 'або', en: 'or' })}</Text>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={R.pill} style={{ height: 56 }} onPress={withApple}
          />
        </>
      ) : null}
      <P small mute style={{ textAlign: 'center' }}>{t({ uk: 'Ваше імʼя, фото, пояс і XP бачитимуть інші учасники. Акаунт можна видалити в профілі.', en: 'Other members will see your name, photo, belt and XP. You can delete your account in your profile.' })}</P>
    </Page>
  );
}

const mk = (c: Palette) => StyleSheet.create({
  hero: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  heroIc: { width: 72, height: 72, borderRadius: 26, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] },
  heroT: { fontFamily: F.display, fontSize: 26, lineHeight: 32, color: c.ink, letterSpacing: -0.8, textAlign: 'center' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: R.md },
  or: { textAlign: 'center', fontFamily: F.medium, color: c.mute },
});
