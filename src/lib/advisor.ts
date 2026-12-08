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

export function speak(text: string, lang: Lang) {
  Speech.stop();
  Speech.speak(text, { language: lang === 'uk' ? 'uk-UA' : 'en-US', rate: 1.0 });
}
export const stopSpeaking = () => Speech.stop();

/** Pronounce a Korean term. Uses hangul when we have it, so the system Korean voice reads it properly. */
export function speakKorean(text: string) {
  Speech.stop();
  Speech.speak(text, { language: 'ko-KR', rate: 0.8 });
}
