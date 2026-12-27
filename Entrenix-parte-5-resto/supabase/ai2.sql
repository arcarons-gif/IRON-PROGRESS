-- Memoria de respuestas + tope global de gasto. Pégalo en Supabase → SQL Editor → Run (después de ai.sql).
create extension if not exists vector with schema extensions;

create table if not exists public.ai_faq (
  id bigserial primary key,
  q text not null,
  a text not null,
  emb extensions.vector(384) not null,
  hits int not null default 0,
  up int not null default 0,
  down int not null default 0,
  approved boolean not null default true,      -- ponlo en false para retirar una respuesta mala
  created_at timestamptz not null default now()
);
alter table public.ai_faq enable row level security;       -- sin políticas: solo la función del servidor
create index if not exists ai_faq_emb on public.ai_faq using hnsw (emb extensions.vector_cosine_ops);

create table if not exists public.ai_faq_votes (
  user_id uuid not null references auth.users(id) on delete cascade,
  faq_id bigint not null references public.ai_faq(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  primary key (user_id, faq_id)
);
alter table public.ai_faq_votes enable row level security;

create table if not exists public.ai_usage_global (day date primary key, n int not null default 0);
alter table public.ai_usage_global enable row level security;

-- busca la respuesta más parecida (y suma una visita)
create or replace function public.ai_faq_match(p_emb extensions.vector(384), p_thr float)
returns table(id bigint, a text) language sql security definer set search_path = public, extensions as $$
  with m as (
    select f.id, 1 - (f.emb <=> p_emb) as sim from public.ai_faq f
    where f.approved and (f.down < 2 or f.up >= f.down * 2)
    order by f.emb <=> p_emb limit 1)
  update public.ai_faq f set hits = f.hits + 1 from m
  where f.id = m.id and m.sim >= p_thr returning f.id, f.a;
$$;

create or replace function public.ai_faq_vote(p_user uuid, p_id bigint, p_vote int) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.ai_faq_votes(user_id, faq_id, vote) values (p_user, p_id, p_vote)
    on conflict (user_id, faq_id) do update set vote = excluded.vote;
  update public.ai_faq set
    up = (select count(*) from public.ai_faq_votes where faq_id = p_id and vote = 1),
    down = (select count(*) from public.ai_faq_votes where faq_id = p_id and vote = -1)
  where id = p_id;
end $$;

create or replace function public.ai_hit_global(p_day date) returns int
language sql security definer set search_path = public as $$
  insert into public.ai_usage_global(day, n) values (p_day, 1)
  on conflict (day) do update set n = public.ai_usage_global.n + 1 returning n;
$$;

revoke all on function public.ai_faq_match(extensions.vector, float) from public, anon, authenticated;
revoke all on function public.ai_faq_vote(uuid, bigint, int) from public, anon, authenticated;
revoke all on function public.ai_hit_global(date) from public, anon, authenticated;
