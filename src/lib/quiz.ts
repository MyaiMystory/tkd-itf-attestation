import { QUESTIONS } from '../content/questions';
import type { Question } from '../content/types';

export type QuizKind = 'exam' | 'quick' | 'cat' | 'wrong';
export interface QuizItem { q: Question; order: number[] }

export function shuffle<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
/** Questions required for an attestation to `gup` (all earlier levels included). */
export const poolFor = (gup: number) => QUESTIONS.filter((q) => q.minGup >= gup);

export function buildQuiz(kind: QuizKind, gup: number, opts: { cat?: string; wrong?: string[] } = {}): QuizItem[] {
  let pool: Question[];
  if (kind === 'exam') pool = shuffle(poolFor(gup)).slice(0, 20);
  else if (kind === 'quick') pool = shuffle(poolFor(gup)).slice(0, 10);
  else if (kind === 'cat') pool = shuffle(QUESTIONS.filter((q) => q.cat === opts.cat));
  else { const w = new Set(opts.wrong ?? []); pool = shuffle(QUESTIONS.filter((q) => w.has(q.id))); }
  return pool.map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) }));
}
export const PASS_PCT = 70;

/** Ionicons glyph per question category. */
export const CAT_ICON: Record<string, string> = {
  basics: 'sparkles', history: 'time', terms: 'chatbubbles', commands: 'megaphone', count: 'keypad', etiquette: 'hand-left',
  belts: 'ribbon', tenets: 'shield-checkmark', levels: 'layers', tul: 'walk', stances: 'footsteps', theory: 'bulb',
  sparring: 'flash', body: 'body', ranks: 'medal',
};
/** 0–3 stars for a score percentage. */
export const starsFor = (pct: number) => (pct >= 90 ? 3 : pct >= PASS_PCT ? 2 : pct >= 50 ? 1 : 0);
