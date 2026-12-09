import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import type { Lang } from '../content/types';
import { dayKey, type Progress } from './progress';
import { supabase } from './supabase';

/**
 * Notifications:
 *  • local streak reminders (work everywhere, including Expo Go);
 *  • push for friends' events (duel challenge, duel result, new follower) — needs a development
 *    or App Store build and an EAS project id; in Expo Go registration is skipped silently.
 */

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const REMINDER_HOUR = 19;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function channel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'ТКД', importance: Notifications.AndroidImportance.HIGH });
  }
}

/** Ask once (after the first finished quiz), never in the middle of a question. */
export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await channel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}
const granted = async () => Platform.OS !== 'web' && (await Notifications.getPermissionsAsync()).granted;

const TEXT = {
  uk: {
    keep: (d: number) => ({ title: `Не втрать серію: ${d} ${d === 1 ? 'день' : d < 5 ? 'дні' : 'днів'} 🔥`, body: 'Одна відповідь — і серія триває. 2 хвилини теорії?' }),
    back: { title: 'Час для теорії 🥋', body: 'Розумні 10 питань — і ти ближче до наступного поясу.' },
  },
  en: {
    keep: (d: number) => ({ title: `Keep your ${d}-day streak 🔥`, body: 'One answer keeps it going. 2 minutes of theory?' }),
    back: { title: 'Theory time 🥋', body: 'Smart 10 questions bring you closer to your next belt.' },
  },
};

/** Re-plan the next three evening reminders; today's is skipped once you have practised. */
export async function planReminders(p: Progress, lang: Lang, enabled: boolean) {
  if (Platform.OS === 'web') return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.content.data?.kind === 'streak').map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!enabled || !(await granted())) return;
  const practisedToday = (p.log[dayKey()] ?? 0) > 0;
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const at = new Date(now); at.setDate(at.getDate() + i); at.setHours(REMINDER_HOUR, 0, 0, 0);
    if (at <= now || (i === 0 && practisedToday)) continue;
    // the streak is still alive at that moment only if the last practice was the day before
    const streak = i === 0 ? p.days : i === 1 && practisedToday ? p.days : 0;
    const t = streak > 0 ? TEXT[lang].keep(streak) : TEXT[lang].back;
    await Notifications.scheduleNotificationAsync({
      content: { title: t.title, body: t.body, data: { kind: 'streak', type: 'streak' }, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'default' },
    });
  }
}

/** Store this phone's Expo push token for the signed-in user. */
export async function registerPush(lang: Lang) {
  if (!supabase || isExpoGo || !Device.isDevice || Platform.OS === 'web') return;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return;
  try {
    if (!(await granted())) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.rpc('register_push_token', { p_token: token, p_lang: lang });
  } catch { /* offline or not configured: try again next launch */ }
}

/** Open the right screen when a notification is tapped. */
export function openFromNotification(data: Record<string, unknown> | undefined) {
  if (!data) return;
  if (data.type === 'duel' && typeof data.duel === 'string') router.push({ pathname: '/quiz', params: { start: 'duel', duel: data.duel, n: String(Date.now()) } });
  else if (data.type === 'duel_result') router.push('/league');
  else if (data.type === 'follow' && typeof data.username === 'string') router.push({ pathname: '/u/[username]', params: { username: data.username } });
  else if (data.type === 'streak') router.push({ pathname: '/quiz', params: { start: 'smart', n: String(Date.now()) } });
}
/** Handle taps, including the one that launched the app. Returns a cleanup function. */
export function listenTaps(): () => void {
  if (Platform.OS === 'web') return () => {};
  const seen = new Set<string>();
  const handle = (r: Notifications.NotificationResponse | null) => {
    if (!r || seen.has(r.notification.request.identifier)) return;
    seen.add(r.notification.request.identifier);
    setTimeout(() => openFromNotification(r.notification.request.content.data as Record<string, unknown>), 300);
  };
  try { handle(Notifications.getLastNotificationResponse()); } catch { /* not supported here */ }
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
