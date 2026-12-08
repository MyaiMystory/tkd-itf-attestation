export type Lang = 'uk' | 'en';
export type L10n = Record<Lang, string>;

export interface Question {
  id: string;
  /** Attestation TO this gup needs the question (10 = first attestation, 0 = dan). */
  minGup: number;
  cat: string;
  q: L10n;
  /** options[0] is correct; the UI shuffles. */
  options: L10n[];
  explain: L10n;
  /** true = not from the club files; an instructor should confirm before it is relied on. */
  verify?: boolean;
}
export type Category = L10n;
export interface Gup { gup: number; name: L10n; color: string; stripe: string | null }
export interface Tul { name: string; moves: number | null; level: number; meaning: L10n | null }
export interface Term { term: L10n; korean: string; meaning: L10n }
export interface Tenet { korean: L10n; meaning: L10n }
