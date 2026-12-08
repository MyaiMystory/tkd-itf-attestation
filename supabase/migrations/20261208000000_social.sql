-- Social layer: profiles with photos, following, weekly XP leaderboards, friend duels.
-- Paste this whole file into Supabase Dashboard → SQL Editor → Run (or `supabase db push`).
-- Safe to run more than once.

/* ───────── profiles ───────── */
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url text,
  -- target gup of the next attestation, 0 = 1st dan (same as the app's settings)
  belt smallint not null default 9 check (belt between 0 and 10),
  club text check (club is null or char_length(club) <= 60),
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0 check (streak >= 0),
  answered integer not null default 0 check (answered >= 0),
  best_exam smallint check (best_exam between 0 and 100),
  last_active date,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles readable by members" on public.profiles;
create policy "profiles readable by members" on public.profiles for select to authenticated using (true);
drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create index if not exists profiles_club_idx on public.profiles (lower(club));

/* ───────── following (Duolingo-style: follow without approval) ───────── */
create table if not exists public.follows (
  follower uuid not null references public.profiles (id) on delete cascade,
  followee uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
alter table public.follows enable row level security;
drop policy if exists "follows readable by members" on public.follows;
create policy "follows readable by members" on public.follows for select to authenticated using (true);
drop policy if exists "follow as yourself" on public.follows;
create policy "follow as yourself" on public.follows for insert to authenticated with check (follower = (select auth.uid()));
drop policy if exists "unfollow as yourself" on public.follows;
create policy "unfollow as yourself" on public.follows for delete to authenticated using (follower = (select auth.uid()));
create index if not exists follows_followee_idx on public.follows (followee);

/* ───────── XP per day (feeds the weekly leagues) ───────── */
create table if not exists public.daily_xp (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  xp integer not null check (xp between 0 and 5000),
  primary key (user_id, day)
);
alter table public.daily_xp enable row level security;
drop policy if exists "xp readable by members" on public.daily_xp;
create policy "xp readable by members" on public.daily_xp for select to authenticated using (true);
drop policy if exists "write own xp" on public.daily_xp;
create policy "write own xp" on public.daily_xp for insert to authenticated with check (user_id = (select auth.uid()) and day between current_date - 14 and current_date + 1);
drop policy if exists "update own xp" on public.daily_xp;
create policy "update own xp" on public.daily_xp for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and day between current_date - 14 and current_date + 1);

/** Weekly league: friends (people you follow + you), your club, or everyone. */
create or replace function public.leaderboard(scope text, week_start date)
returns table (id uuid, username text, display_name text, avatar_url text, belt smallint, club text, streak integer, total_xp integer, week_xp bigint)
language sql stable security invoker set search_path = public as $$
  select p.id, p.username, p.display_name, p.avatar_url, p.belt, p.club, p.streak, p.xp,
         coalesce(sum(d.xp), 0)::bigint as week_xp
  from profiles p
  left join daily_xp d on d.user_id = p.id and d.day >= week_start and d.day < week_start + 7
  where case scope
    when 'friends' then p.id = auth.uid() or p.id in (select f.followee from follows f where f.follower = auth.uid())
    when 'club' then coalesce(p.club, '') <> '' and lower(p.club) = (select lower(me.club) from profiles me where me.id = auth.uid())
    else true
  end
  group by p.id
  order by week_xp desc, p.xp desc, p.username
  limit 50;
$$;

/* ───────── duels: same questions, compare scores ───────── */
create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  challenger uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  opponent uuid not null references public.profiles (id) on delete cascade,
  questions text[] not null check (cardinality(questions) between 5 and 20),
  challenger_score smallint,
  opponent_score smallint,
  created_at timestamptz not null default now(),
  check (challenger <> opponent)
);
alter table public.duels enable row level security;
drop policy if exists "see own duels" on public.duels;
create policy "see own duels" on public.duels for select to authenticated using ((select auth.uid()) in (challenger, opponent));
drop policy if exists "challenge as yourself" on public.duels;
create policy "challenge as yourself" on public.duels for insert to authenticated
  with check (challenger = (select auth.uid()) and challenger_score is null and opponent_score is null);
create index if not exists duels_opponent_idx on public.duels (opponent, created_at desc);
create index if not exists duels_challenger_idx on public.duels (challenger, created_at desc);

/** Record your score once; nobody can change the other player's score. */
create or replace function public.submit_duel(duel uuid, score smallint)
returns public.duels
language plpgsql security definer set search_path = public as $$
declare d duels;
begin
  select * into d from duels where id = duel and auth.uid() in (challenger, opponent) for update;
  if not found then raise exception 'duel not found'; end if;
  if score < 0 or score > cardinality(d.questions) then raise exception 'bad score'; end if;
  if d.challenger = auth.uid() and d.challenger_score is null then
    update duels set challenger_score = score where id = duel returning * into d;
  elsif d.opponent = auth.uid() and d.opponent_score is null then
    update duels set opponent_score = score where id = duel returning * into d;
  end if;
  return d;
end $$;
revoke all on function public.submit_duel(uuid, smallint) from public, anon;
grant execute on function public.submit_duel(uuid, smallint) to authenticated;

/** Delete your account and everything linked to it (App Store requirement). */
create or replace function public.delete_me()
returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from storage.objects where bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;

/* ───────── profile photos ───────── */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "avatars readable" on storage.objects;
create policy "avatars readable" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "upload own avatar" on storage.objects;
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "replace own avatar" on storage.objects;
create policy "replace own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "delete own avatar" on storage.objects;
create policy "delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
