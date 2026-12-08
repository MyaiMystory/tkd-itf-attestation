import { Tabs } from 'expo-router/js-tabs';
import TabBar from '../../components/TabBar';
import { FEATURES } from '../../lib/features';
import { useSettings } from '../../lib/settings';
import { useTheme } from '../../lib/theme';

export default function TabsLayout() {
  const { t } = useSettings();
  const { c } = useTheme();
  return (
    <Tabs
      tabBar={(p) => <TabBar {...p} />}
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: c.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: t({ uk: 'Сьогодні', en: 'Today' }) }} />
      <Tabs.Screen name="quiz" options={{ title: t({ uk: 'Тести', en: 'Quiz' }) }} />
      <Tabs.Screen name="atlas" options={{ title: t({ uk: 'Атлас', en: 'Atlas' }) }} />
      {/* The 3D trainer is parked: the screen stays in the code but is hidden from the tab bar (see lib/features.ts). */}
      <Tabs.Screen name="trainer" options={{ title: t({ uk: 'Тренажер', en: 'Trainer' }), href: FEATURES.trainer ? undefined : null }} />
      <Tabs.Screen name="reference" options={{ title: t({ uk: 'Довідник', en: 'Reference' }) }} />
      <Tabs.Screen name="league" options={{ title: t({ uk: 'Ліга', en: 'League' }) }} />
      <Tabs.Screen name="progress" options={{ title: t({ uk: 'Профіль', en: 'Profile' }) }} />
    </Tabs>
  );
}
