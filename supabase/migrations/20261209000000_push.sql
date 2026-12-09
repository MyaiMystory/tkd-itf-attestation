-- Push notifications (Expo push service) for social events:
--   • a friend challenges you to a duel
--   • your opponent finished a duel → result
--   • someone added you as a friend
-- Run after 20261208000000_social.sql (SQL Editor → paste → Run). Safe to run more than once.
-- Needs the pg_net extension (Supabase: Database → Extensions → pg_net, or the line below).

create extension if not exists pg_net with schema extensions;

create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  lang text not null default 'uk' check (lang in ('uk', 'en')),
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;
-- a phone may change hands: the token row is owned by whoever registered it last
drop policy if exists "manage own push tokens" on public.push_tokens;
create policy "manage own push tokens" on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

/** Register this phone for the signed-in user (takes over a token left by a previous account). */
create or replace function public.register_push_token(p_token text, p_lang text default 'uk')
returns void
language sql security definer set search_path = public as $$
  insert into push_tokens (token, user_id, lang, updated_at)
  values (p_token, auth.uid(), case when p_lang = 'en' then 'en' else 'uk' end, now())
  on conflict (token) do update set user_id = excluded.user_id, lang = excluded.lang, updated_at = now();
$$;
revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

/** Send one notification to every phone of a user via https://exp.host (fire-and-forget). */
create or replace function public.push_to(p_user uuid, title_uk text, body_uk text, title_en text, body_en text, data jsonb)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare msgs jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'sound', 'default', 'data', data,
    'title', case when lang = 'en' then title_en else title_uk end,
    'body', case when lang = 'en' then body_en else body_uk end))
  into msgs from push_tokens where user_id = p_user;
  if msgs is null then return; end if;
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := msgs,
    headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
  );
end $$;
revoke all on function public.push_to(uuid, text, text, text, text, jsonb) from public, anon, authenticated;

create or replace function public.first_name(p uuid) returns text
language sql stable security definer set search_path = public as $$
  select split_part(display_name, ' ', 1) from profiles where id = p;
$$;

create or replace function public.on_duel_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if tg_op = 'INSERT' then
    n := first_name(new.challenger);
    perform push_to(new.opponent,
      n || ' викликає вас на дуель ⚡', 'Ті самі 10 питань — хто набере більше?',
      n || ' challenges you to a duel ⚡', 'Same 10 questions — who scores more?',
      jsonb_build_object('type', 'duel', 'duel', new.id));
  elsif new.challenger_score is not null and new.opponent_score is not null
    and (old.challenger_score is null or old.opponent_score is null) then
    -- the player who finished second already sees the result on screen; tell the other one
    if old.challenger_score is null then
      n := first_name(new.challenger);
      perform push_to(new.opponent,
        'Дуель з ' || n || ': ' || new.opponent_score || ' : ' || new.challenger_score,
        case when new.opponent_score > new.challenger_score then 'Перемога! 🏆' when new.opponent_score < new.challenger_score then 'Цього разу ' || n || ' сильніше. Реванш?' else 'Нічия!' end,
        'Duel with ' || n || ': ' || new.opponent_score || ' : ' || new.challenger_score,
        case when new.opponent_score > new.challenger_score then 'You won! 🏆' when new.opponent_score < new.challenger_score then n || ' won this time. Rematch?' else 'Draw!' end,
        jsonb_build_object('type', 'duel_result', 'duel', new.id));
    else
      n := first_name(new.opponent);
      perform push_to(new.challenger,
        'Дуель з ' || n || ': ' || new.challenger_score || ' : ' || new.opponent_score,
        case when new.challenger_score > new.opponent_score then 'Перемога! 🏆' when new.challenger_score < new.opponent_score then 'Цього разу ' || n || ' сильніше. Реванш?' else 'Нічия!' end,
        'Duel with ' || n || ': ' || new.challenger_score || ' : ' || new.opponent_score,
        case when new.challenger_score > new.opponent_score then 'You won! 🏆' when new.challenger_score < new.opponent_score then n || ' won this time. Rematch?' else 'Draw!' end,
        jsonb_build_object('type', 'duel_result', 'duel', new.id));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists duel_push on public.duels;
create trigger duel_push after insert or update on public.duels for each row execute function public.on_duel_change();

create or replace function public.on_follow() returns trigger
language plpgsql security definer set search_path = public as $$
declare u text; n text;
begin
  select username, split_part(display_name, ' ', 1) into u, n from profiles where id = new.follower;
  perform push_to(new.followee,
    n || ' додав(ла) вас у друзі', 'Додайте у відповідь і змагайтесь у лізі',
    n || ' added you as a friend', 'Follow back and compete in the league',
    jsonb_build_object('type', 'follow', 'username', u));
  return new;
end $$;
drop trigger if exists follow_push on public.follows;
create trigger follow_push after insert on public.follows for each row execute function public.on_follow();
