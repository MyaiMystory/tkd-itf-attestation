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
let seq = 0; // newest request wins when taps come quickly
// Players are kept per clip (small LRU): re-tapping a term replays instantly instead of reloading the file,
// which in Expo Go comes over the network from the dev server and made playback miss.
const players = new Map<number, AudioPlayer>();
function playerFor(src: number) {
  let p = players.get(src);
  if (p) { players.delete(src); players.set(src, p); return p; }
  p = createAudioPlayer(src);
  players.set(src, p);
  if (players.size > 24) { const [k, old] = players.entries().next().value as [number, AudioPlayer]; players.delete(k); if (old !== clip) old.remove(); }
  return p;
}
/** Resolves true once the clip is loaded (or false after `ms`). */
function whenLoaded(p: AudioPlayer, ms: number) {
  if (p.isLoaded) return Promise.resolve(true);
  return new Promise<boolean>((res) => {
    const t = setTimeout(() => { sub.remove(); res(false); }, ms);
    const sub = p.addListener('playbackStatusUpdate', (st) => { if (st.isLoaded) { clearTimeout(t); sub.remove(); res(true); } });
  });
}

export async function speakKorean(text: string) {
  const my = ++seq;
  stopSpeaking();
  const rec = koVoicePref !== 'system' ? VOICE_CLIPS[text]?.[koVoicePref] : undefined;
  if (rec) {
    await ensureAudio();
    try {
      const p = playerFor(rec);
      const ok = await whenLoaded(p, 2500);
      if (my !== seq) return;
      if (ok) {
        clip = p;
        await p.seekTo(0);
        p.play();
        return;
      }
    } catch {
      // fall back to the system voice below
    }
  }
  if (my !== seq) return;
  const [, voice] = await Promise.all([ensureAudio(), pickKoreanVoice()]);
  Speech.speak(text, { language: 'ko-KR', voice, rate: 0.6, pitch: 1.0 });
}
