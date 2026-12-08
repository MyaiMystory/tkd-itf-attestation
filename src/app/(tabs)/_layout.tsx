import { Tabs } from 'expo-router/js-tabs';
import TabBar from '../../components/TabBar';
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
      <Tabs.Screen name="index" options={{ title: t({ uk: 'Тренажер', en: 'Trainer' }) }} />
      <Tabs.Screen name="quiz" options={{ title: t({ uk: 'Тести', en: 'Quiz' }) }} />
      <Tabs.Screen name="reference" options={{ title: t({ uk: 'Довідник', en: 'Reference' }) }} />
      <Tabs.Screen name="progress" options={{ title: t({ uk: 'Прогрес', en: 'Progress' }) }} />
    </Tabs>
  );
}
