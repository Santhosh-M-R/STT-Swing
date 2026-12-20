-- STT Swing schema
-- Run this once in the Supabase SQL editor (Project → SQL → New query).
-- Then, in Authentication → URL configuration, add http://localhost:5173
-- as the Site URL and as a Redirect URL.
-- Email confirmation can stay on. Sign-in on the app uses the WhatsApp number;
-- Supabase still stores the mail id as the login email.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  email text not null,
  whatsapp text not null unique check (whatsapp ~ '^[6-9][0-9]{9}$'),
  capital numeric not null check (capital > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_date date not null,
  stock_name text not null check (char_length(trim(stock_name)) between 1 and 40),
  qty numeric not null check (qty > 0),
  entry_price numeric not null check (entry_price > 0),
  exit_price numeric check (exit_price is null or exit_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists positions_user_date_idx
  on public.positions (user_id, entry_date desc, created_at desc);

alter table public.profiles enable row level security;
alter table public.positions enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.positions to authenticated;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "read own positions" on public.positions;
create policy "read own positions"
  on public.positions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "insert own positions" on public.positions;
create policy "insert own positions"
  on public.positions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "update own positions" on public.positions;
create policy "update own positions"
  on public.positions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "delete own positions" on public.positions;
create policy "delete own positions"
  on public.positions for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, whatsapp, capital)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'mail', new.email),
    coalesce(new.raw_user_meta_data->>'whatsapp', ''),
    coalesce((new.raw_user_meta_data->>'capital')::numeric, 0)
  );
  return new;
exception
  when unique_violation then
    raise exception 'This WhatsApp number is already registered';
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists positions_touch on public.positions;
create trigger positions_touch
  before update on public.positions
  for each row execute function public.touch_updated_at();

-- Used by the sign-in page to turn a WhatsApp number into the account email.
create or replace function public.email_for_whatsapp(phone text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email from public.profiles where whatsapp = phone limit 1;
$$;

create or replace function public.whatsapp_taken(phone text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles where whatsapp = phone);
$$;

revoke all on function public.handle_new_user() from public;
revoke all on function public.touch_updated_at() from public;
revoke all on function public.email_for_whatsapp(text) from public;
revoke all on function public.whatsapp_taken(text) from public;
grant execute on function public.email_for_whatsapp(text) to anon, authenticated;
grant execute on function public.whatsapp_taken(text) to anon, authenticated;
