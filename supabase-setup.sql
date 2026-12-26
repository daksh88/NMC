insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery',
  'gallery',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.gallery_categories (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references public.gallery_categories(id),
  category_name text not null check (char_length(category_name) between 2 and 60),
  title text not null check (char_length(title) between 1 and 80),
  location text not null default '' check (char_length(location) <= 80),
  storage_path text not null unique check (storage_path ~ '^[A-Fa-f0-9-]+\.(jpg|png|webp)$'),
  created_at timestamptz not null default now()
);

insert into public.gallery_categories (id, name)
values
  ('houses', 'Residential Homes'),
  ('interiors', 'Premium Interiors'),
  ('schools', 'Schools & Institutes')
on conflict (id) do nothing;

alter table public.gallery_categories enable row level security;
alter table public.gallery_items enable row level security;

drop policy if exists "Public can read gallery categories" on public.gallery_categories;
create policy "Public can read gallery categories"
on public.gallery_categories for select
to anon, authenticated
using (true);

drop policy if exists "Anyone can create gallery categories" on public.gallery_categories;
create policy "Anyone can create gallery categories"
on public.gallery_categories for insert
to anon
with check (id ~ '^[a-z0-9-]+$' and char_length(name) between 2 and 60);

drop policy if exists "Public can read gallery items" on public.gallery_items;
create policy "Public can read gallery items"
on public.gallery_items for select
to anon, authenticated
using (true);

drop policy if exists "Anyone can create gallery items" on public.gallery_items;
create policy "Anyone can create gallery items"
on public.gallery_items for insert
to anon
with check (
  char_length(category_name) between 2 and 60
  and char_length(title) between 1 and 80
  and char_length(location) <= 80
  and storage_path ~ '^[A-Fa-f0-9-]+\.(jpg|png|webp)$'
);

drop policy if exists "Anyone can upload gallery images" on storage.objects;
create policy "Anyone can upload gallery images"
on storage.objects for insert
to anon
with check (
  bucket_id = 'gallery'
  and name ~ '^[A-Fa-f0-9-]+\.(jpg|png|webp)$'
  and (metadata ->> 'mimetype') in ('image/jpeg', 'image/png', 'image/webp')
);

grant select, insert on public.gallery_categories to anon, authenticated;
grant select, insert on public.gallery_items to anon, authenticated;

drop policy if exists "Gallery admins can delete gallery items" on public.gallery_items;
create policy "Gallery admins can delete gallery items"
on public.gallery_items for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

revoke delete on public.gallery_items from public, anon;
grant delete on public.gallery_items to authenticated;

drop policy if exists "Gallery admins can delete gallery images" on storage.objects;
create policy "Gallery admins can delete gallery images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'gallery'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

grant delete on storage.objects to authenticated;
revoke delete on storage.objects from public, anon;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gallery_categories'
  ) then
    alter publication supabase_realtime add table public.gallery_categories;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gallery_items'
  ) then
    alter publication supabase_realtime add table public.gallery_items;
  end if;
end
$$;
