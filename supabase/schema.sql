-- Listings table for Arbetsmarknadsportal-chalmers-app
-- Matches columns read/written by services/DatabaseAdapter.ts and
-- chalmers-admin/src/services/ListingsRepository.ts

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid()
);

-- Idempotent: adds any column that's missing, leaves existing ones alone.
-- Safe to re-run even if the table was created earlier with a different shape.
alter table public.listings add column if not exists type text;
alter table public.listings add column if not exists "titleSv" text;
alter table public.listings add column if not exists "titleEn" text;
alter table public.listings add column if not exists "descriptionSv" text;
alter table public.listings add column if not exists "descriptionEn" text;
alter table public.listings add column if not exists company text;
alter table public.listings add column if not exists programs text[] default '{}';
alter table public.listings add column if not exists location text;
alter table public.listings add column if not exists status text default 'draft';
alter table public.listings add column if not exists "workFormat" text;
alter table public.listings add column if not exists "workLoad" text;
alter table public.listings add column if not exists keywords text;
alter table public.listings add column if not exists "applicationDeadline" timestamptz;
alter table public.listings add column if not exists term text;
alter table public.listings add column if not exists "eventStart" timestamptz;
alter table public.listings add column if not exists "eventEnd" timestamptz;
alter table public.listings add column if not exists "foodPreferences" boolean;
alter table public.listings add column if not exists "applicationUrl" text;
alter table public.listings add column if not exists "logoUrl" text;
alter table public.listings add column if not exists "coverUrl" text;
alter table public.listings add column if not exists "logoColor" text default '#CCCCCC';
alter table public.listings add column if not exists "coverColor" text;
alter table public.listings add column if not exists created_at timestamptz not null default now();

do $$ begin
  alter table public.listings add constraint listings_type_check
    check (type in ('event', 'thesis', 'job', 'mentorship'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.listings add constraint listings_status_check
    check (status in ('draft', 'published', 'archived'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.listings add constraint listings_workformat_check
    check ("workFormat" in ('remote', 'onsite', 'hybrid'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.listings add constraint listings_workload_check
    check ("workLoad" in ('full-time', 'part-time'));
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.listings add constraint listings_term_check
    check (term in ('HT', 'VT', 'Båda'));
exception when duplicate_object then null;
end $$;

-- Storage bucket used by ListingsRepository.uploadImage()
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

alter table public.listings enable row level security;

-- Old open policies (pre-login), dropped so re-running upgrades a live DB.
drop policy if exists "Public can read listings" on public.listings;
drop policy if exists "Anon can write listings" on public.listings;
drop policy if exists "Anon can update listings" on public.listings;
drop policy if exists "Anon can delete listings" on public.listings;
drop policy if exists "Public can read media" on storage.objects;
drop policy if exists "Anon can upload media" on storage.objects;

drop policy if exists "Public reads published listings" on public.listings;
drop policy if exists "Admins read all listings" on public.listings;
drop policy if exists "Admins write listings" on public.listings;
drop policy if exists "Admins update listings" on public.listings;
drop policy if exists "Admins delete listings" on public.listings;
drop policy if exists "Admins upload media" on storage.objects;

-- The mobile app reads with the anon key: published listings only, so
-- drafts and archived listings never leave the database.
create policy "Public reads published listings"
  on public.listings for select
  to anon
  using (status = 'published');

-- Admins = signed-in users of chalmers-admin. Accounts are created by
-- hand in the dashboard with sign-ups disabled (see README).
-- ponytail: any signed-in user counts as admin. If this Supabase project
-- ever lets students sign in too, add an admins table and check
-- auth.uid() against it in these policies.
create policy "Admins read all listings"
  on public.listings for select
  to authenticated
  using (true);

create policy "Admins write listings"
  on public.listings for insert
  to authenticated
  with check (true);

create policy "Admins update listings"
  on public.listings for update
  to authenticated
  using (true)
  with check (true);

create policy "Admins delete listings"
  on public.listings for delete
  to authenticated
  using (true);

-- The bucket is public, so images are served by URL without a read
-- policy; only admins may upload.
create policy "Admins upload media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');
