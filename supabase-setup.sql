-- =====================================================================
--  Χάρτης Πανεπιστημιούπολης – βάση για τις διαδρομές χρηστών (Supabase)
--  Εκτέλεση: Supabase → SQL Editor → New query → επικόλληση → Run
--  ΠΡΙΝ το τρέξετε: αλλάξτε το email του διαχειριστή στο βήμα 2.
-- =====================================================================

-- 1. Πίνακας διαδρομών
create table if not exists public.routes (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  place_id    text not null check (char_length(place_id) between 1 and 80),
  start_label text not null check (char_length(start_label) between 2 and 120),
  start_lat   double precision not null check (start_lat between -90 and 90),
  start_lng   double precision not null check (start_lng between -180 and 180),
  points      jsonb not null check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) between 2 and 4000),
  distance_m  integer check (distance_m between 0 and 50000),
  duration_s  integer check (duration_s between 0 and 86400),
  lang        text check (lang in ('el', 'en')),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected'))
);
create index if not exists routes_place_status on public.routes (place_id, status);

-- 2. Διαχειριστές που εγκρίνουν (δεν διαβάζεται από το δημόσιο API)
create table if not exists public.route_admins (email text primary key);
alter table public.route_admins enable row level security;
insert into public.route_admins (email) values ('ΤΟ-EMAIL-ΣΑΣ@example.com')   -- ← ΑΛΛΑΞΤΕ ΤΟ
on conflict do nothing;

create or replace function public.is_route_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.route_admins
                 where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_route_admin() from public;
grant execute on function public.is_route_admin() to anon, authenticated;

-- 3. Δικαιώματα και Row Level Security
alter table public.routes enable row level security;
grant select, insert on public.routes to anon, authenticated;
grant update, delete on public.routes to authenticated;

drop policy if exists "users add routes as pending" on public.routes;
create policy "users add routes as pending" on public.routes
  for insert to anon, authenticated
  with check (status = 'pending');                 -- για αυτόματη δημοσίευση χωρίς έγκριση: status in ('pending','approved')

drop policy if exists "everyone reads approved" on public.routes;
create policy "everyone reads approved" on public.routes
  for select to anon, authenticated
  using (status = 'approved' or public.is_route_admin());

drop policy if exists "admins update" on public.routes;
create policy "admins update" on public.routes
  for update to authenticated
  using (public.is_route_admin()) with check (public.is_route_admin());

drop policy if exists "admins delete" on public.routes;
create policy "admins delete" on public.routes
  for delete to authenticated
  using (public.is_route_admin());
