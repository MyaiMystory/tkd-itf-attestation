import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ColorValue } from 'react-native';
import { Icon, type IconName } from '../../components/ui';
import { tap } from '../../lib/feedback';
import { useSettings } from '../../lib/settings';
import { F, useTheme } from '../../lib/theme';

const icon = (on: IconName, off: IconName) => ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) =>
  <Icon name={focused ? on : off} size={Math.min(size, 23)} color={color as string} />;

export default function TabsLayout() {
  const { t } = useSettings();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        sceneStyle: { backgroundColor: c.bg },
        tabBarActiveTintColor: c.red,
        tabBarInactiveTintColor: c.mute,
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, flexShrink: 0 },
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.line, height: 64 + insets.bottom, paddingTop: 4, paddingBottom: insets.bottom + 4 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t({ uk: 'Тренажер', en: 'Trainer' }), tabBarIcon: icon('body', 'body-outline') }} />
      <Tabs.Screen name="quiz" options={{ title: t({ uk: 'Тести', en: 'Quiz' }), tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="reference" options={{ title: t({ uk: 'Довідник', en: 'Reference' }), tabBarIcon: icon('book', 'book-outline') }} />
      <Tabs.Screen name="progress" options={{ title: t({ uk: 'Прогрес', en: 'Progress' }), tabBarIcon: icon('trophy', 'trophy-outline') }} />
    </Tabs>
  );
}
