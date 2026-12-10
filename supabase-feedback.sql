-- =====================================================================
--  Χάρτης Πανεπιστημιούπολης – αξιολόγηση της εφαρμογής από τους χρήστες
--  Εκτέλεση: Supabase → SQL Editor → New query → επικόλληση → Run
--  Χρειάζεται να έχει ήδη τρέξει το supabase-setup.sql (συνάρτηση is_route_admin).
--  Ανώνυμο: αστέρια, σχόλιο, γλώσσα, web/εφαρμογή, ώρα. Κανένα άλλο στοιχείο.
-- =====================================================================

create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  rating     smallint not null check (rating between 1 and 5),
  comment    text check (comment is null or char_length(comment) <= 1000),
  lang       text check (lang in ('el', 'en')),
  src        text not null default 'web' check (src in ('web', 'app')),
  status     text not null default 'new' check (status in ('new', 'read'))
);
create index if not exists feedback_created on public.feedback (created_at desc);

alter table public.feedback enable row level security;
grant insert on public.feedback to anon, authenticated;
grant select, update, delete on public.feedback to authenticated;
revoke select, update, delete on public.feedback from anon;

drop policy if exists "anyone sends feedback" on public.feedback;
create policy "anyone sends feedback" on public.feedback
  for insert to anon, authenticated
  with check (status = 'new' and created_at > now() - interval '1 minute' and created_at < now() + interval '1 minute');

drop policy if exists "admins read feedback" on public.feedback;
create policy "admins read feedback" on public.feedback
  for select to authenticated using (public.is_route_admin());

drop policy if exists "admins update feedback" on public.feedback;
create policy "admins update feedback" on public.feedback
  for update to authenticated using (public.is_route_admin()) with check (public.is_route_admin());

drop policy if exists "admins delete feedback" on public.feedback;
create policy "admins delete feedback" on public.feedback
  for delete to authenticated using (public.is_route_admin());
