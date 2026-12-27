# Guía técnica para sumar un juego

La siguen los specs de `/nuevo-juego` y quien los implementa. Reúne lo que resolvieron `specs/05-rocas-jugable.md` y `specs/06-catalogo-y-leaderboard.md`.

## Qué ya está resuelto

El guardado, el límite de envíos, los rankings, los récords y el contador de partidas funcionan para cualquier juego con `playable = true`. Un juego nuevo no necesita tablas, vistas, triggers ni cambios en `lib/scores.ts`.

Lo que aporta cada juego es su motor, su definición y su fila en `games`. Si es nuevo en el catálogo, también su portada.

## Contrato común

Buscá `lib/game-engine.ts`:

- **Si existe**, usalo tal como está en el código. Ampliarlo es una decisión que el spec justifica.
- **Si no existe**, este es el segundo juego jugable y el spec incluye crearlo. ROCAS pasa a usarlo en pasos propios, antes del juego nuevo y sin cambiar cómo se juega.

```ts
// lib/game-engine.ts
export type RoundStats = {
  score: number;
  level: number;
  lives?: number; // solo en los juegos con vidas
  lines?: number; // solo en los juegos con líneas
};

export type GameEngine = {
  readonly stats: RoundStats; // es otro objeto cada vez que cambia algún valor
  readonly over: boolean; // no depende de las vidas
  press(control: string): void; // una llamada por pulsación
  release(control: string): void;
  update(dt: number): void; // dt en segundos
  draw(ctx: CanvasRenderingContext2D): void;
};

export type TouchButton = {
  control: string;
  symbol: string;
  label: string; // aria-label
  wide?: boolean; // acción principal: más ancho y magenta, como FUEGO
  split?: boolean; // deja un espacio antes, para separar una mano de la otra
};

export type GameDefinition = {
  width: number; // coordenadas internas del canvas
  height: number;
  initialStats: RoundStats;
  help: string; // controles que muestra la pantalla de inicio
  keys: Record<string, string>; // KeyboardEvent.code → control
  touch: TouchButton[];
  create(random?: () => number): GameEngine; // `random` permite repetir una partida al probar; ROCAS puede ignorarlo
};
```

| Archivo                      | Contenido                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| `lib/<id>.ts`                | Motor y definición del juego                                                                      |
| `lib/playable-games.ts`      | `PLAYABLE_GAMES`: definición de cada juego por `id`                                               |
| `components/game-screen.tsx` | `GameScreen` y `GameTouchControls`, para todos los juegos. Es `rocas-screen.tsx`, renombrado      |
| `components/game-player.tsx` | Estado de la partida, guardado, barra y modal. Usa `PLAYABLE_GAMES[game.id]`, sin comparar `id`   |

- El nombre `GameStats` ya está tomado en `lib/scores.ts`.
- Las clases `.rocas-*` de la pantalla pasan a `.game-*`. No cambian `.cover-rocas`, que es la portada, ni `.game-arena`, que es de la simulación.
- El `aria-label` del canvas es `Partida de <título>`.
- El contrato no recibe posiciones del mouse ni del dedo. Si el juego las necesita, el spec lo amplía y lo justifica.
- Si se crea el contrato, `CLAUDE.md` tiene que nombrar los archivos y las clases nuevos en lugar de los de ROCAS.

## Motor

- No conoce React ni el DOM, salvo el contexto 2D que recibe.
- Su estado vive dentro de `create()`, sin variables globales.
- La velocidad no depende del monitor. Lo continuo se multiplica por `dt`. En lo que avanza por pasos, el tiempo que sobra de un paso pasa al siguiente.
- `dt` se limita a 50 ms por cuadro.
- La repetición al mantener una tecla es del motor. La del teclado se ignora: cambia según el equipo y no existe en los botones táctiles.
- Los colores son constantes con los valores de los tokens de `app/globals.css`, porque el canvas no lee variables CSS. Si no alcanzan, el spec define los demás.
- `shadowBlur` ignora la escala del contexto y es costoso: se ajusta como en `setGlow` de `lib/rocas.ts` y se reserva para pocos elementos.
- No dibuja puntaje, vidas, pausa ni GAME OVER: los muestra la página.
- Los textos del canvas miden 11 px reales como mínimo, como el de `drawTripleShot` en `lib/rocas.ts`.
- Nada destella más de 3 veces por segundo en un área grande, por las personas fotosensibles.
- Hoy ningún juego tiene sonido. Si uno lo necesita, el spec define también cómo silenciarlo.
- No hay framework de tests. Las reglas se comprueban con un script temporal, fuera del repo, que usa un `random` fijo.

## Pantalla y partida

`GameScreen` conserva lo que ya hace la pantalla de ROCAS:

- La partida se crea en un efecto, y no al prerenderizar: usa el azar.
- El bucle corre solo en `playing`, y en `over` hasta que se abre el modal. Al reanudar no cuenta el tiempo en pausa.
- Las estadísticas llegan a React solo cuando cambian.
- El teclado se escucha en `window`, y las flechas y el espacio no desplazan la página.
- El foco pasa al juego al empezar y al reanudar. Si quedara en PAUSA, el espacio pulsaría ese botón.
- Al perder el foco la ventana, la partida se pausa. Al pausar se llama a `release` por cada control. El spec dice qué pasa con lo que haya quedado pendiente en el motor, como un giro.
- Next oculta la pantalla sin desmontarla: al salir se descarta la partida con la limpieza de `useLayoutEffect`.

El fin de la partida:

- Se avisa una sola vez, cuando `over` pasa a verdadero, junto con las estadísticas finales. No alcanza con `lives === 0` ni con esperar un cambio en las estadísticas: hay juegos sin vidas, y una partida puede terminar sin sumar puntos.
- Ganar también termina la partida y guarda el puntaje. El modal dice `FIN DEL JUEGO` en todos los casos; otro título va en el spec.
- El modal se abre 1 s después. Con FIN se abre al instante.
- Se guarda solo si el juego tiene definición **y** `playable = true`. Así una simulación nunca guarda puntajes al azar.

La barra muestra solo los contadores que tiene el juego. Los simulados siguen con 3 corazones.

## Tamaño y pantallas táctiles

- `.crt-screen` está fijo en 4:3. Otra proporción exige una variable que usen el marco y el cálculo de ancho de la pantalla. En un juego vertical hay que bajar además el ancho mínimo de 320 px, o no entra a 1280×720, y revisar que el pie del marco quede en una línea.
- A 1280×720, la barra y la pantalla entran juntas sin desplazar la página. A 375 px no hay desplazamiento horizontal.
- A 375 px la pantalla mide unos 300 px de ancho: comprobá que las piezas se distingan.
- Los botones táctiles van en una fila, con 44 px de ancho cada uno como mínimo a 375 px.
- Cada acción tiene tecla y botón táctil. El mouse puede sumarse, pero no ser el único control.

## Catálogo y puntaje

- **`score_step`**: el mayor número que divide a todos los puntajes posibles. Si algo suma de a 1, es 1.
- **`max_score`**: si las reglas tienen tope, es ese tope, o una cota superior si el exacto es difícil de calcular. Si no lo tienen, un valor que ninguna partida legítima alcance, con su equivalencia en niveles o líneas. Rechazar una partida real es peor que aceptar una falsa. Tiene que entrar en un `integer`: hasta 2.147.483.647.
- **Escala**: TOP JUGADORES suma la mejor marca de cada juego. Un juego que da muchos más puntos que el resto domina esa tabla. Para comparar: despejar el nivel 1 de ROCAS da 2.080 puntos, y los 5 primeros, 15.600.
- **Empates**: gana quien llegó primero. Si muchas partidas pueden terminar con el mismo puntaje, conviene una regla que las distinga.
- Una vez que hay puntajes guardados, cambiar la escala mezcla marcas que no se pueden comparar.

Un juego que no está en el catálogo necesita además:

- `id` en minúsculas y con guiones, título propio y en español, `short` de una frase y `long` de unas tres. Sin marcas registradas: ROCAS y no Asteroids.
- `cat` y `color` de los valores que admite la tabla, y el `sort_order` siguiente al más alto. Es único.
- Su portada: una clase `.cover-<nombre>` en `app/arcade-vault.css`, hecha con CSS como las demás. Sin la clase, la tarjeta se ve vacía.
- Dos migraciones: el `insert` con `playable = false`, porque sin fila la página responde 404 y no se puede probar, y al final el `update` que lo activa.
- Desde el `insert` hasta que se publica el código, el sitio publicado puede mostrar el juego simulado y sin portada. No guarda nada, pero hay que avisarle al usuario antes de aplicarlo.

## Orden del plan

1. Contrato común y pantalla común, si no existen. ROCAS se juega igual que antes.
2. Motor.
3. Juego en pantalla: entrada en `PLAYABLE_GAMES`, estilos y, si es nuevo, su portada.
4. Solo si el juego es nuevo: migración con el `insert`, sin activar. Desde aquí se puede jugar, y el modal avisa que no guarda.
5. Prueba completa, sin guardar.
6. **Migración que activa los puntajes.** La base es una sola: si el sitio está publicado, primero se publica el código. La versión anterior solo mira `playable` y guardaría como reales los puntajes al azar de la simulación.
7. `CLAUDE.md`: estado del proyecto y lo propio del juego.

Sobre cada migración:

- Se aplica como indica «Migraciones» en `CLAUDE.md`, y antes se le muestra el SQL al usuario y se espera su confirmación.
- Un `update` que no encuentra la fila no da error: después se consulta y se comprueban sus valores.
- El catálogo tiene una hora de caché. Para verlo antes hay que volver a compilar o desplegar.
- Se deshace con otra migración que pone `playable = false`. No se borran puntajes.

## Criterios de aceptación de partida

Copialos en el spec y completá los datos entre `< >`:

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/juegos/<id>/jugar` carga y se juega sin errores ni avisos de hidratación en la consola.
- [ ] Al entrar se ven los controles y nada se mueve. La pulsación que empieza la partida no acciona nada en el juego.
- [ ] Con pasos de 1/60 s y de 1/144 s, `<movimiento>` recorre lo mismo en `<tiempo>`, con una diferencia de `<margen>`.
- [ ] PAUSA, P y cambiar de ventana detienen la partida. Un control soltado durante la pausa no sigue activo al reanudar.
- [ ] `<Cada forma de terminar>` abre el modal 1 s después, con el mismo puntaje que la barra.
- [ ] JUGAR DE NUEVO empieza desde 0 y el teclado responde sin hacer clic. Al salir y volver se ve la pantalla de inicio.
- [ ] A 1280×720 la barra y la pantalla se ven enteras. A 375 px no hay desplazamiento horizontal ni botones cortados.
- [ ] Con los botones táctiles se puede jugar una partida completa.
- [ ] Antes de activar los puntajes, el modal avisa que no se guardan y no se envía nada.
- [ ] Después, una partida con sesión crea una sola fila en `scores`. Un invitado ve la invitación y no guarda.
- [ ] La base rechaza 0, `<un valor que no es múltiplo de score_step, si no es 1>` y `<max_score + score_step>`.
- [ ] El puntaje aparece en el Salón, el detalle y el Inicio al entrar, sin recargar.
- [ ] El Salón abre en `<juego>`.
- [ ] ROCAS y los demás juegos jugables conservan controles, pausa y guardado. Los simulados siguen sin guardar.
