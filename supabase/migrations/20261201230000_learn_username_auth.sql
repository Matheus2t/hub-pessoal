-- Username index for Learn accounts. Auth identities and passwords remain in Supabase Auth.
create table if not exists public.learn_usernames (
  id uuid primary key default gen_random_uuid(),
  normalized_username text not null unique check (normalized_username ~ '^[a-z0-9_-]{3,32}$'),
  display_username text not null check (char_length(display_username) between 3 and 32),
  user_id uuid unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.learn_usernames enable row level security;
revoke all on table public.learn_usernames from anon, authenticated;
grant all on table public.learn_usernames to service_role;

create table if not exists public.learn_signup_limits (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0)
);

alter table public.learn_signup_limits enable row level security;
revoke all on table public.learn_signup_limits from anon, authenticated;
grant all on table public.learn_signup_limits to service_role;

create or replace function public.consume_learn_signup_attempt(p_fingerprint text)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_attempts integer;
begin
  if p_fingerprint !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid fingerprint';
  end if;

  insert into public.learn_signup_limits as limits (fingerprint, window_started_at, attempts)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update
  set window_started_at = case
        when limits.window_started_at <= now() - interval '1 hour' then now()
        else limits.window_started_at
      end,
      attempts = case
        when limits.window_started_at <= now() - interval '1 hour' then 1
        else limits.attempts + 1
      end
  returning attempts into current_attempts;

  return current_attempts;
end;
$$;

revoke all on function public.consume_learn_signup_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_learn_signup_attempt(text) to service_role;
