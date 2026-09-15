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

drop policy if exists "Public can read listings" on public.listings;
drop policy if exists "Anon can write listings" on public.listings;
drop policy if exists "Anon can update listings" on public.listings;
drop policy if exists "Anon can delete listings" on public.listings;
drop policy if exists "Public can read media" on storage.objects;
drop policy if exists "Anon can upload media" on storage.objects;

-- Mobile app reads published listings anonymously
create policy "Public can read listings"
  on public.listings for select
  to anon, authenticated
  using (true);

-- ponytail: admin app has no auth yet and writes with the anon key,
-- so writes are open to anon too. Tighten to `authenticated` once
-- chalmers-admin gets a login flow.
create policy "Anon can write listings"
  on public.listings for insert
  to anon, authenticated
  with check (true);

create policy "Anon can update listings"
  on public.listings for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "Anon can delete listings"
  on public.listings for delete
  to anon, authenticated
  using (true);

create policy "Public can read media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media');

create policy "Anon can upload media"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'media');
