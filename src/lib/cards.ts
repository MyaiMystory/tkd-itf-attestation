import { EXTRA_TERMS, HANGUL } from '../content/extra';
import { COUNTING, TENETS, TERMS, TULS } from '../content/reference';
import type { L10n } from '../content/types';
import { load, save } from './storage';

export type Deck = 'all' | 'terms' | 'body' | 'stances' | 'tech' | 'count' | 'tuls';
export interface Flash { id: string; deck: Exclude<Deck, 'all'>; front: L10n; back: L10n; hangul?: string; minGup: number }

const GROUP_DECK = { anatomy: 'body', body: 'body', stance: 'stances', tech: 'tech', dir: 'terms', command: 'terms', rank: 'terms' } as const;
const BODY = new Set(['Ap joomuk', 'Sonkal', 'Balkal', 'Ap kumchi', 'Dwitchook', 'Palmok', 'Palkup', 'Murup']);
const NUM: L10n[] = [['один', 'one'], ['два', 'two'], ['три', 'three'], ['чотири', 'four'], ['п’ять', 'five'], ['шість', 'six'], ['сім', 'seven'], ['вісім', 'eight'], ['дев’ять', 'nine'], ['десять', 'ten']].map(([uk, en]) => ({ uk, en }));

export const CARDS: Flash[] = [
  ...TERMS.map((t): Flash => ({
    id: 'c.' + t.korean, deck: BODY.has(t.korean) ? 'body' : /sogi/.test(t.korean) ? 'stances' : 'terms',
    front: { uk: t.term.uk, en: t.korean }, back: t.meaning, hangul: HANGUL[t.korean], minGup: 9,
  })),
  ...EXTRA_TERMS.map((t): Flash => ({ id: 'c.' + t.korean, deck: GROUP_DECK[t.group], front: { uk: t.term.uk, en: t.korean }, back: t.meaning, hangul: HANGUL[t.korean], minGup: t.minGup })),
  ...COUNTING.map((c, i): Flash => { const [uk, en] = c.split(' · '); return { id: 'c.n' + (i + 1), deck: 'count', front: { uk, en }, back: { uk: `${i + 1} — ${NUM[i].uk}`, en: `${i + 1} — ${NUM[i].en}` }, hangul: HANGUL[en], minGup: 10 }; }),
  ...TENETS.map((t): Flash => ({ id: 'c.' + t.korean.en, deck: 'terms', front: t.korean, back: t.meaning, hangul: HANGUL[t.korean.en], minGup: 9 })),
  ...TULS.filter((t) => t.moves).map((t): Flash => ({
    id: 'c.tul.' + t.name, deck: 'tuls', front: { uk: t.name, en: t.name }, hangul: HANGUL[t.name],
    back: { uk: `${t.moves} рухів · ${t.level > 0 ? t.level + ' куп' : -t.level + ' дан'}${t.meaning ? '\n' + t.meaning.uk : ''}`, en: `${t.moves} movements · ${t.level > 0 ? t.level + ' gup' : 'dan ' + -t.level}${t.meaning ? '\n' + t.meaning.en : ''}` },
    minGup: Math.max(0, t.level),
  })),
];

/** Leitner boxes: a card you know moves up a box and comes back after a longer gap. */
const GAP = [0, 1, 2, 4, 8, 16, 32];
export type CardState = Record<string, { box: number; due: number }>;
const today = () => Math.floor(Date.now() / 86400000);
export const loadCards = () => load<CardState>('cards', {});

export function deckCards(deck: Deck, gup: number) {
  return CARDS.filter((c) => (deck === 'all' || c.deck === deck) && c.minGup >= gup);
}
/** Cards to study now: everything due, plus up to `fresh` new cards. */
export function dueCards(state: CardState, deck: Deck, gup: number, fresh = 10): Flash[] {
  const all = deckCards(deck, gup), t = today();
  const due = all.filter((c) => state[c.id] && state[c.id].due <= t);
  const fresh_ = all.filter((c) => !state[c.id]).slice(0, fresh);
  return [...due, ...fresh_];
}
export function stats(state: CardState, deck: Deck, gup: number) {
  const all = deckCards(deck, gup), t = today();
  return {
    total: all.length,
    learned: all.filter((c) => (state[c.id]?.box ?? 0) >= 3).length,
    due: all.filter((c) => state[c.id] && state[c.id].due <= t).length,
    fresh: all.filter((c) => !state[c.id]).length,
  };
}
export async function grade(id: string, known: boolean): Promise<CardState> {
  const s = await loadCards();
  const box = known ? Math.min(GAP.length - 1, (s[id]?.box ?? 0) + 1) : 1;
  s[id] = { box, due: today() + (known ? GAP[box] : 0) };
  await save('cards', s);
  return s;
}
