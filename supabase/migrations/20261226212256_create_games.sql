-- Catálogo de juegos. La mejor puntuación y las partidas no se guardan: se calculan desde los puntajes.
create table public.games (
  id text primary key, -- segmento [id] de la URL
  title text not null,
  short text not null,
  long text not null,
  cat text not null,
  cover text not null, -- clase CSS de app/arcade-vault.css
  color text not null,
  sort_order integer not null unique,
  playable boolean not null default false,
  max_score integer, -- puntaje máximo aceptado
  score_step integer not null default 1, -- los puntajes son múltiplos de este valor
  created_at timestamptz not null default now(),
  constraint games_id_format check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint games_cat_valid check (cat in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  constraint games_color_valid check (color in ('cyan', 'magenta', 'yellow', 'green')),
  constraint games_max_score_positive check (max_score > 0),
  constraint games_score_step_positive check (score_step > 0),
  constraint games_playable_has_max check (not playable or max_score is not null)
);

alter table public.games enable row level security;

-- Los permisos no dependen de los valores por defecto del proyecto.
revoke all on table public.games from public, anon, authenticated, service_role;
grant select on table public.games to anon, authenticated, service_role;

create policy "Cualquiera puede leer los juegos"
  on public.games for select
  to anon, authenticated
  using (true);

insert into public.games
  (id, title, short, long, cat, cover, color, sort_order, playable, max_score, score_step)
values
  (
    'bloque-buster',
    'BLOQUE BUSTER',
    'Rebota la pelota y destruye muros de neón.',
    'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?',
    'ARCADE', 'cover-bricks', 'cyan', 1, false, null, 1
  ),
  (
    'caida',
    'CAÍDA',
    'Encaja las piezas antes de que el techo te aplaste.',
    'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.',
    'PUZZLE', 'cover-tetro', 'magenta', 2, false, null, 1
  ),
  (
    'serpentina',
    'SERPENTINA',
    'Crece sin morder tu propia cola.',
    'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
    'ARCADE', 'cover-snake', 'green', 3, false, null, 1
  ),
  (
    'gloton',
    'GLOTÓN',
    'Devora puntos y escapa de los fantasmas.',
    'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.',
    'ARCADE', 'cover-glot', 'yellow', 4, false, null, 1
  ),
  (
    'invasores',
    'INVASORES',
    'Defiende el planeta de filas alienígenas.',
    'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.',
    'SHOOTER', 'cover-invaders', 'green', 5, false, null, 1
  ),
  (
    'rocas',
    'ROCAS',
    'Pulveriza asteroides en gravedad cero.',
    'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Atrapa el potenciador y dispara triple por unos segundos.',
    'SHOOTER', 'cover-rocas', 'yellow', 6, true, 1000000, 10
  ),
  (
    'ranaria',
    'RANARIA',
    'Cruza la autopista de pixeles.',
    'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.',
    'ARCADE', 'cover-rana', 'green', 7, false, null, 1
  ),
  (
    'duelo-pixel',
    'DUELO PIXEL',
    'Dos paletas. Una pelota. Reflejos máximos.',
    'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.',
    'VERSUS', 'cover-duelo', 'cyan', 8, false, null, 1
  );
