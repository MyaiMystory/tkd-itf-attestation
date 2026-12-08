import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let player: AudioPlayer | null = null;

/** Sharp exhale at the moment a technique lands: short breath sound plus a haptic tap on phones. */
export function exhale() {
  try {
    if (!player) player = createAudioPlayer(require('../../assets/exhale.wav'));
    player.seekTo(0);
    player.play();
  } catch {
    // audio is optional (e.g. blocked autoplay on web)
  }
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
