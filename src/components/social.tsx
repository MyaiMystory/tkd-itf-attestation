import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, ScrollView, Share, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { GUPS } from '../content/reference';
import { useSettings } from '../lib/settings';
import { inviteLink } from '../lib/social';
import { F, R, shadow, useStyles, useTheme, type Palette } from '../lib/theme';
import { Belt, Button, Icon, Press, Sheet, gupLabel, type IconName } from './ui';

/* ───────── avatar ───────── */

const TINTS = ['#FF3B50', '#2B5CFF', '#12A150', '#F2A400', '#8B5CF6', '#0EA5E9', '#EC4899'];
const hash = (s: string) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; };
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

/** Round photo, or coloured initials; an optional ring in the colour of the belt. */
export function Avatar({ name, url, size = 48, belt, seed }: { name: string; url?: string | null; size?: number; belt?: number; seed?: string }) {
  const g = belt === undefined ? null : GUPS.find((x) => x.gup === belt);
  const ring = g ? Math.max(2, Math.round(size / 18)) : 0;
  const inner = size - ring * 2 - (ring ? 2 : 0);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: g?.color ?? 'transparent', borderWidth: g ? StyleSheet.hairlineWidth : 0, borderColor: '#0003' }}>
      {url ? (
        <Image source={{ uri: url }} style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: '#8884' }} accessibilityIgnoresInvertColors />
      ) : (
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: TINTS[hash(seed ?? name) % TINTS.length], alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.display, fontSize: inner * 0.38, color: '#fff', letterSpacing: -0.5 }}>{initials(name)}</Text>
        </View>
      )}
    </View>
  );
}

/* ───────── stack page chrome ───────── */

/** Pushed screen: back button + title, scrolling body. */
export function Page({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  const { c } = useTheme();
  const st = useStyles(mk);
  const insets = useSafeAreaInsets();
  const { t } = useSettings();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={st.top}>
        <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={st.back} accessibilityLabel={t({ uk: 'Назад', en: 'Back' })}>
          <Icon name="chevron-back" size={24} color={c.ink} />
        </Press>
        <Text style={st.title} numberOfLines={1}>{title}</Text>
        <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 16 }}>
        {children}
      </ScrollView>
    </View>
  );
}

export function Field({ label, hint, error, ...rest }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const st = useStyles(mk);
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput placeholderTextColor={c.mute} {...rest} style={[st.input, error ? { borderColor: c.red } : null, rest.style]} />
      {error ? <Text style={[st.hint, { color: c.red }]}>{error}</Text> : hint ? <Text style={st.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Spinner() {
  const { c } = useTheme();
  return <View style={{ padding: 30, alignItems: 'center' }}><ActivityIndicator color={c.red} /></View>;
}

/** Person row used in friends, search and league lists. */
export function PersonRow({ name, username, url, belt, right, sub, onPress, highlight, rank }: {
  name: string; username: string; url?: string | null; belt?: number; right?: ReactNode; sub?: string; onPress?: () => void; highlight?: boolean; rank?: number;
}) {
  const st = useStyles(mk);
  const { c } = useTheme();
  return (
    <Press haptic={!!onPress} disabled={!onPress} onPress={onPress} style={[st.row, highlight && { backgroundColor: c.blueSoft }]}>
      {rank !== undefined ? <Text style={[st.rank, rank <= 3 && { color: [c.gold, '#A7A9B4', '#C77B3B'][rank - 1] }]}>{rank}</Text> : null}
      <Avatar name={name} url={url} size={46} belt={belt} seed={username} />
      <View style={{ flex: 1 }}>
        <Text style={st.rowName} numberOfLines={1}>{name}</Text>
        <Text style={st.rowSub} numberOfLines={1}>{sub ?? `@${username}`}</Text>
      </View>
      {right}
    </Press>
  );
}

/* ───────── share card ───────── */

export interface ShareCardData {
  name: string; username?: string; avatar?: string | null; belt: number;
  eyebrow: string; big: string; bigSub: string;
  stats: { icon: IconName; v: string; l: string }[];
  stars?: number;
}

/** The image that gets shared: portrait card in the app's style. */
function ShareCard({ d }: { d: ShareCardData }) {
  const { t } = useSettings();
  return (
    <LinearGradient colors={['#1B1B22', '#050507']} style={sc.card}>
      <LinearGradient colors={['#FF4A5C', '#C3102B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={sc.glow} />
      <View style={sc.head}>
        <Avatar name={d.name} url={d.avatar} size={52} belt={d.belt} seed={d.username} />
        <View style={{ flex: 1 }}>
          <Text style={sc.name} numberOfLines={1}>{d.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Belt gup={d.belt} w={22} h={8} />
            <Text style={sc.sub}>{gupLabel(d.belt, t)}{d.username ? ` · @${d.username}` : ''}</Text>
          </View>
        </View>
      </View>
      <Text style={sc.eyebrow}>{d.eyebrow}</Text>
      <Text style={sc.big} adjustsFontSizeToFit numberOfLines={1}>{d.big}</Text>
      <Text style={sc.bigSub}>{d.bigSub}</Text>
      {d.stars !== undefined ? (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          {[0, 1, 2].map((i) => <Icon key={i} name="star" size={30} color={i < d.stars! ? '#FFD23F' : '#ffffff24'} />)}
        </View>
      ) : null}
      <View style={sc.stats}>
        {d.stats.map((s, i) => (
          <View key={i} style={sc.stat}>
            <Icon name={s.icon} size={18} color={['#FFD23F', '#FF3B50', '#32D56F'][i % 3]} />
            <Text style={sc.statV}>{s.v}</Text>
            <Text style={sc.statL} numberOfLines={1}>{s.l}</Text>
          </View>
        ))}
      </View>
      <View style={sc.foot}>
        <Icon name="ribbon" size={16} color="#FF3B50" />
        <Text style={sc.footT}>{t({ uk: 'ТКД ITF Атестація', en: 'TKD ITF Grading' })}</Text>
        <View style={{ flex: 1 }} />
        <Text style={sc.footT}>{t({ uk: 'Змагайся зі мною!', en: 'Beat my score!' })}</Text>
      </View>
    </LinearGradient>
  );
}

/** Preview of the share card + system share sheet (image on phones, text on web). */
export function ShareSheet({ open, onClose, data, message }: { open: boolean; onClose: () => void; data: ShareCardData; message: string }) {
  const { t } = useSettings();
  const ref = useRef<ViewInstance>(null);
  const [busy, setBusy] = useState(false);
  const fullMessage = data.username ? `${message}\n${t({ uk: 'Додай мене в друзі', en: 'Add me as a friend' })}: ${inviteLink(data.username)}` : message;
  const share = async () => {
    setBusy(true);
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: t({ uk: 'Поділитись результатом', en: 'Share result' }) });
      } else {
        await Share.share({ message: fullMessage });
      }
    } catch {
      await Share.share({ message: fullMessage }).catch(() => {});
    } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title={t({ uk: 'Поділитись', en: 'Share' })}>
      <View ref={ref} collapsable={false} style={{ alignSelf: 'center', marginVertical: 8 }}>
        <ShareCard d={data} />
      </View>
      <Button icon="share-outline" label={busy ? '…' : t({ uk: 'Поділитись картинкою', en: 'Share image' })} onPress={share} disabled={busy} />
      <Button kind="secondary" icon="chatbubble-ellipses-outline" label={t({ uk: 'Надіслати текстом', en: 'Send as text' })} onPress={() => Share.share({ message: fullMessage }).catch(() => {})} style={{ marginTop: 10 }} />
    </Sheet>
  );
}

const sc = StyleSheet.create({
  card: { width: 300, height: 375, borderRadius: 30, padding: 22, overflow: 'hidden', gap: 2 },
  glow: { position: 'absolute', width: 260, height: 260, borderRadius: 130, right: -110, top: -120, opacity: 0.55 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  name: { fontFamily: F.display, fontSize: 18, color: '#fff', letterSpacing: -0.4 },
  sub: { fontFamily: F.medium, fontSize: 12, color: '#ffffffaa' },
  eyebrow: { fontFamily: F.semi, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: '#ffffff99' },
  big: { fontFamily: F.display, fontSize: 64, lineHeight: 72, color: '#fff', letterSpacing: -3 },
  bigSub: { fontFamily: F.semi, fontSize: 15, color: '#ffffffcc' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 'auto' },
  stat: { flex: 1, backgroundColor: '#ffffff14', borderRadius: 16, padding: 10, gap: 2 },
  statV: { fontFamily: F.display, fontSize: 18, color: '#fff' },
  statL: { fontFamily: F.medium, fontSize: 11, color: '#ffffff99' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  footT: { fontFamily: F.semi, fontSize: 11, color: '#ffffffaa' },
});

const mk = (c: Palette, dark: boolean) => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 54 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, ...shadow(c, dark, 0.5) },
  title: { flex: 1, textAlign: 'center', fontFamily: F.display, fontSize: 18, color: c.ink, letterSpacing: -0.4 },
  label: { fontFamily: F.semi, fontSize: 13, color: c.mute, letterSpacing: 0.3 },
  input: { backgroundColor: c.card, borderRadius: R.md, paddingHorizontal: 16, minHeight: 54, fontFamily: F.medium, fontSize: 17, color: c.ink, borderWidth: 2, borderColor: 'transparent', ...shadow(c, dark, 0.4) },
  hint: { fontFamily: F.body, fontSize: 12.5, color: c.mute },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 10, borderRadius: R.md },
  rank: { width: 24, textAlign: 'center', fontFamily: F.display, fontSize: 16, color: c.mute },
  rowName: { fontFamily: F.semi, fontSize: 16, color: c.ink, letterSpacing: -0.2 },
  rowSub: { fontFamily: F.medium, fontSize: 13, color: c.mute },
});
