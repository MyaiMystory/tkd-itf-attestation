import type { Session } from '@supabase/supabase-js';
import { SaveFormat, ImageManipulator } from 'expo-image-manipulator';
import * as Linking from 'expo-linking';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { load, save } from './storage';
import { loadProgress, onProgress, type Progress } from './progress';
import { supabase } from './supabase';

export interface Profile {
  id: string; username: string; display_name: string; avatar_url: string | null;
  belt: number; club: string | null; xp: number; streak: number; answered: number;
  best_exam: number | null; last_active: string | null;
}
export interface LeagueRow {
  id: string; username: string; display_name: string; avatar_url: string | null;
  belt: number; club: string | null; streak: number; total_xp: number; week_xp: number;
}
export interface Duel {
  id: string; challenger: string; opponent: string; questions: string[];
  challenger_score: number | null; opponent_score: number | null; created_at: string;
}
export type Scope = 'friends' | 'club' | 'global';

/* ───────── dates ───────── */

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** progress.ts keys days as "2026-12-8"; the database wants "2026-12-08". */
const keyToIso = (k: string) => { const [y, m, d] = k.split('-').map(Number); return `${y}-${pad(m)}-${pad(d)}`; };
/** Monday of the current week (leagues reset every Monday, like Duolingo). */
export function weekStart(now = new Date()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
export const daysLeftInWeek = (now = new Date()) => 7 - ((now.getDay() + 6) % 7);

/* ───────── usernames ───────── */

export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
  ы: 'y', э: 'e', ё: 'e', ъ: '',
};
/** Suggest a username from a display name: "Михайло Ф." → "mykhailo_f". */
export function suggestUsername(name: string) {
  const s = name.toLowerCase().split('').map((ch) => TRANSLIT[ch] ?? ch).join('')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 16);
  return s.length >= 3 ? s : `${s}tkd${Math.floor(Math.random() * 900 + 100)}`.slice(0, 20);
}

/* ───────── invites ───────── */

/** Link that opens this app on a friend's profile (exp://… in Expo Go, tkditf://… in the store build). */
export const inviteLink = (username: string) => Linking.createURL(`/invite/${username}`);
const PENDING_INVITE = 'pendingInvite';
export const rememberInvite = (username: string) => save(PENDING_INVITE, username);
export async function takePendingInvite(): Promise<string | null> {
  const u = await load<string | null>(PENDING_INVITE, null);
  if (u) await save(PENDING_INVITE, null);
  return u;
}

/* ───────── auth + profile context ───────── */

interface Social {
  enabled: boolean;
  ready: boolean;
  session: Session | null;
  /** null while signed out, or signed in but the profile is not created yet */
  me: Profile | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<Social>({ enabled: false, ready: true, session: null, me: null, refresh: async () => {}, signOut: async () => {} });
export const useSocial = () => useContext(Ctx);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [ready, setReady] = useState(!supabase);
  const meRef = useRef<Profile | null>(null);
  meRef.current = me;

  const fetchMe = useCallback(async (s: Session | null) => {
    if (!supabase || !s) { setMe(null); return; }
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
    setMe((data as Profile) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await fetchMe(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); fetchMe(s); });
    return () => sub.subscription.unsubscribe();
  }, [fetchMe]);

  // Push XP to the leagues after every answer (debounced), and once when the profile appears.
  useEffect(() => {
    if (!supabase || !me) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = onProgress((p) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { if (meRef.current) syncProgress(meRef.current.id, p); }, 1500);
    });
    loadProgress().then((p) => syncProgress(me.id, p));
    return () => { off(); if (timer) clearTimeout(timer); };
  }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Social>(() => ({
    enabled: !!supabase, ready, session, me,
    refresh: () => fetchMe(session),
    signOut: async () => { await supabase?.auth.signOut(); setMe(null); },
  }), [ready, session, me, fetchMe]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ───────── API ───────── */

const db = () => { if (!supabase) throw new Error('Supabase is not configured'); return supabase; };
const ok = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

/** Upload local XP: totals to the profile, the last 14 days to daily_xp. */
export async function syncProgress(uid: string, p: Progress) {
  if (!supabase) return;
  const today = new Date(); const min = new Date(); min.setDate(min.getDate() - 13);
  const rows = Object.entries(p.log)
    .map(([k, xp]) => ({ user_id: uid, day: keyToIso(k), xp: Math.min(5000, Math.max(0, Math.round(xp))) }))
    .filter((r) => r.day >= iso(min) && r.day <= iso(today));
  const best = p.exams.length ? Math.max(...p.exams.map((e) => e.pct)) : null;
  await Promise.all([
    rows.length ? supabase.from('daily_xp').upsert(rows) : null,
    supabase.from('profiles').update({ xp: p.xp, streak: p.days, answered: p.answered, best_exam: best, last_active: p.lastDay ? keyToIso(p.lastDay) : null }).eq('id', uid),
  ]);
}

export async function saveProfile(uid: string, fields: Partial<Omit<Profile, 'id'>>, create: boolean) {
  const s = db();
  const r = create ? await s.from('profiles').insert({ id: uid, ...fields }) : await s.from('profiles').update(fields).eq('id', uid);
  if (r.error) {
    if (r.error.code === '23505') throw new Error('username_taken');
    throw new Error(r.error.message);
  }
}
export async function usernameFree(username: string, uid?: string) {
  const { data } = await db().from('profiles').select('id').eq('username', username).maybeSingle();
  return !data || data.id === uid;
}

/** Resize to 512 px, upload to the public "avatars" bucket, return its URL. */
export async function uploadAvatar(uid: string, localUri: string): Promise<string> {
  const s = db();
  const ctx = ImageManipulator.manipulate(localUri);
  ctx.resize({ width: 512 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.82 });
  const body = await (await fetch(out.uri)).arrayBuffer();
  const path = `${uid}/${Date.now()}.jpg`;
  ok(await s.storage.from('avatars').upload(path, body, { contentType: 'image/jpeg', upsert: true }));
  // tidy up older photos of this user (best effort)
  const { data: old } = await s.storage.from('avatars').list(uid);
  const stale = (old ?? []).map((f) => `${uid}/${f.name}`).filter((p) => p !== path);
  if (stale.length) await s.storage.from('avatars').remove(stale);
  return s.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

export async function leaderboard(scope: Scope): Promise<LeagueRow[]> {
  return ok(await db().rpc('leaderboard', { scope, week_start: iso(weekStart()) })) as LeagueRow[];
}

export async function searchPeople(q: string, uid: string): Promise<Profile[]> {
  const term = q.trim().replace(/^@/, '').replace(/[%,()"\\*]/g, ' ').trim();
  if (term.length < 2) return [];
  return ok(await db().from('profiles').select('*')
    .or(`username.ilike."${term.toLowerCase()}%",display_name.ilike."%${term}%"`)
    .neq('id', uid).order('xp', { ascending: false }).limit(25)) as Profile[];
}
export async function profileByUsername(username: string): Promise<Profile | null> {
  return ok(await db().from('profiles').select('*').eq('username', username.toLowerCase()).maybeSingle()) as Profile | null;
}
export async function profilesByIds(ids: string[]): Promise<Record<string, Profile>> {
  if (!ids.length) return {};
  const rows = ok(await db().from('profiles').select('*').in('id', ids)) as Profile[];
  return Object.fromEntries(rows.map((r) => [r.id, r]));
}
export async function clubmates(uid: string, club: string): Promise<Profile[]> {
  return ok(await db().from('profiles').select('*').ilike('club', club).neq('id', uid).order('xp', { ascending: false }).limit(25)) as Profile[];
}

export async function following(uid: string): Promise<Profile[]> {
  const rows = ok(await db().from('follows').select('followee').eq('follower', uid)) as { followee: string }[];
  return Object.values(await profilesByIds(rows.map((r) => r.followee))).sort((a, b) => b.xp - a.xp);
}
export async function followers(uid: string): Promise<Profile[]> {
  const rows = ok(await db().from('follows').select('follower').eq('followee', uid)) as { follower: string }[];
  return Object.values(await profilesByIds(rows.map((r) => r.follower))).sort((a, b) => b.xp - a.xp);
}
export async function followingIds(uid: string): Promise<Set<string>> {
  const rows = ok(await db().from('follows').select('followee').eq('follower', uid)) as { followee: string }[];
  return new Set(rows.map((r) => r.followee));
}
export async function follow(uid: string, other: string) {
  const r = await db().from('follows').insert({ follower: uid, followee: other });
  if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
}
export async function unfollow(uid: string, other: string) {
  ok(await db().from('follows').delete().eq('follower', uid).eq('followee', other));
}

export async function createDuel(opponent: string, questions: string[]): Promise<Duel> {
  return ok(await db().from('duels').insert({ opponent, questions }).select().single()) as Duel;
}
export async function getDuel(id: string): Promise<Duel | null> {
  return ok(await db().from('duels').select('*').eq('id', id).maybeSingle()) as Duel | null;
}
export async function myDuels(uid: string): Promise<Duel[]> {
  return ok(await db().from('duels').select('*').or(`challenger.eq.${uid},opponent.eq.${uid}`).order('created_at', { ascending: false }).limit(30)) as Duel[];
}
export async function submitDuel(id: string, score: number): Promise<Duel> {
  return ok(await db().rpc('submit_duel', { duel: id, score })) as Duel;
}
/** Whose turn it is in a duel, from my point of view. */
export function duelState(d: Duel, uid: string): 'mine' | 'theirs' | 'done' {
  const mine = d.challenger === uid ? d.challenger_score : d.opponent_score;
  const theirs = d.challenger === uid ? d.opponent_score : d.challenger_score;
  if (mine === null) return 'mine';
  if (theirs === null) return 'theirs';
  return 'done';
}

export async function deleteAccount() {
  ok(await db().rpc('delete_me'));
  await db().auth.signOut();
}
