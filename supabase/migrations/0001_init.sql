-- Profil pengguna, dibuat otomatis oleh trigger saat pendaftaran.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  country text not null default 'ID'
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Koleksi judul milik tiap pengguna.
create table public.titles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null check (type in ('film', 'series')),
  title text not null,
  year int,
  poster_url text,
  overview text,
  genres text[],
  tmdb_id bigint,
  status text not null default 'mau_ditonton'
    check (status in ('mau_ditonton', 'sedang_ditonton', 'selesai', 'dihentikan')),
  rating int check (rating is null or (rating between 1 and 10)),
  notes text,
  finished_on date,
  current_season int,
  current_episode int,
  total_seasons int,
  total_episodes int,
  availability jsonb,
  availability_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index titles_user_id_tmdb_id_key
  on public.titles (user_id, tmdb_id)
  where tmdb_id is not null;

alter table public.titles enable row level security;

create policy "titles_select_own" on public.titles
  for select to authenticated using (user_id = auth.uid());
create policy "titles_insert_own" on public.titles
  for insert to authenticated with check (user_id = auth.uid());
create policy "titles_update_own" on public.titles
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "titles_delete_own" on public.titles
  for delete to authenticated using (user_id = auth.uid());

-- Supabase sudah memberi grant default; ditulis eksplisit agar skema dapat dipulihkan ulang.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.titles to authenticated;
