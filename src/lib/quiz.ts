import { QUESTIONS } from '../content/bank';
import type { Question } from '../content/types';

export type QuizKind = 'exam' | 'quick' | 'cat' | 'wrong' | 'smart' | 'duel';
/** Mock grading: 20 questions in 10 minutes, answers revealed only at the end. */
export const EXAM_SECONDS = 600;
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

/** Smart session: mistakes first, then unseen questions, then the rest of the belt's pool. */
export function smartPick(gup: number, seen: Record<string, 0 | 1>, n = 10): Question[] {
  const pool = shuffle(poolFor(gup));
  const rank = (q: Question) => (seen[q.id] === 0 ? 0 : seen[q.id] === undefined ? 1 : 2);
  return pool.sort((a, b) => rank(a) - rank(b)).slice(0, n);
}
/** Share of the belt's questions whose last answer was correct, 0..1. */
export function readiness(gup: number, seen: Record<string, 0 | 1>) {
  const pool = poolFor(gup);
  return pool.length ? pool.filter((q) => seen[q.id] === 1).length / pool.length : 0;
}

export function buildQuiz(kind: QuizKind, gup: number, opts: { cat?: string; wrong?: string[]; seen?: Record<string, 0 | 1>; /** duel: fixed question ids */ ids?: string[] } = {}): QuizItem[] {
  let pool: Question[];
  if (kind === 'smart') return shuffle(smartPick(gup, opts.seen ?? {})).map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) }));
  if (kind === 'exam') pool = shuffle(poolFor(gup)).slice(0, 20);
  else if (kind === 'quick') pool = shuffle(poolFor(gup)).slice(0, 10);
  else if (kind === 'cat') pool = shuffle(QUESTIONS.filter((q) => q.cat === opts.cat && q.minGup >= gup)).slice(0, 15);
  else if (kind === 'duel') { const byId = new Map(QUESTIONS.map((q) => [q.id, q])); pool = (opts.ids ?? []).map((id) => byId.get(id)).filter((q): q is Question => !!q); }
  else { const w = new Set(opts.wrong ?? []); pool = shuffle(QUESTIONS.filter((q) => w.has(q.id))); }
  return pool.map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) }));
}
export const PASS_PCT = 70;

/** Ionicons glyph per question category. */
export const CAT_ICON: Record<string, string> = {
  basics: 'sparkles', history: 'time', terms: 'chatbubbles', commands: 'megaphone', count: 'keypad', etiquette: 'hand-left',
  belts: 'ribbon', tenets: 'shield-checkmark', levels: 'layers', tul: 'walk', stances: 'footsteps', theory: 'bulb',
  sparring: 'flash', body: 'body', ranks: 'medal', tech: 'fitness',
};
/** 0–3 stars for a score percentage. */
export const starsFor = (pct: number) => (pct >= 90 ? 3 : pct >= PASS_PCT ? 2 : pct >= 50 ? 1 : 0);
