import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { VOICE_CLIPS } from '../content/voiceClips';
import * as Speech from 'expo-speech';
import type { Lang } from '../content/types';
import { classify, type MoveInfo, type Topic } from '../tul/describe';

/** Set EXPO_PUBLIC_ADVISOR_URL to the deployed Supabase function to enable Claude answers. */
const URL = process.env.EXPO_PUBLIC_ADVISOR_URL;
export const advisorOnline = !!URL;

export function offlineAnswer(info: MoveInfo, topic: Topic | null, lang: Lang, n: number): string {
  if (topic) return info[topic];
  const uk = lang === 'uk';
  return uk
    ? `Рух ${n}: ${info.name}.\nНоги: ${info.legs}\nКорпус: ${info.body}\nРуки: ${info.arms}`
    : `Move ${n}: ${info.name}.\nLegs: ${info.legs}\nBody: ${info.body}\nArms: ${info.arms}`;
}

export async function ask(opts: { question: string; topic?: Topic | null; info: MoveInfo; lang: Lang; n: number; tul: string; total: number }): Promise<{ text: string; source: 'claude' | 'offline' }> {
  const topic = opts.topic ?? classify(opts.question);
  if (URL) {
    try {
      const r = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: opts.question,
          lang: opts.lang,
          tul: opts.tul,
          moment: opts.n === 0 ? 'ready posture' : opts.n >= opts.total ? 'end' : `movement ${opts.n} of ${opts.total - 1}`,
          reference: opts.info,
        }),
      });
      const j = await r.json();
      if (j.answer) return { text: j.answer, source: 'claude' };
    } catch {
      /* fall through to offline */
    }
  }
  return { text: offlineAnswer(opts.info, topic, opts.lang, opts.n), source: 'offline' };
}

export async function speak(text: string, lang: Lang) {
  Speech.stop();
  await ensureAudio();
  Speech.speak(text, { language: lang === 'uk' ? 'uk-UA' : 'en-US', rate: 1.0 });
}
export const stopSpeaking = () => { Speech.stop(); try { clip?.pause(); } catch { /* already released */ } };

let audioReady: Promise<void> | null = null;
/** iOS mutes speech when the ring switch is off unless the audio session plays in silent mode. */
const ensureAudio = () => (audioReady ??= setAudioModeAsync({ playsInSilentMode: true }).catch(() => {}));

let koVoice: Promise<string | undefined> | null = null;
/** Best installed Korean voice: an "Enhanced"/premium one if the user has downloaded it, else the default. */
const pickKoreanVoice = () => (koVoice ??= Speech.getAvailableVoicesAsync()
  .then((vs) => {
    const ko = vs.filter((v) => v.language?.toLowerCase().replace('_', '-').startsWith('ko'));
    return (ko.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ?? ko[0])?.identifier;
  })
  .catch(() => undefined));

/** Pronounce a Korean term slowly and clearly. Uses hangul when we have it, so the system Korean voice reads it properly. */
export type KoVoice = 'f' | 'm' | 'system';
let koVoicePref: KoVoice = 'f';
/** Chosen in settings: recorded female/male voice, or the phone's own Korean voice. */
export const setKoreanVoice = (v: KoVoice) => { koVoicePref = v; };
let clip: AudioPlayer | null = null;

export async function speakKorean(text: string) {
  stopSpeaking();
  const rec = koVoicePref !== 'system' ? VOICE_CLIPS[text]?.[koVoicePref] : undefined;
  if (rec) {
    await ensureAudio();
    try {
      clip?.remove();
      clip = createAudioPlayer(rec);
      clip.play();
      return;
    } catch {
      // fall back to the system voice below
    }
  }
  const [, voice] = await Promise.all([ensureAudio(), pickKoreanVoice()]);
  Speech.speak(text, { language: 'ko-KR', voice, rate: 0.6, pitch: 1.0 });
}
