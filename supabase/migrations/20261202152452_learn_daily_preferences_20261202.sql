create table public.learn_daily_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  language text not null check (language in ('en', 'ru')),
  word_target smallint not null default 5 check (word_target between 0 and 20),
  phrase_target smallint not null default 3 check (phrase_target between 0 and 20),
  activity_target smallint not null default 2 check (activity_target between 0 and 10),
  activity_modes text[] not null default array['writing', 'reading', 'grammar']::text[],
  preference text not null default 'new' check (preference in ('new', 'review')),
  updated_at timestamptz not null default now(),
  primary key (user_id, language),
  check (activity_modes <@ array['listening', 'dictation', 'writing', 'reading', 'grammar']::text[]),
  check (activity_target = 0 or cardinality(activity_modes) > 0)
);

alter table public.learn_daily_preferences enable row level security;
revoke all on table public.learn_daily_preferences from public, anon, authenticated;
grant select, insert, update on table public.learn_daily_preferences to authenticated;

create policy "Read own Learn daily preferences"
  on public.learn_daily_preferences for select to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy "Insert own Learn daily preferences"
  on public.learn_daily_preferences for insert to authenticated
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);

create policy "Update own Learn daily preferences"
  on public.learn_daily_preferences for update to authenticated
  using ((select auth.uid()) is not null and (select auth.uid()) = user_id)
  with check ((select auth.uid()) is not null and (select auth.uid()) = user_id);
