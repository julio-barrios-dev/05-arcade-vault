# SPEC 06 — Catálogo de juegos y leaderboard

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 04, SPEC 05
> **Fecha:** 2026-12-26
> **Objetivo:** Guardar en Supabase el catálogo de juegos y los puntajes de ROCAS, y mostrar rankings reales en todo el sitio.

## Alcance

**Incluye:**

- Tabla `games` con los 8 juegos actuales. Reemplaza la lista de `lib/games.ts`.
- Tabla `scores` con las partidas guardadas.
- Guardado automático del puntaje al terminar una partida de ROCAS con sesión iniciada.
- Validación básica de cada puntaje en la base de datos.
- Rankings reales en el Salón de la Fama y en el detalle de cada juego.
- Mejor puntuación en las tarjetas de la Biblioteca y en el detalle, y contador de partidas en el detalle.
- Puntuaciones recientes y mejores jugadores reales en el Inicio.
- Invitación a entrar para quien termina una partida de ROCAS como invitado.

**Fuera de alcance (para futuros specs):**

- Guardar el puntaje de un invitado después de que inicia sesión.
- Rankings en vivo con Supabase Realtime.
- Registro del inicio de cada partida y otras protecciones avanzadas contra trampas.
- Puntajes de los 7 juegos simulados.
- Rankings por día, semana o mes.
- Paginación de los rankings.
- Panel para administrar juegos o borrar puntajes.
- Página de perfil con el historial del jugador.

## Modelo de datos

### Tabla `games`

```sql
create table public.games (
  id text primary key,                  -- segmento [id] de la URL
  title text not null,
  short text not null,
  long text not null,
  cat text not null,                    -- ARCADE, PUZZLE, SHOOTER o VERSUS
  cover text not null,                  -- clase CSS, p. ej. 'cover-rocas'
  color text not null,                  -- cyan, magenta, yellow o green
  sort_order integer not null unique,
  playable boolean not null default false,
  max_score integer,                    -- puntaje máximo aceptado
  score_step integer not null default 1, -- los puntajes son múltiplos de este valor
  created_at timestamptz not null default now(),
  constraint games_id_format check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint games_cat_valid check (cat in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  constraint games_color_valid check (color in ('cyan', 'magenta', 'yellow', 'green')),
  constraint games_max_score_positive check (max_score > 0),
  constraint games_score_step_positive check (score_step > 0),
  constraint games_playable_has_max check (not playable or max_score is not null)
);
```

- La migración carga los 8 juegos con los textos y el orden actuales de `lib/games.ts`.
- ROCAS es el único con `playable = true`. Lleva `max_score = 1000000` y `score_step = 10`.
- `best` y `plays` no se guardan: se calculan desde `scores`.

### Tabla `scores`

```sql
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
```

El navegador genera el `id` una vez por partida. Así, reintentar un envío no duplica el puntaje.

### Permisos

| Elemento | Lectura                  | Escritura desde la app                                             |
| -------- | ------------------------ | ------------------------------------------------------------------ |
| `games`  | `anon` y `authenticated` | Ninguna                                                            |
| `scores` | `anon` y `authenticated` | `authenticated` inserta solo las columnas `id`, `game_id`, `score` |
| Vistas   | `anon` y `authenticated` | Ninguna                                                            |

- Las dos tablas tienen RLS activado.
- La política de inserción exige `(select auth.uid()) = player_id`.
- Sin permiso sobre `player_id` y `created_at`, nadie puede elegir el jugador ni la fecha.
- Nadie puede modificar ni borrar puntajes desde la app.

### Validación de puntajes

El trigger `on_score_insert` llama a `private.validate_score()` antes de cada inserción.
La función es `security invoker` y tiene `search_path` vacío.
Bloquea los envíos simultáneos del mismo jugador con `pg_advisory_xact_lock`, para que no puedan saltarse el límite.

| Regla                                                             | `errcode` si no se cumple |
| ----------------------------------------------------------------- | ------------------------- |
| El juego tiene `playable = true`                                  | `AV001`                   |
| El puntaje no supera `max_score` y es múltiplo de `score_step`    | `AV001`                   |
| El jugador guardó menos de 10 puntajes en los últimos 60 segundos | `AV002`                   |

### Vistas

Las tres llevan `security_invoker = true`.

| Vista           | Columnas                                                                | Contenido                                                       |
| --------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| `ranked_scores` | `id`, `game_id`, `player_id`, `username`, `score`, `created_at`, `rank` | Todas las partidas, con su puesto dentro del juego              |
| `game_stats`    | `game_id`, `best`, `plays`                                              | Mejor puntaje y partidas guardadas, con una fila por cada juego |
| `top_players`   | `player_id`, `username`, `score`, `rank`                                | Suma de la mejor marca de cada jugador en cada juego            |

- En `ranked_scores`, los empates se ordenan por `created_at` y luego por `id`: gana quien llegó primero.
- En `top_players`, los empates se ordenan por `username`.
- En `game_stats`, un juego sin puntajes tiene `best` nulo y `plays` en 0.

### Código

`lib/games.ts` conserva los tipos y `CATS`, y pierde `GAMES` y `getGame`:

```ts
export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: GameColor;
  playable: boolean;
};
```

`lib/catalog.ts` es nuevo y solo se usa en el servidor:

```ts
export async function getGames(): Promise<Game[]>; // ordenados por sort_order
export async function getGame(id: string): Promise<Game | undefined>;
```

`lib/scores.ts` reemplaza los puntajes inventados y se usa en el navegador:

```ts
export type ScoreRow = { id: string; rank: number; name: string; score: number; date: string };
export type GameStats = { best: number | null; plays: number };
export type TopPlayer = { rank: number; name: string; score: number };
export type RecentScore = {
  id: string;
  name: string;
  game: string; // título del juego
  color: GameColor;
  score: number;
  date: string; // ISO 8601, como en ScoreRow
};

export type SaveResult =
  | { status: "saved" }
  | { status: "rejected" } // AV001
  | { status: "too-many" } // AV002
  | { status: "error" };
```

`SessionUser`, en `lib/session.ts`, suma `id: string`, tomado de `session.user.id`. Sirve para buscar la mejor marca propia.

### Textos

| Lugar y caso                         | Texto                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| Ranking, mientras carga              | `CARGANDO…`                                                                           |
| Ranking vacío de un juego jugable    | `TODAVÍA NO HAY PUNTUACIONES. ESTRENA LA TABLA.`                                      |
| Ranking de un juego simulado         | `ESTE JUEGO TODAVÍA NO GUARDA PUNTUACIONES.`                                          |
| Ranking con falla                    | `NO PUDIMOS CARGAR LAS PUNTUACIONES.` y botón `REINTENTAR`                            |
| Listas del Inicio, sin puntajes      | `TODAVÍA NO HAY PUNTUACIONES.`                                                        |
| Modal, mientras guarda               | `GUARDANDO…`                                                                          |
| Modal, guardado                      | `▸ PUNTUACIÓN GUARDADA_`                                                              |
| Modal, con 0 puntos                  | `SIN PUNTOS NO HAY MARCA QUE GUARDAR.`                                                |
| Modal, falla de conexión             | `NO PUDIMOS GUARDAR TU PUNTUACIÓN.` y botón `REINTENTAR`                              |
| Modal, demasiados envíos (`AV002`)   | `DEMASIADAS PARTIDAS SEGUIDAS. ESPERA UN MINUTO.` y botón `REINTENTAR`                |
| Modal, puntaje rechazado (`AV001`)   | `ESTA PUNTUACIÓN NO ES VÁLIDA.`                                                       |
| Modal de ROCAS, invitado             | `ENTRA PARA GUARDAR TUS PRÓXIMAS PUNTUACIONES.` con `CREAR CUENTA` e `INICIAR SESIÓN` |
| Modal de un juego simulado           | `ESTE JUEGO TODAVÍA NO GUARDA PUNTUACIONES.`                                          |
| Página que no puede leer el catálogo | `NO PUDIMOS CONECTAR CON EL VAULT.` y botón `REINTENTAR`                              |

La mejor puntuación muestra `—` mientras carga, si falla y si no hay puntajes.
El contador de partidas muestra `—` mientras carga y si falla, y `0` si no hay partidas.

## Archivos

**Nuevos:**

- `supabase/migrations/<versión>_create_games.sql`
- `supabase/migrations/<versión>_create_scores.sql`
- `lib/catalog.ts`: lectura del catálogo en el servidor, con caché.
- `lib/use-remote.ts`: hook para cargar datos en el navegador, con sus estados de carga, error y reintento.
- `components/live-activity.tsx`: sección «Actividad en vivo», extraída de `components/home.tsx`.
- `app/error.tsx`: pantalla de falla con reintento.

**Modificados:**

- `lib/games.ts`, `lib/scores.ts`, `lib/session.ts` y `lib/supabase/database.types.ts`.
- `app/page.tsx`, `app/juegos/page.tsx`, `app/juegos/[id]/page.tsx`, `app/juegos/[id]/jugar/page.tsx` y `app/salon/page.tsx`: leen el catálogo y lo pasan a los componentes.
- `components/home.tsx`, `components/library.tsx`, `components/game-card.tsx`, `components/game-detail.tsx` y `components/hall-of-fame.tsx`.
- `components/game-player.tsx` y `components/game-over-modal.tsx`.
- `app/arcade-vault.css`: mensajes de los rankings y del modal.
- `CLAUDE.md`: estado, catálogo, puntajes y requisito de conexión al compilar.

**Eliminados:**

- `lib/activity.ts`.

`lib/rocas.ts`, `components/rocas-screen.tsx` y `references/` no se modifican. No se agregan dependencias.

## Plan de implementación

1. **Tabla `games`.** Escribir y aplicar la migración con la tabla, los permisos y los 8 juegos.
   - Regenerar `lib/supabase/database.types.ts` y revisar `get_advisors`.
   - La app sigue usando la lista del código.
2. **Catálogo en el servidor.** Crear `lib/catalog.ts` y `app/error.tsx`.
   - `getGames()` usa `"use cache"` con `cacheLife("hours")`.
   - Lee con `createClient` de `@supabase/supabase-js` y la clave publicable, sin cookies ni sesión.
   - Si faltan variables o la consulta falla, lanza un error que explica la causa. Una falla nunca se guarda en la caché.
   - Una lista vacía también se trata como falla.
3. **Páginas con el catálogo real.** Cambiar las 5 páginas y sus componentes para recibir los juegos por props, y quitar `GAMES` y `getGame` de `lib/games.ts`.
   - `generateStaticParams` usa `getGames()`.
   - Los componentes que todavía muestran `best` y `plays` pasan a mostrar `—` hasta el paso 6.
4. **Tabla `scores`.** Escribir y aplicar la migración con la tabla, los índices, los permisos, el trigger y las tres vistas.
   - Regenerar los tipos y revisar `get_advisors`.
   - Probar las reglas con la clave publicable y una cuenta creada desde `/acceso`.
5. **Guardado.** Agregar `saveScore()` a `lib/scores.ts` y conectarlo en `components/game-player.tsx` y el modal.
   - Se guarda al pasar a `over`, sin esperar el segundo que tarda en abrirse el modal.
   - El `id` de la partida se arma con `crypto.getRandomValues`. `crypto.randomUUID` no existe al probar por HTTP desde un teléfono.
   - Si la base responde que el `id` ya existe (`23505`), el puntaje se da por guardado.
   - Un resultado que llega cuando ya empezó otra partida se descarta, sin cambiar el modal nuevo.
   - Desaparece el campo del nombre. La barra muestra el usuario de la sesión o `INVITADO`.
6. **Rankings y récords.** Crear `lib/use-remote.ts` y reemplazar los datos inventados del Salón, el detalle y la Biblioteca.
   - Los datos se consultan en un efecto. Next vuelve a ejecutarlo cada vez que la pantalla reaparece.
   - Al volver, se ven los datos anteriores hasta que llegan los nuevos.
   - Una respuesta atrasada de otro juego no reemplaza la del juego elegido.
   - La Biblioteca hace una sola consulta a `game_stats` para todas las tarjetas.
   - El Salón muestra 12 puestos y el detalle, 10.
   - El Salón abre en el primer juego con `playable = true`.
   - Con menos de 3 puntajes, los lugares libres del podio muestran `—`. Sin puntajes, el podio no se muestra.
   - Con sesión, el Salón muestra la mejor marca propia y su puesto real. Sin marca propia, esa fila no aparece.
7. **Actividad del Inicio.** Crear `components/live-activity.tsx` con datos reales y eliminar `lib/activity.ts`.
   - Muestra las 7 puntuaciones más recientes y los 5 mejores jugadores.
   - El título `TOP JUGADORES · HOY` pasa a `TOP JUGADORES`.
   - El tiempo relativo conserva el formato actual, como `hace 2 min`.
8. **Documentación.** Actualizar `CLAUDE.md`.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores con las variables de Supabase configuradas.
- [ ] Sin las variables de Supabase, `npm run build` falla y el mensaje nombra la variable que falta.
- [ ] Las 7 pantallas cargan sin errores ni avisos de hidratación en la consola.
- [ ] El build genera las páginas de los 8 juegos.
- [ ] `lib/activity.ts`, `seededScores` y `GAMES` ya no existen en el código.

**Base de datos**

- [ ] Las versiones de las dos migraciones coinciden con las del proyecto remoto.
- [ ] `get_advisors` no muestra avisos de seguridad sobre los objetos de este spec.
- [ ] Con la clave publicable se pueden leer `games`, `scores` y las tres vistas.
- [ ] Con la clave publicable no se puede escribir en `games`, con sesión o sin ella.
- [ ] Sin sesión no se puede insertar en `scores`.
- [ ] Con sesión, enviar `player_id` o `created_at` hace fallar la inserción.
- [ ] Con sesión no se puede modificar ni borrar ningún puntaje, tampoco los propios.
- [ ] La base rechaza en ROCAS los puntajes 0, -10, 15 y 1000010.
- [ ] La base rechaza un puntaje para `caida`.
- [ ] El undécimo puntaje de un jugador en menos de 60 segundos se rechaza.
- [ ] Al borrar una cuenta, sus puntajes desaparecen.

**Catálogo**

- [ ] La Biblioteca muestra los 8 juegos, con los mismos textos, portadas y orden que antes.
- [ ] La búsqueda y los filtros de la Biblioteca funcionan igual que antes.
- [ ] `/juegos/no-existe` muestra la pantalla 404.
- [ ] Con el sitio compilado y la base inaccesible, la Biblioteca sigue mostrando los juegos ya guardados en la caché.

**Guardado**

- [ ] Con sesión, perder las 3 vidas en ROCAS guarda el puntaje sin pulsar nada, y el modal muestra `▸ PUNTUACIÓN GUARDADA_`.
- [ ] FIN con más de 0 puntos también lo guarda.
- [ ] FIN con 0 puntos no guarda nada y muestra su mensaje.
- [ ] SALIR en plena partida no guarda nada.
- [ ] Cada partida crea una sola fila en `scores`, también en desarrollo.
- [ ] Sin conexión, el modal muestra la falla; al volver la conexión, REINTENTAR guarda una sola fila.
- [ ] JUGAR DE NUEVO funciona mientras el puntaje anterior se está guardando.
- [ ] Un invitado ve la invitación, y sus dos enlaces llevan a `/acceso?modo=registro` y `/acceso`.
- [ ] Los otros 7 juegos no guardan nada y su modal lo avisa.
- [ ] El modal no tiene campo para escribir el nombre.

**Rankings**

- [ ] Después de guardar un puntaje, el Salón, el detalle y el Inicio lo muestran al entrar, sin recargar.
- [ ] Un jugador con dos partidas entre las mejores aparece dos veces.
- [ ] Entre dos puntajes iguales, el más antiguo queda arriba.
- [ ] El Salón abre en ROCAS.
- [ ] Con sesión, el Salón muestra la mejor marca propia con su puesto real, aunque esté fuera de los 12 primeros.
- [ ] Al cerrar la sesión, esa fila desaparece.
- [ ] Cambiar rápido de juego en el Salón termina mostrando el ranking del último elegido.
- [ ] Con 1 puntaje guardado, el podio muestra el campeón y dos lugares con `—`.
- [ ] El ranking de los 7 juegos simulados muestra su mensaje.
- [ ] La tarjeta y el detalle de ROCAS muestran el mismo récord que el primer puesto del Salón.
- [ ] PARTIDAS coincide con la cantidad de filas de `scores` de ese juego.
- [ ] En el Inicio, cada jugador aparece una sola vez en TOP JUGADORES.
- [ ] Si falla la consulta, cada ranking muestra su error y REINTENTAR lo recupera, sin afectar el resto de la página.
- [ ] A 375 px no hay desplazamiento horizontal, y ningún mensaje ni botón nuevo queda cortado.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** catálogo completo en Supabase. Los puntajes apuntan a juegos reales y hay una sola fuente.
- **No:** tabla `games` solo con el id. El catálogo quedaría repartido en dos lugares.
- **Sí:** solo guardan quienes tienen cuenta. Evita suplantaciones y envíos sin límite.
- **Sí:** solo ROCAS guarda puntajes. Los demás suman puntos al azar.
- **Sí:** el ranking muestra todas las partidas, como en los arcades originales. Un jugador puede ocupar varios puestos.
- **Sí:** guardado automático de toda partida con más de 0 puntos, también con FIN.
- **Sí:** validación básica en la base. Frena abusos simples sin sumar otra tabla.
- **No:** registrar el inicio de cada partida. Exige conexión al empezar y tampoco impide todas las trampas.
- **Sí:** el puntaje del invitado se pierde, con aviso. Guardarlo suma estados y casos de error.
- **Sí:** los mejores jugadores se ordenan por la suma de su mejor marca en cada juego. Repetir partidas malas no suma.
- **Sí:** catálogo en caché, sin lista de respaldo en el código. A cambio, compilar exige conexión con Supabase.
- **Sí:** los rankings se actualizan al entrar a la pantalla. Realtime queda para otro spec.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** catálogo y puntajes en un solo spec. Los puntajes dependen de `games`, y cada paso se puede revisar por separado.
- **Sí:** catálogo leído en el servidor y puntajes leídos en el navegador. Las páginas siguen estáticas y los rankings no quedan viejos en la caché.
- **Sí:** caché de una hora. Un cambio en el catálogo puede tardar ese tiempo en verse; si urge, se vuelve a desplegar.
- **Sí:** insertar directamente con RLS. No hace falta una Server Action, porque la base valida todo.
- **Sí:** 1.000.000 como máximo en ROCAS. Equivale a despejar cerca de 59 niveles.
- **Sí:** 10 puntajes por minuto como límite. Una persona que juega normalmente no llega.
- **Sí:** el Salón abre en ROCAS. El primer juego de la lista tendría el ranking vacío.
- **Sí:** quitar `HOY` de TOP JUGADORES. La suma de mejores marcas es histórica.
- **Sí:** quitar el campo del nombre. El puntaje siempre queda a nombre de la cuenta.
- **No:** cambiar `MILES DE PARTIDAS` en el Inicio. Es un texto promocional, no un dato del leaderboard.

## Riesgos

| Riesgo                                                                                      | Mitigación                                                                                        |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Un jugador con conocimientos técnicos puede enviar un puntaje falso pero posible.           | Se acepta. Los puntajes falsos se borran desde el panel de Supabase.                              |
| Un solo jugador puede ocupar todo el ranking de ROCAS.                                      | Es consecuencia de mostrar todas las partidas. La vista se puede cambiar sin perder datos.        |
| Si Supabase no responde al compilar, no se puede desplegar.                                 | El error explica la causa. El sitio ya desplegado sigue funcionando.                              |
| Una caída larga puede agotar la caché del catálogo.                                         | `app/error.tsx` muestra el mensaje y permite reintentar.                                          |
| Un juego agregado a la tabla sin su clase CSS se ve sin portada.                            | Se documenta en `CLAUDE.md`: agregar un juego exige también su portada en `app/arcade-vault.css`. |
| Si el puntaje no se guarda y el jugador pulsa JUGAR DE NUEVO, lo pierde.                    | Se acepta. El modal muestra la falla y ofrece REINTENTAR antes.                                   |
| Las vistas calculan los puestos en cada consulta y pueden volverse lentas con muchos datos. | Los índices cubren el volumen previsto. Con cientos de miles de partidas conviene revisarlo.      |
| Las migraciones van directo al único proyecto remoto, donde ya hay una cuenta.              | Solo agregan objetos: no modifican `profiles` ni borran datos.                                    |

## Qué **no** está en este spec

- Guardar el puntaje de un invitado al iniciar sesión.
- Rankings en vivo, por período o paginados.
- Protección avanzada contra trampas.
- Puntajes de los 7 juegos simulados.
- Panel de administración.
- Perfil con historial del jugador.

Cada uno de estos puntos, si llega, va en su propio spec.
