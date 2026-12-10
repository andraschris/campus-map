-- =====================================================================
--  Χάρτης Πανεπιστημιούπολης – στατιστικά προβολών / πλοηγήσεων
--  Εκτέλεση: Supabase → SQL Editor → New query → επικόλληση → Run
--  Χρειάζεται να έχει ήδη τρέξει το supabase-setup.sql (συνάρτηση is_route_admin).
--  Δεν αποθηκεύεται κανένα προσωπικό στοιχείο: μόνο σημείο, είδος, πηγή, ώρα.
-- =====================================================================

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  place_id   text not null check (char_length(place_id) between 1 and 80),
  kind       text not null check (kind in ('view', 'nav', 'arrive', 'link')),
  src        text not null default 'web' check (src in ('web', 'app'))
);
create index if not exists events_created on public.events (created_at);
create index if not exists events_place on public.events (place_id, created_at);

alter table public.events enable row level security;
grant insert on public.events to anon, authenticated;     -- οι χρήστες μόνο προσθέτουν
revoke select, update, delete on public.events from anon;

drop policy if exists "anyone adds events" on public.events;
create policy "anyone adds events" on public.events
  for insert to anon, authenticated
  with check (created_at > now() - interval '1 minute' and created_at < now() + interval '1 minute');

drop policy if exists "admins read events" on public.events;
create policy "admins read events" on public.events
  for select to authenticated using (public.is_route_admin());

-- Ανά ημέρα (ώρα Ελλάδας), μόνο για διαχειριστή
create or replace function public.stats_daily(p_from date, p_to date)
returns table (day date, place_id text, kind text, n bigint)
language sql stable security definer set search_path = public as $$
  select (e.created_at at time zone 'Europe/Athens')::date, e.place_id, e.kind, count(*)
  from public.events e
  where public.is_route_admin()
    and e.created_at >= (p_from::timestamp at time zone 'Europe/Athens')
    and e.created_at <  ((p_to + 1)::timestamp at time zone 'Europe/Athens')
  group by 1, 2, 3 order by 1;
$$;

-- Ανά μήνα, μόνο για διαχειριστή
create or replace function public.stats_monthly(p_from date, p_to date)
returns table (month date, place_id text, kind text, n bigint)
language sql stable security definer set search_path = public as $$
  select date_trunc('month', e.created_at at time zone 'Europe/Athens')::date, e.place_id, e.kind, count(*)
  from public.events e
  where public.is_route_admin()
    and e.created_at >= (p_from::timestamp at time zone 'Europe/Athens')
    and e.created_at <  ((p_to + 1)::timestamp at time zone 'Europe/Athens')
  group by 1, 2, 3 order by 1;
$$;

revoke all on function public.stats_daily(date, date) from public;
revoke all on function public.stats_monthly(date, date) from public;
grant execute on function public.stats_daily(date, date) to authenticated;
grant execute on function public.stats_monthly(date, date) to authenticated;
