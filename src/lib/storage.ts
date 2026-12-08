import AsyncStorage from '@react-native-async-storage/async-storage';

const P = 'tkd.';
export async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(P + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export async function save(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(P + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: progress stays in memory */
  }
}
