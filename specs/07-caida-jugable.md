# SPEC 07 — CAÍDA jugable

> **Estado:** Implementado
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** 2026-12-26
> **Objetivo:** Convertir CAÍDA en el segundo juego jugable de la plataforma, con puntajes guardados, adaptando el juego de bloques de referencia al reproductor.

La implementación debe cumplir `.claude/skills/nuevo-juego/guia-tecnica.md`. Hay que leerla antes de empezar el paso 1. Si este spec dice otra cosa, vale el spec.

El juego de referencia está en `references/started-games/03-tetris/`.
En este spec, «el original» es su `game.js`.

## Alcance

**Incluye:**

- El juego del original en `/juegos/caida/jugar`, en lugar de la simulación.
- El contrato común de juegos de la guía, que todavía no existe. ROCAS pasa a usarlo sin cambiar cómo se juega.
- Pantalla vertical para CAÍDA, con la pieza siguiente a la derecha del tablero.
- Puntaje, líneas y nivel reales en la barra del reproductor.
- Teclado y botones táctiles.
- Puntajes guardados y rankings de CAÍDA.

**Fuera de alcance (para futuros specs):**

- Reservar una pieza (hold), giro antihorario y vista de más de una pieza siguiente.
- Puntos extra por combos, por giros especiales o por vaciar el tablero.
- Tiempo de gracia antes de fijar la pieza.
- Animación al limpiar líneas.
- Sonido.
- Ocultar el tablero durante la pausa.
- Mandos (gamepad) y teclas configurables.
- Los otros 6 juegos, que siguen simulados.

## Modelo de datos

No hay tablas, vistas ni triggers nuevos. Solo cambia la fila de CAÍDA en `games`.

El contrato es el de la guía: `RoundStats`, `GameEngine`, `TouchButton` y `GameDefinition`, en `lib/game-engine.ts`. No se amplía.

```ts
// lib/caida.ts
export const CAIDA: GameDefinition; // width: 480, height: 630

// lib/playable-games.ts
export const PLAYABLE_GAMES: Partial<Record<string, GameDefinition>>; // { rocas: ROCAS, caida: CAIDA }
```

Las estadísticas iniciales de CAÍDA son `{ score: 0, level: 1, lines: 0 }`. No tiene vidas.

### Catálogo

CAÍDA ya existe como juego simulado. Conserva `id`, título, textos, portada, color, categoría y `sort_order`.
Sus textos ya describen el juego: «La velocidad aumenta sin piedad cada 10 líneas» es cierto hasta el nivel 19.

```sql
update public.games
set playable = true, max_score = 10000000, score_step = 1
where id = 'caida';
```

- **`score_step = 1`**: bajar una pieza con `↓` suma de a 1 punto.
- **`max_score = 10000000`**: las reglas no tienen tope. El valor equivale a completar 99 niveles, o 990 líneas, siempre de a 4:
  - Cada línea da 200 × nivel como máximo. Los primeros 99 niveles dan 1.000 × 99 × 100 = 9.900.000.
  - Una pieza baja 18 filas como máximo, y suma hasta 36 puntos. Un nivel usa unas 25 piezas: 900 puntos por nivel, 89.100 en total.
  - Las piezas que quedan en el tablero son 50 como máximo, con 1.800 puntos.
  - El total es 9.990.900. Desde el nivel 19 una pieza cruza el tablero en 0,4 s, así que ninguna partida legítima llega ahí.

Comparación con ROCAS, en los 5 primeros niveles:

| Juego | Forma de jugar                    | Puntos |
| ----- | --------------------------------- | ------ |
| ROCAS | Despejar todo                     | 15.600 |
| CAÍDA | Líneas de a una, sin contar caída | 15.000 |
| CAÍDA | Líneas de a 4, sin contar caída   | 30.000 |

La caída agrega hasta 4.500 puntos.

### Reglas del juego

| Elemento                  | Valor                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tablero                   | 10 columnas × 20 filas, vacío al empezar                                                                 |
| Piezas                    | Las 7 clásicas: I, O, T, S, Z, J y L, con las matrices del original                                      |
| Reparto                   | Bolsa con las 7 piezas en orden al azar. Al vaciarse se mezcla otra                                      |
| Pieza siguiente           | Se ve una                                                                                                |
| Aparición                 | Fila 0 de su matriz, en la columna `5 − ⌊ancho de la matriz / 2⌋`                                        |
| Caída, niveles 1 a 11     | `1000 − (nivel − 1) × 90` ms por fila: de 1.000 a 100 ms                                                 |
| Caída, niveles 12 a 19    | `100 − (nivel − 11) × 10` ms por fila: de 90 a 20 ms                                                     |
| Caída desde el nivel 19   | 20 ms por fila                                                                                           |
| Mover                     | 1 columna al pulsar. Si se mantiene, repite a los 170 ms y después cada 50 ms                            |
| `←` y `→` a la vez        | Vale la última pulsada. Al soltarla sigue la otra, con una nueva espera de 170 ms                        |
| Bajar                     | 1 fila al pulsar. Si se mantiene, 1 fila cada 50 ms, o al ritmo de la caída si es más rápido             |
| Girar                     | 90° en sentido horario, un giro por pulsación                                                            |
| Giro que choca            | Prueba correrse 0, −1, +1, −2 y +2 columnas, en ese orden. Si ninguna entra, no gira                     |
| Caer                      | La pieza baja hasta el fondo y se fija al instante                                                       |
| Fijación                  | Cuando le toca bajar una fila y no puede. Con `↓` ocurre en la pulsación o repetición que no puede bajar |
| Limpiar líneas            | Toda fila completa desaparece al instante y lo de arriba baja                                            |
| Puntos por líneas         | 1, 2, 3 o 4 a la vez: 100, 300, 500 u 800, por el nivel anterior a la limpieza                           |
| Puntos por bajar con `↓`  | 1 por fila bajada mientras está pulsada                                                                  |
| Puntos por caer           | 2 por fila                                                                                               |
| Nivel                     | `⌊líneas / 10⌋ + 1`, sin tope                                                                            |
| Paso de tiempo por cuadro | 50 ms como máximo. En un cuadro la pieza puede bajar varias filas                                        |

- Hay un solo reloj de caída, con `↓` o sin ella. Pulsar `↓` y fijar una pieza con CAER lo ponen en 0.
- En los demás casos, el tiempo que sobra de una fila pasa a la siguiente, también al cambiar de pieza.
- Los controles que siguen apretados al cambiar de pieza actúan sobre la nueva.
- En cada cuadro, primero se aplica el movimiento lateral y después la caída.

La partida no puede quedar trabada: la caída nunca se detiene, y girar o mover no demora la fijación.

### Diferencias a propósito con el original

- **Sin la «tuerca».** El código tiene una octava pieza, un anillo de 3×3. Aquí no está.
- **Bolsa en lugar de azar puro.** El original sortea cada pieza por separado.
- **Aceleración desde el nivel 12.** El original se queda en 100 ms por fila.
- **Repetición propia.** Al mantener una tecla, el original depende de la repetición del teclado, que cambia según el equipo. Eso incluye girar y caer, que aquí no se repiten.
- **Tiempo sobrante.** El original lo descarta en cada fila, y la velocidad cambia un poco según el monitor.
- **Reloj al caer.** En el original, la pieza que sigue a CAER hereda el tiempo acumulado y puede bajar enseguida.
- **Lo que no pasa a la plataforma:** marcador, avisos de PAUSA y GAME OVER, botón de reinicio y tema claro. Los reemplaza la página.

El original no usa imágenes ni sonidos.

### Fin de la partida

- **Tablero lleno:** la partida termina si la pieza nueva se superpone con un bloque al aparecer. Es la única forma de perder.
- **FIN:** termina la partida y abre el modal al instante, con el puntaje actual.
- No se puede ganar.

Al perder, la pieza que no entra no se dibuja y los bloques del tablero se atenúan al 40 % durante el segundo previo al modal.
El título del modal sigue siendo `FIN DEL JUEGO`.
Una partida puede terminar con 0 puntos, si no se bajó ninguna pieza ni se limpió una línea. En ese caso no se guarda.

La barra muestra `Jugador`, `Puntuación`, `Líneas` y `Nivel`. No muestra corazones.

### Controles

| Acción               | Control  | Teclado   | Botón táctil      | `aria-label`           |
| -------------------- | -------- | --------- | ----------------- | ---------------------- |
| Mover a la izquierda | `left`   | `←`       | `◀`               | `Mover a la izquierda` |
| Mover a la derecha   | `right`  | `→`       | `▶`               | `Mover a la derecha`   |
| Bajar                | `down`   | `↓`       | `▼`               | `Bajar`                |
| Girar                | `rotate` | `↑` o `X` | `↻`               | `Girar`                |
| Caer hasta el fondo  | `drop`   | `Espacio` | `CAER`            | `Caer hasta el fondo`  |
| Empezar              | —        | `Espacio` | Tocar la pantalla | —                      |
| Pausar y reanudar    | —        | `P`       | Botón PAUSA       | —                      |

- Los botones van en ese orden, en una fila. `↻` lleva `split` y `CAER` lleva `wide`.
- Al pausar se sueltan `left`, `right` y `down`. La repetición se cancela y el reloj de caída conserva su valor.

### Dibujo y colores

Coordenadas internas, en un canvas de 480×630:

| Elemento          | Posición                                                 |
| ----------------- | -------------------------------------------------------- |
| Tablero           | 300×600, desde (15, 15), con celdas de 30                |
| Panel             | 135 de ancho, desde x = 330                              |
| Texto `SIGUIENTE` | Centrado en el panel, arriba                             |
| Pieza siguiente   | Debajo del texto, centrada en el panel, con celdas de 30 |

- Cada bloque es un cuadrado de 28×28 dentro de su celda, con una franja clara de 4 en el borde superior, como en el original.
- La cuadrícula y el borde del tablero usan el valor de `--line`.
- La sombra que marca dónde caerá la pieza es solo un contorno de 2, con el color de la pieza al 50 %.
- Solo la pieza en juego lleva brillo (`shadowBlur`).
- `SIGUIENTE` usa `--ink-dim` y mide 11 px reales como mínimo.
- Nada destella.

| Pieza | Color     | Origen                |
| ----- | --------- | --------------------- |
| I     | `#00f5ff` | `--cyan`              |
| O     | `#f5ff00` | `--yellow`            |
| T     | `#b44dff` | Propio de CAÍDA       |
| S     | `#00ff88` | `--green`             |
| Z     | `#ff006e` | `--magenta`           |
| J     | `#4d7cff` | Propio de CAÍDA       |
| L     | `#ff7700` | Naranja de la portada |

### Pantalla vertical

- `GameScreen` y el marco reciben la proporción de `width` y `height` de la definición, en la variable CSS `--ratio`. Los juegos simulados conservan 4:3.
- El ancho mínimo pasa de 320 px a `max(240px, 240px × proporción)`. Para ROCAS sigue siendo 320 px y para CAÍDA es 240 px.
- El marco de un juego más alto que ancho lleva la clase `portrait`. Su pie muestra solo `CAÍDA · CRT-83 · 60 HZ`, centrado, porque los tres textos no entran en una línea.

Tamaños esperados:

| Ventana         | Pantalla de CAÍDA | Celda |
| --------------- | ----------------- | ----- |
| 1280×720        | 323×424 px        | 20 px |
| 375×667, táctil | 240×315 px        | 15 px |

En un teléfono de 375×667, la barra no entra junto con la pantalla. Hay que desplazar la página, y ahí se ven enteros la pantalla y los botones.

### Textos nuevos

| Lugar                      | Texto                                                    |
| -------------------------- | -------------------------------------------------------- |
| Controles, en el inicio    | `← → MOVER · ↓ BAJAR · ↑ GIRAR · ESPACIO CAER · P PAUSA` |
| Contador nuevo de la barra | `Líneas`                                                 |
| `aria-label` del canvas    | `Partida de CAÍDA`                                       |
| Canvas                     | `SIGUIENTE`                                              |

## Archivos

**Nuevos:**

- `lib/game-engine.ts`: tipos del contrato común y `setGlow`, que hoy está en `lib/rocas.ts`.
- `lib/playable-games.ts`: `PLAYABLE_GAMES`.
- `lib/caida.ts`: motor y definición de CAÍDA.
- `supabase/migrations/<versión>_activate_caida.sql`: activa los puntajes.

**Renombrados:**

- `components/rocas-screen.tsx` → `components/game-screen.tsx`, con `GameScreen` y `GameTouchControls`.

**Modificados:**

- `lib/rocas.ts`: exporta la definición `ROCAS` y cumple `GameEngine`.
- `components/game-player.tsx`: usa `PLAYABLE_GAMES[game.id]`, sin comparar `id`, y muestra solo los contadores del juego.
- `app/arcade-vault.css`: clases `.rocas-*` de la pantalla a `.game-*`, proporción variable y pie de los juegos verticales.
- `CLAUDE.md`: estado del proyecto, archivos y clases nuevos, y lo propio de CAÍDA.

No cambian `.cover-rocas`, `.cover-tetro`, `.game-arena`, `lib/scores.ts`, `components/hall-of-fame.tsx`, `components/game-over-modal.tsx` ni `references/`. No se agregan dependencias.

## Plan de implementación

1. **Contrato común.** Crear `lib/game-engine.ts` y adaptar `lib/rocas.ts`.
   - `ROCAS` define sus teclas, botones táctiles y texto de ayuda con los valores actuales.
   - `press("fire")` dispara. `left`, `right` y `thrust` se activan con `press` y se sueltan con `release`.
   - `rocas-screen.tsx` y `game-player.tsx` se ajustan lo mínimo para que ROCAS funcione igual.
2. **Pantalla común.** Renombrar `rocas-screen.tsx` a `game-screen.tsx` y quitarle todo lo propio de ROCAS.
   - Recibe la definición y el título del juego por props.
   - Avisa el fin una sola vez, cuando `over` pasa a verdadero, con las estadísticas finales.
   - Las clases `.rocas-*` de la pantalla pasan a `.game-*`.
3. **Reproductor.** Crear `lib/playable-games.ts` con ROCAS y usarlo en `components/game-player.tsx`.
   - Un juego sin definición sigue simulado, con 3 corazones, y nunca guarda.
   - Se guarda solo si hay definición y `playable = true`.
   - La barra muestra los corazones si hay `lives`, y las líneas si hay `lines`.
   - ROCAS se juega y guarda igual que antes de este spec.
4. **Proporción.** Hacer variable la proporción de la pantalla y su ancho mínimo, y agregar el pie de los juegos verticales.
   - ROCAS y los simulados conservan sus medidas.
5. **Motor de CAÍDA: tablero y piezas.** Crear `lib/caida.ts` con la bolsa, los movimientos, los giros, la fijación, las líneas y el puntaje.
   - `create(random)` usa `random` en todo lo que depende del azar.
6. **Motor de CAÍDA: tiempo y dibujo.** Agregar el reloj de caída, la repetición al mantener, el fin de la partida y `draw`.
   - Las reglas se comprueban con un script temporal fuera del repo, con un `random` fijo.
7. **CAÍDA en pantalla.** Agregar `caida: CAIDA` a `PLAYABLE_GAMES`.
   - Desde aquí se puede jugar. El modal avisa que no guarda, porque `playable` sigue en `false`.
8. **Prueba completa, sin guardar.** Recorrer los criterios de aceptación que no dependen de la base y corregir lo que falle.
9. **Activar los puntajes.** Mostrar el SQL al usuario, esperar su confirmación y aplicar la migración `activate_caida`.
   - Si el sitio está publicado, primero se publica el código. La versión anterior guardaría como reales los puntajes al azar de la simulación.
   - Después se consulta la fila y se comprueban `playable`, `max_score` y `score_step`.
   - El catálogo tarda hasta una hora en actualizarse, o hasta volver a compilar.
   - Para deshacerla se crea otra migración con `playable = false`. No se borran puntajes.
10. **Documentación.** Actualizar `CLAUDE.md`.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/juegos/caida/jugar` carga y se juega sin errores ni avisos de hidratación en la consola.
- [ ] `components/game-player.tsx` y `components/game-screen.tsx` no comparan `game.id` con ningún juego.

**Inicio**

- [ ] Al entrar se ven los controles y `PULSA ESPACIO PARA EMPEZAR`, y nada se mueve.
- [ ] La pulsación de espacio que empieza la partida no hace caer la pieza.
- [ ] La partida empieza con puntaje 0, 0 líneas y nivel 01, y la barra no muestra corazones.

**Piezas y movimiento**

- [ ] Las primeras 7 piezas son todas distintas, y también las 7 siguientes. No aparece la tuerca.
- [ ] La pieza que muestra `SIGUIENTE` es la próxima en aparecer.
- [ ] Pulsar `←` o `→` mueve 1 columna. Mantenerla repite a los 170 ms y después cada 50 ms.
- [ ] Con `←` apretada, pulsar `→` mueve a la derecha. Al soltar `→` vuelve a mover a la izquierda después de 170 ms.
- [ ] `↑` y `X` giran 90° en sentido horario, una sola vez aunque se mantengan.
- [ ] Una pieza I vertical pegada a una pared gira si hay lugar a 2 columnas o menos. Si no lo hay, no gira.
- [ ] La sombra coincide con el lugar donde la pieza queda al pulsar espacio.
- [ ] Mantener el espacio apretado hace caer una sola pieza.
- [ ] Una pieza apoyada se fija cuando le toca bajar, aunque se la gire o mueva sin parar.

**Puntaje y niveles**

- [ ] En el nivel 1, limpiar 1, 2, 3 y 4 líneas a la vez suma 100, 300, 500 y 800 puntos.
- [ ] En el nivel 2, limpiar 1 línea suma 200.
- [ ] La limpieza que lleva de 9 a 10 líneas suma 100 y sube el nivel a 02.
- [ ] Bajar 5 filas con `↓` suma 5 puntos, y caer 5 filas con espacio suma 10.
- [ ] La caída normal no suma puntos.
- [ ] La caída tarda 1.000, 100, 90, 20 y 20 ms por fila en los niveles 1, 11, 12, 19 y 30.
- [ ] El puntaje, las líneas y el nivel se ven en la barra y no se repiten en el canvas.
- [ ] Con pasos de 1/60 s y de 1/144 s, una pieza baja las mismas filas en 10 s en el nivel 1, con una diferencia de 1 fila como máximo.
- [ ] Con esos mismos pasos, mantener `→` durante 0,4 s mueve lo mismo, con una diferencia de 1 columna como máximo.

**Pausa**

- [ ] PAUSA, P y cambiar de ventana detienen la partida, y al reanudar la pieza sigue en el mismo lugar.
- [ ] Si se pausa con `←` o `↓` apretada y se suelta en pausa, la pieza no se mueve sola ni baja más rápido al reanudar.
- [ ] Después de pulsar REANUDAR con el mouse, el espacio hace caer la pieza y no vuelve a pausar.

**Fin de la partida**

- [ ] Si la pieza nueva no entra, el tablero se atenúa y el modal se abre 1 s después, con el mismo puntaje que la barra.
- [ ] Una partida que se pierde sin sumar puntos también abre el modal, con 0, y avisa que no hay marca que guardar.
- [ ] FIN abre el modal al instante, con el puntaje actual.
- [ ] JUGAR DE NUEVO empieza desde 0, con el tablero vacío, y el teclado responde sin hacer clic.
- [ ] Al salir en plena partida y volver, se ve la pantalla de inicio.

**Pantalla y teléfonos**

- [ ] A 1280×720, la barra y la pantalla de CAÍDA se ven enteras sin desplazar la página.
- [ ] A 375×667 con pantalla táctil, la pantalla y los 5 botones se ven enteros a la vez, después de desplazar la página.
- [ ] A 375 px no hay desplazamiento horizontal, y cada botón táctil mide 44 px de ancho como mínimo.
- [ ] El pie del marco de CAÍDA ocupa una sola línea a 1280 px y a 375 px.
- [ ] El texto `SIGUIENTE` mide 11 px reales como mínimo y no se corta a 375 px.
- [ ] Con los botones táctiles se puede jugar una partida completa, y mantener `▼` baja la pieza sin parar.
- [ ] Durante la partida, las flechas y el espacio no desplazan la página.

**Puntajes**

- [ ] Antes de la migración, el modal avisa que el juego no guarda puntuaciones y no se envía nada.
- [ ] Después, una partida con sesión crea una sola fila en `scores`. Un invitado ve la invitación y no guarda.
- [ ] La fila `caida` tiene `playable = true`, `max_score = 10000000` y `score_step = 1`.
- [ ] La base rechaza los puntajes 0 y 10.000.001.
- [ ] El puntaje aparece en el Salón, el detalle y el Inicio al entrar, sin recargar.
- [ ] El Salón abre en CAÍDA. Sin puntajes, muestra el aviso de tabla vacía.

**Lo que no cambia**

- [ ] ROCAS conserva controles, botones táctiles, pausa, corazones, tamaño y guardado.
- [ ] Los otros 6 juegos conservan la simulación con 3 corazones y siguen sin guardar.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** usar el juego de `references/started-games/03-tetris/`. Es lo que pide el comando.
- **No:** la tuerca. Quedan las 7 piezas clásicas.
- **Sí:** bolsa mezclada. Con azar puro, la suerte pesaría más en el ranking.
- **Sí:** seguir acelerando hasta 20 ms en el nivel 19. Con el mínimo del original, una partida podría seguir sin límite y dominar TOP JUGADORES.
- **Sí:** el Salón abre en CAÍDA, aunque su tabla empiece vacía. No hace falta cambiar su código.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** el juego va en CAÍDA. Es la misma mecánica con otro nombre, y conserva su URL. Una entrada nueva duplicaría el juego.
- **Sí:** crear ahora el contrato común. CAÍDA es el segundo juego jugable, como preveía el SPEC 05.
- **Sí:** repetición a los 170 ms y cada 50 ms. Separa bien un toque de una pulsación larga y permite cruzar el tablero en los niveles altos.
- **Sí:** conservar el orden de los corrimientos al girar y la aparición de cada pieza. Son los del original.
- **No:** tiempo de gracia al fijar. El original no lo tiene, y permitiría demorar la pieza girándola.
- **Sí:** seguir bajando con `↓` apretada al cambiar de pieza, como en el original.
- **Sí:** sombra como contorno. El relleno al 20 % del original casi no se distingue sobre negro.
- **Sí:** violeta y azul propios. Los tokens no alcanzan para 7 piezas.
- **Sí:** canvas de 480×630. Deja un margen para que las esquinas curvas del marco no tapen el tablero.
- **Sí:** ancho mínimo de 240 px en juegos verticales. Con 320 px, los botones quedarían lejos de la pantalla en un teléfono chico.
- **Sí:** `max_score` de 10.000.000. Rechazar una partida real es peor que aceptar una falsa.

## Riesgos

| Riesgo                                                                                      | Mitigación                                                                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| El cambio al contrato común puede romper ROCAS, que ya guarda puntajes reales.              | Va en pasos propios, antes de CAÍDA. ROCAS se prueba entero después de cada uno.                       |
| Si se activa `playable` antes de publicar el código, el sitio guarda puntajes simulados.    | La migración es el paso 9 y exige publicar antes.                                                      |
| Un buen jugador puede sumar más en CAÍDA que en ROCAS y pesar más en TOP JUGADORES.         | Los 5 primeros niveles son comparables, y la aceleración acorta las partidas largas.                   |
| Se puede pausar para pensar con el tablero a la vista.                                      | Se acepta. La pausa oscurece la pantalla, pero no la oculta.                                           |
| A 20 ms por fila la pieza se fija casi al tocar, y los niveles altos pueden sentirse duros. | Es el objetivo de la aceleración. Cambiar la escala con puntajes guardados mezclaría marcas distintas. |
| El puntaje se calcula en el navegador y se puede alterar.                                   | `max_score` y el límite de 10 por minuto acotan el daño, como en ROCAS.                                |

## Qué **no** está en este spec

- Reserva de pieza, giro antihorario y más piezas a la vista.
- Combos y otros puntos extra.
- Tiempo de gracia al fijar y animación al limpiar líneas.
- Sonido.
- Ocultar el tablero en pausa.
- Mandos y teclas configurables.
- Versiones jugables de los otros 6 juegos.

Cada uno de estos puntos, si llega, va en su propio spec.
