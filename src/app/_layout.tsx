import { Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SettingsProvider, useSettings } from '../lib/settings';
import { listenTaps, planReminders, registerPush } from '../lib/notify';
import { loadProgress, onProgress } from '../lib/progress';
import { SocialProvider, useSocial } from '../lib/social';
import { ThemeProvider, useTheme } from '../lib/theme';

function Themed() {
  const { c, dark } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </View>
  );
}
/** Evening streak reminders, push registration and notification taps. */
function Notifications() {
  const { lang, reminders } = useSettings();
  const { me } = useSocial();
  useEffect(() => listenTaps(), []);
  useEffect(() => {
    loadProgress().then((p) => planReminders(p, lang, reminders)).catch(() => {});
    return onProgress((p) => { planReminders(p, lang, reminders).catch(() => {}); });
  }, [lang, reminders]);
  useEffect(() => { if (me) registerPush(lang); }, [me?.id, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function WithTheme() {
  const { theme } = useSettings();
  return <ThemeProvider mode={theme}><Themed /></ThemeProvider>;
}

export default function RootLayout() {
  const [loaded, err] = useFonts({ Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  if (!loaded && !err) return null;
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <SocialProvider>
          <WithTheme />
          <Notifications />
        </SocialProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
