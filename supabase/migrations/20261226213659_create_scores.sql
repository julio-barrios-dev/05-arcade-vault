-- Partidas guardadas. El navegador elige el `id`: así, reintentar un envío no duplica el puntaje.
create table public.scores (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  game_id text not null references public.games (id),
  score integer not null,
  created_at timestamptz not null default now(),
  constraint scores_score_positive check (score > 0)
);

create index scores_ranking_idx on public.scores (game_id, score desc, created_at, id);
create index scores_player_idx on public.scores (player_id, game_id, score desc);
create index scores_recent_idx on public.scores (created_at desc);

alter table public.scores enable row level security;

-- Los permisos no dependen de los valores por defecto del proyecto.
-- Sin permiso sobre `player_id` y `created_at`, nadie puede elegir el jugador ni la fecha.
revoke all on table public.scores from public, anon, authenticated, service_role;
grant select on table public.scores to anon, authenticated, service_role;
grant insert (id, game_id, score) on table public.scores to authenticated;

create policy "Cualquiera puede leer los puntajes"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "Cada jugador guarda solo sus puntajes"
  on public.scores for insert
  to authenticated
  with check ((select auth.uid()) = player_id);

-- AV001: el puntaje no es válido para ese juego. AV002: demasiados envíos seguidos.
create function private.validate_score()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.games
    where id = new.game_id
      and playable
      and new.score <= max_score
      and new.score % score_step = 0
  ) then
    raise exception 'El puntaje no es válido para este juego.' using errcode = 'AV001';
  end if;

  -- De a un envío por jugador: dos simultáneos no pueden saltarse el límite.
  perform pg_advisory_xact_lock(hashtextextended(new.player_id::text, 0));

  if (
    select count(*)
    from public.scores
    where player_id = new.player_id
      and created_at > now() - interval '60 seconds'
  ) >= 10 then
    raise exception 'Demasiados puntajes en un minuto.' using errcode = 'AV002';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_score() from public, anon, authenticated, service_role;

create trigger on_score_insert
  before insert on public.scores
  for each row execute function private.validate_score();

-- Todas las partidas con su puesto dentro del juego. En un empate gana quien llegó primero.
create view public.ranked_scores
with (security_invoker = true)
as
select
  s.id,
  s.game_id,
  s.player_id,
  p.username,
  s.score,
  s.created_at,
  row_number() over (
    partition by s.game_id
    order by s.score desc, s.created_at, s.id
  ) as rank
from public.scores s
join public.profiles p on p.id = s.player_id;

-- Una fila por juego, aunque no tenga puntajes.
create view public.game_stats
with (security_invoker = true)
as
select
  g.id as game_id,
  max(s.score) as best,
  count(s.id) as plays
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

-- Suma de la mejor marca de cada jugador en cada juego.
create view public.top_players
with (security_invoker = true)
as
select
  t.player_id,
  p.username,
  t.score,
  row_number() over (order by t.score desc, p.username) as rank
from (
  select b.player_id, sum(b.best) as score
  from (
    select player_id, game_id, max(score) as best
    from public.scores
    group by player_id, game_id
  ) b
  group by b.player_id
) t
join public.profiles p on p.id = t.player_id;

revoke all on table public.ranked_scores, public.game_stats, public.top_players
  from public, anon, authenticated, service_role;
grant select on table public.ranked_scores, public.game_stats, public.top_players
  to anon, authenticated, service_role;
