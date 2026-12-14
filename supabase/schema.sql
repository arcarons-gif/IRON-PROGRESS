-- IRON PROGRESS · esquema de Supabase
-- Pégalo entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.

create table if not exists public.user_data (
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  key        text   not null,
  data       jsonb  not null,
  ts         bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_data enable row level security;

drop policy if exists "ver lo mio" on public.user_data;
drop policy if exists "crear lo mio" on public.user_data;
drop policy if exists "cambiar lo mio" on public.user_data;
drop policy if exists "borrar lo mio" on public.user_data;
create policy "ver lo mio"     on public.user_data for select using (auth.uid() = user_id);
create policy "crear lo mio"   on public.user_data for insert with check (auth.uid() = user_id);
create policy "cambiar lo mio" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "borrar lo mio"  on public.user_data for delete using (auth.uid() = user_id);

-- Borrar la propia cuenta (derecho de supresión del RGPD). Borra también sus datos (on delete cascade).
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
