import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { useSettings } from '../../lib/settings';
import { C } from '../../lib/theme';

const icon = (glyph: string) => ({ color }: { color: import("react-native").ColorValue }) => <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { t } = useSettings();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.red, tabBarInactiveTintColor: C.mute, tabBarStyle: { backgroundColor: C.card } }}>
      <Tabs.Screen name="index" options={{ title: t({ uk: 'Тренажер', en: 'Trainer' }), tabBarIcon: icon('◉') }} />
      <Tabs.Screen name="quiz" options={{ title: t({ uk: 'Тести', en: 'Quiz' }), tabBarIcon: icon('✓') }} />
      <Tabs.Screen name="reference" options={{ title: t({ uk: 'Довідник', en: 'Reference' }), tabBarIcon: icon('≡') }} />
      <Tabs.Screen name="progress" options={{ title: t({ uk: 'Прогрес', en: 'Progress' }), tabBarIcon: icon('▲') }} />
    </Tabs>
  );
}
