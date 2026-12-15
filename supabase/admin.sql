-- PANEL DE ADMINISTRACIÓN (datos agregados). Pégalo en Supabase → SQL Editor → Run.
-- ANTES de ejecutar: ya incluye el correo de administrador (arcarons@hotmail.es).

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;   -- sin políticas: nadie la lee desde el móvil

create table if not exists public.usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  c jsonb not null default '{}'::jsonb,
  primary key (user_id, day)
);
alter table public.usage_daily enable row level security;  -- sin políticas: solo se escribe con usage_ping

-- el móvil envía UNA vez al día contadores (no el contenido de entrenos ni comidas)
create or replace function public.usage_ping(p_day date, p_c jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if length(p_c::text) > 600 then raise exception 'demasiado grande'; end if;
  insert into public.usage_daily(user_id, day, c) values (auth.uid(), p_day, p_c)
  on conflict (user_id, day) do update set c = excluded.c;
end $$;
grant execute on function public.usage_ping(date, jsonb) to authenticated;

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_stats(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare r jsonb; d int := least(greatest(coalesce(p_days, 30), 7), 90);
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  select jsonb_build_object(
    'users',      (select count(*) from auth.users),
    'new7',       (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'new30',      (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'onboarded',  (select count(*) from auth.users where raw_user_meta_data->>'onboard' = 'done'),
    'pro',        (select count(*) from auth.users where raw_app_meta_data->>'plan' = 'pro'),
    'banned',     (select count(*) from auth.users where banned_until > now()),
    'dau',        (select count(distinct user_id) from public.usage_daily where day = current_date),
    'wau',        (select count(distinct user_id) from public.usage_daily where day > current_date - 7),
    'mau',        (select count(distinct user_id) from public.usage_daily where day > current_date - 30),
    'signups',    coalesce((select jsonb_agg(jsonb_build_object('d', g::date, 'n', (select count(*) from auth.users u where u.created_at::date = g::date)) order by g)
                   from generate_series(current_date - (d - 1), current_date, interval '1 day') g), '[]'::jsonb),
    'activity',   coalesce((select jsonb_agg(jsonb_build_object('d', g::date,
                     'users', (select count(*) from public.usage_daily x where x.day = g::date),
                     'sessions', (select coalesce(sum((c->>'sessions')::int), 0) from public.usage_daily x where x.day = g::date),
                     'meals', (select coalesce(sum((c->>'meals')::int), 0) from public.usage_daily x where x.day = g::date)) order by g)
                   from generate_series(current_date - (d - 1), current_date, interval '1 day') g), '[]'::jsonb),
    'ai',         coalesce((select jsonb_agg(jsonb_build_object('d', day, 'n', n) order by day) from public.ai_usage_global where day > current_date - d), '[]'::jsonb),
    'goals',      coalesce((select jsonb_object_agg(coalesce(goal, '?'), n) from (select c->>'goal' as goal, count(*) n from (select distinct on (user_id) c from public.usage_daily order by user_id, day desc) l group by 1) t), '{}'::jsonb),
    'faq',        coalesce((select jsonb_agg(jsonb_build_object('q', q, 'hits', hits, 'up', up, 'down', down)) from (select q, hits, up, down from public.ai_faq order by hits desc limit 10) f), '[]'::jsonb),
    'faq_n',      (select count(*) from public.ai_faq)
  ) into r;
  return r;
end $$;
grant execute on function public.admin_stats(int) to authenticated;

-- lista de cuentas (correo, alta, última actividad, plan, uso de IA)
create or replace function public.admin_users(p_limit int default 100) returns jsonb
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  return coalesce((select jsonb_agg(x) from (
    select u.email, u.created_at, u.raw_user_meta_data->>'onboard' as onboard,
           coalesce(u.raw_app_meta_data->>'plan', 'free') as plan, (u.banned_until > now()) as banned,
           (select max(day) from public.usage_daily d where d.user_id = u.id) as last_day,
           (select coalesce(sum(n), 0) from public.ai_usage a where a.user_id = u.id) as ai_total
    from auth.users u order by u.created_at desc limit least(greatest(coalesce(p_limit, 100), 1), 500)) x), '[]'::jsonb);
end $$;
grant execute on function public.admin_users(int) to authenticated;

-- pasar una cuenta a Pro / Gratis
create or replace function public.admin_set_plan(p_email text, p_plan text) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  if p_plan not in ('free', 'pro') then raise exception 'plan no válido'; end if;
  update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('plan', p_plan) where lower(email) = lower(p_email);
end $$;
grant execute on function public.admin_set_plan(text, text) to authenticated;

-- suspender / reactivar una cuenta
create or replace function public.admin_ban(p_email text, p_on boolean) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'no autorizado'; end if;
  update auth.users set banned_until = case when p_on then now() + interval '100 years' else null end where lower(email) = lower(p_email) and id <> auth.uid();
end $$;
grant execute on function public.admin_ban(text, boolean) to authenticated;

-- ⬇⬇ Administrador ⬇⬇
insert into public.admins(user_id) select id from auth.users where lower(email) = lower('arcarons@hotmail.es') on conflict do nothing;
