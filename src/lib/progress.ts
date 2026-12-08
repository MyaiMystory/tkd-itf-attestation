import type { L10n } from '../content/types';
import { load, save } from './storage';

export interface Progress {
  /** category -> [correct, answered] */
  cat: Record<string, [number, number]>;
  /** ids of questions answered wrong last time */
  wrong: string[];
  exams: { date: string; gup: number; pct: number }[];
  /** experience points earned in quizzes */
  xp: number;
  /** consecutive days with at least one answer */
  days: number;
  lastDay: string | null;
  /** best combo of correct answers in a row */
  bestStreak: number;
}
const EMPTY: Progress = { cat: {}, wrong: [], exams: [], xp: 0, days: 0, lastDay: null, bestStreak: 0 };

export const loadProgress = async (): Promise<Progress> => ({ ...EMPTY, ...(await load<Partial<Progress>>('progress', {})) });
export const resetProgress = () => save('progress', EMPTY);

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** XP for one correct answer at the given combo (1 = first in a row). */
export const xpFor = (combo: number) => 10 + Math.min(10, Math.max(0, combo - 1) * 2);
export const EXAM_PASS_XP = 50;

export async function recordAnswer(id: string, cat: string, ok: boolean, xp = 0, combo = 0): Promise<void> {
  const p = await loadProgress();
  const c = p.cat[cat] ?? [0, 0];
  p.cat[cat] = [c[0] + (ok ? 1 : 0), c[1] + 1];
  const w = new Set(p.wrong);
  if (ok) w.delete(id); else w.add(id);
  p.wrong = [...w];
  p.xp += xp;
  p.bestStreak = Math.max(p.bestStreak, combo);
  const today = dayKey();
  if (p.lastDay !== today) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    p.days = p.lastDay === dayKey(y) ? p.days + 1 : 1;
    p.lastDay = today;
  }
  await save('progress', p);
}
export async function recordExam(gup: number, pct: number, bonusXp = 0): Promise<void> {
  const p = await loadProgress();
  p.exams = [...p.exams, { date: new Date().toLocaleDateString(), gup, pct }].slice(-30);
  p.xp += bonusXp;
  await save('progress', p);
}

/** Level n starts at 50·n·(n−1) XP: 0, 100, 300, 600, 1000… */
export function levelOf(xp: number) {
  let n = 1;
  while (50 * (n + 1) * n <= xp) n++;
  const from = 50 * n * (n - 1), to = 50 * (n + 1) * n;
  return { level: n, from, to, frac: (xp - from) / (to - from) };
}
const RANKS: [number, L10n][] = [
  [1, { uk: 'Новачок', en: 'Beginner' }],
  [3, { uk: 'Учень', en: 'Student' }],
  [5, { uk: 'Боєць', en: 'Fighter' }],
  [8, { uk: 'Знавець теорії', en: 'Theory expert' }],
  [12, { uk: 'Майстер', en: 'Master' }],
];
export const rankOf = (level: number) => [...RANKS].reverse().find(([l]) => level >= l)![1];
