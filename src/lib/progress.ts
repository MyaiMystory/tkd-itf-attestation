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
  /** XP earned per day (last 14 days), key = dayKey() */
  log: Record<string, number>;
  /** total answers given */
  answered: number;
  /** mock gradings passed */
  passed: number;
  /** question id -> 1 if the last answer was correct, 0 if wrong */
  seen: Record<string, 0 | 1>;
}
const EMPTY: Progress = { cat: {}, wrong: [], exams: [], xp: 0, days: 0, lastDay: null, bestStreak: 0, log: {}, answered: 0, passed: 0, seen: {} };

/** Called after every progress change (the social layer uses it to sync XP to the leagues). */
type Listener = (p: Progress) => void;
const listeners = new Set<Listener>();
export function onProgress(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn); }; }
async function saveProgress(p: Progress) {
  await save('progress', p);
  listeners.forEach((fn) => { try { fn(p); } catch { /* listener errors never break the quiz */ } });
}

export const loadProgress = async (): Promise<Progress> => ({ ...EMPTY, ...(await load<Partial<Progress>>('progress', {})) });
export const resetProgress = () => save('progress', EMPTY);

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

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
  p.seen = { ...p.seen, [id]: ok ? 1 : 0 };
  p.xp += xp;
  p.bestStreak = Math.max(p.bestStreak, combo);
  p.answered += 1;
  const today = dayKey();
  p.log = { ...p.log, [today]: (p.log[today] ?? 0) + xp };
  const keep = Object.keys(p.log).slice(-14);
  p.log = Object.fromEntries(keep.map((k) => [k, p.log[k]]));
  if (p.lastDay !== today) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    p.days = p.lastDay === dayKey(y) ? p.days + 1 : 1;
    p.lastDay = today;
  }
  await saveProgress(p);
}
export async function recordExam(gup: number, pct: number, bonusXp = 0): Promise<void> {
  const p = await loadProgress();
  p.exams = [...p.exams, { date: new Date().toLocaleDateString(), gup, pct }].slice(-30);
  p.xp += bonusXp;
  if (bonusXp > 0) p.passed += 1;
  const today = dayKey();
  p.log = { ...p.log, [today]: (p.log[today] ?? 0) + bonusXp };
  await saveProgress(p);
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

/** XP to earn per day to close the daily ring. */
export const DAILY_GOAL = 100;
/** XP per day for the last 7 days, oldest first. */
export function week(p: Progress) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { date: d, xp: p.log[dayKey(d)] ?? 0 };
  });
}
export interface Badge { id: string; icon: string; name: L10n; hint: L10n; done: boolean }
export function badges(p: Progress): Badge[] {
  const lv = levelOf(p.xp).level;
  return [
    { id: 'first', icon: 'rocket', name: { uk: 'Перший крок', en: 'First step' }, hint: { uk: 'Дайте першу відповідь', en: 'Answer your first question' }, done: p.answered >= 1 },
    { id: 'combo5', icon: 'flame', name: { uk: 'Серія 5', en: 'Combo 5' }, hint: { uk: '5 правильних поспіль', en: '5 correct in a row' }, done: p.bestStreak >= 5 },
    { id: 'combo10', icon: 'bonfire', name: { uk: 'Серія 10', en: 'Combo 10' }, hint: { uk: '10 правильних поспіль', en: '10 correct in a row' }, done: p.bestStreak >= 10 },
    { id: 'exam', icon: 'ribbon', name: { uk: 'Атестований', en: 'Graded' }, hint: { uk: 'Складіть пробну атестацію', en: 'Pass a mock grading' }, done: p.passed >= 1 || p.exams.some((e) => e.pct >= 70) },
    { id: 'days3', icon: 'calendar', name: { uk: '3 дні поспіль', en: '3-day streak' }, hint: { uk: 'Тренуйтесь 3 дні поспіль', en: 'Practise 3 days in a row' }, done: p.days >= 3 },
    { id: 'days7', icon: 'trophy', name: { uk: 'Тиждень', en: 'Full week' }, hint: { uk: 'Тренуйтесь 7 днів поспіль', en: 'Practise 7 days in a row' }, done: p.days >= 7 },
    { id: 'hundred', icon: 'barbell', name: { uk: '100 відповідей', en: '100 answers' }, hint: { uk: 'Дайте 100 відповідей', en: 'Give 100 answers' }, done: p.answered >= 100 },
    { id: 'lvl5', icon: 'star', name: { uk: 'Рівень 5', en: 'Level 5' }, hint: { uk: 'Досягніть 5 рівня', en: 'Reach level 5' }, done: lv >= 5 },
  ];
}

/** Add XP earned outside quizzes (flashcards). */
export async function addXp(xp: number): Promise<void> {
  const p = await loadProgress();
  p.xp += xp;
  const today = dayKey();
  p.log = { ...p.log, [today]: (p.log[today] ?? 0) + xp };
  if (p.lastDay !== today) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    p.days = p.lastDay === dayKey(y) ? p.days + 1 : 1;
    p.lastDay = today;
  }
  await saveProgress(p);
}
