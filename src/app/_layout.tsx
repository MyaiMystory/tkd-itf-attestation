import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Oswald_500Medium, Oswald_700Bold } from '@expo-google-fonts/oswald';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SettingsProvider, useSettings } from '../lib/settings';
import { ThemeProvider, useTheme } from '../lib/theme';

function Themed() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Every header is a dark gradient, so the status bar is always light. */}
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </View>
  );
}
function WithTheme() {
  const { theme } = useSettings();
  return <ThemeProvider mode={theme}><Themed /></ThemeProvider>;
}

export default function RootLayout() {
  const [loaded, err] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Oswald_500Medium, Oswald_700Bold });
  if (!loaded && !err) return null;
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <WithTheme />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
