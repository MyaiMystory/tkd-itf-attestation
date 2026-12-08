import { load, save } from './storage';

export interface Progress {
  /** category -> [correct, answered] */
  cat: Record<string, [number, number]>;
  /** ids of questions answered wrong last time */
  wrong: string[];
  exams: { date: string; gup: number; pct: number }[];
}
const EMPTY: Progress = { cat: {}, wrong: [], exams: [] };

export const loadProgress = () => load<Progress>('progress', EMPTY);
export const resetProgress = () => save('progress', EMPTY);

export async function recordAnswer(id: string, cat: string, ok: boolean): Promise<void> {
  const p = await loadProgress();
  const c = p.cat[cat] ?? [0, 0];
  p.cat[cat] = [c[0] + (ok ? 1 : 0), c[1] + 1];
  const w = new Set(p.wrong);
  if (ok) w.delete(id); else w.add(id);
  p.wrong = [...w];
  await save('progress', p);
}
export async function recordExam(gup: number, pct: number): Promise<void> {
  const p = await loadProgress();
  p.exams = [...p.exams, { date: new Date().toLocaleDateString(), gup, pct }].slice(-30);
  await save('progress', p);
}
