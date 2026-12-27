-- Contador de uso del entrenador (chat). Pégalo en Supabase → SQL Editor → Run.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;   -- sin políticas: el móvil no puede leer ni escribir; solo la función del servidor
create or replace function public.ai_hit(p_user uuid, p_day date) returns int
language sql security definer set search_path = public as $$
  insert into public.ai_usage(user_id, day, n) values (p_user, p_day, 1)
  on conflict (user_id, day) do update set n = public.ai_usage.n + 1
  returning n;
$$;
revoke all on function public.ai_hit(uuid, date) from public, anon, authenticated;   -- solo el servidor (service_role) puede llamarla
