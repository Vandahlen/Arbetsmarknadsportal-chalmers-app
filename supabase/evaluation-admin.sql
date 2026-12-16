-- Lets listing admins (public.listing_admins, see schema.sql) run the
-- weekly evaluation from chalmers-admin: see every question, switch
-- questions on/off and read the anonymous responses.
-- Run after schema.sql here and agila-chalmers-app/supabase/schema.sql.
-- Safe to re-run.

drop policy if exists "Admins read questions" on public.evaluation_questions;
drop policy if exists "Admins update questions" on public.evaluation_questions;
drop policy if exists "Admins read responses" on public.evaluation_responses;

create policy "Admins read questions"
  on public.evaluation_questions for select
  to authenticated
  using ((select public.is_listing_admin()));

create policy "Admins update questions"
  on public.evaluation_questions for update
  to authenticated
  using ((select public.is_listing_admin()))
  with check ((select public.is_listing_admin()));

create policy "Admins read responses"
  on public.evaluation_responses for select
  to authenticated
  using ((select public.is_listing_admin()));
