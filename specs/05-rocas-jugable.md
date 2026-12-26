# SPEC 05 — ROCAS jugable

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-26
> **Objetivo:** Convertir ROCAS en el primer juego jugable de la plataforma, adaptando el juego de asteroides de referencia al reproductor.

El juego de referencia está en `references/started-games/02-asteroids/`.
En este spec, «el original» es su `game.js`.

## Alcance

**Incluye:**

- El juego del original en `/juegos/rocas/jugar`, en lugar de la simulación.
- Puntaje, vidas y nivel reales en la barra del reproductor.
- Pantalla de inicio con los controles.
- Pausa con el botón, con la tecla P y automática al perder el foco.
- Botones táctiles en teléfonos y tabletas.
- Aspecto neón, con los colores del sitio.
- Modal de fin de juego con el puntaje real.
- Descripción de ROCAS corregida: hoy menciona OVNIs que el juego no tiene.

**Fuera de alcance (para futuros specs):**

- Guardar puntajes y mostrar rankings reales. Van en el SPEC 06.
- Récord personal en `localStorage`.
- Sonido.
- OVNIs, hiperespacio, vidas extra y otras mecánicas que el original no tiene.
- Los otros 7 juegos, que siguen simulados.
- Mandos (gamepad) y teclas configurables.
- Diseño específico para teléfonos en horizontal.

## Modelo de datos

No se guarda nada entre partidas. No hay cambios en la base de datos ni en `localStorage`.

El motor vive en `lib/rocas.ts` y no conoce React ni el DOM, salvo el contexto 2D que recibe para dibujar:

```ts
export const ROCAS_WIDTH = 800;
export const ROCAS_HEIGHT = 600;

export type RocasStats = { score: number; lives: number; level: number };

// Controles que se mantienen apretados.
export type RocasInput = { left: boolean; right: boolean; thrust: boolean };

export type RocasGame = {
  readonly input: RocasInput;
  readonly stats: RocasStats;
  readonly over: boolean;
  fire(): void; // un disparo por llamada
  update(dt: number): void; // dt en segundos
  draw(ctx: CanvasRenderingContext2D): void;
};

export function createRocas(): RocasGame;
```

El reproductor pasa de dos booleanos (`paused` y `over`) a un solo estado:

```ts
type PlayerStatus = "ready" | "playing" | "paused" | "over";
```

Los juegos simulados empiezan en `playing`, como hoy. ROCAS empieza en `ready`.

### Reglas del juego

Todos los valores son los del original.

| Elemento                  | Valor                                                                             |
| ------------------------- | --------------------------------------------------------------------------------- |
| Vidas                     | 3                                                                                 |
| Rocas al empezar          | 3 + nivel, todas grandes, a 130 px o más del centro                               |
| Puntos                    | Grande 20, mediana 50, pequeña 100                                                |
| División                  | Grande en 2 medianas, mediana en 2 pequeñas; la pequeña desaparece                |
| Reaparición               | A los 2 s, en el centro, con 3 s de invencibilidad y parpadeo                     |
| Disparo                   | Uno por pulsación, con 0,2 s de espera como mínimo                                |
| Potenciador               | Uno por nivel: 15 % por roca destruida, y seguro en la quinta. Dura 12 s en juego |
| Disparo triple            | 5 s desde que se toma el potenciador                                              |
| Bordes                    | Nave, balas, rocas y potenciador reaparecen por el lado opuesto                   |
| Paso de tiempo por cuadro | 50 ms como máximo                                                                 |

Dos diferencias a propósito con el original:

- **Frenado de la nave.** El original lo aplica una vez por cuadro, así que la nave se mueve distinto a 60 y a 144 Hz. Aquí se ajusta al tiempo transcurrido, con el comportamiento de 60 Hz como referencia.
- **Disparos durante la reaparición.** El original guarda la pulsación y dispara al reaparecer. Aquí se descarta.

### Controles

| Acción               | Teclado   | Botón táctil      |
| -------------------- | --------- | ----------------- |
| Girar a la izquierda | `←`       | `◀`               |
| Girar a la derecha   | `→`       | `▶`               |
| Propulsar            | `↑`       | `▲`               |
| Disparar             | `Espacio` | `FUEGO`           |
| Empezar              | `Espacio` | Tocar la pantalla |
| Pausar y reanudar    | `P`       | Botón PAUSA       |

### Colores

| Elemento                      | Color                |
| ----------------------------- | -------------------- |
| Nave y sus partículas         | `--cyan`             |
| Rocas y sus partículas        | `--yellow`           |
| Potenciador y tiempo restante | `--magenta`          |
| Balas                         | `--ink`              |
| Llama del propulsor           | Naranja del original |

### Textos nuevos

| Lugar                      | Texto                                                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inicio, con teclado        | `PULSA ESPACIO PARA EMPEZAR`                                                                                                                                                   |
| Inicio, en pantalla táctil | `TOCA PARA EMPEZAR`                                                                                                                                                            |
| Controles, con teclado     | `← → GIRAR · ↑ PROPULSAR · ESPACIO DISPARAR · P PAUSA`                                                                                                                         |
| Descripción larga de ROCAS | `Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Atrapa el potenciador y dispara triple por unos segundos.` |

## Archivos

**Nuevos:**

- `lib/rocas.ts`: el motor, con entidades, reglas y dibujo.
- `components/rocas-screen.tsx`: canvas, bucle, teclado, pantalla de inicio y botones táctiles.

**Modificados:**

- `components/game-player.tsx`: estado único, datos reales en la barra y elección entre ROCAS y la simulación.
- `lib/games.ts`: descripción larga de ROCAS.
- `app/arcade-vault.css`: canvas, pantalla de inicio, botones táctiles y tamaño de la pantalla.
- `CLAUDE.md`: estado del proyecto y ubicación del juego.

`components/game-over-modal.tsx` y `references/` no se modifican. No se agregan dependencias.

## Plan de implementación

1. **Estado del reproductor.** Reemplazar en `components/game-player.tsx` los booleanos `paused` y `over` por `PlayerStatus`.
   - Los 8 juegos siguen simulados y se comportan igual que antes.
2. **Motor.** Crear `lib/rocas.ts` con las clases y reglas del original, en TypeScript estricto.
   - El estado vive dentro de `createRocas()`, sin variables globales.
   - No incluye el marcador ni el texto de GAME OVER del original.
   - Los colores son constantes del módulo, con los mismos valores que los tokens de `app/globals.css`.
3. **Juego en pantalla.** Crear `components/rocas-screen.tsx` y mostrarlo en el reproductor cuando `game.id` es `rocas`.
   - Incluye el canvas, el bucle con `requestAnimationFrame`, el teclado y la pantalla de inicio.
   - El juego usa siempre coordenadas de 800×600. La resolución del canvas sigue su tamaño visible y la densidad de la pantalla, hasta 2×.
   - El bucle solo corre en `playing`, y en `over` hasta que se abre el modal. Al reanudar no cuenta el tiempo en pausa.
   - El reproductor recibe `RocasStats` solo cuando cambia algún valor, no en cada cuadro.
   - La barra muestra siempre 3 corazones. Los perdidos se ven atenuados, y `aria-label` dice cuántos quedan.
   - El tiempo del disparo triple se dibuja en una esquina del canvas, a 11 px reales como mínimo.
4. **Teclado y foco.** Completar el manejo de teclas.
   - Se escuchan en `window`, así no hace falta pulsar antes sobre el juego.
   - Durante la partida, las flechas y el espacio no desplazan la página.
   - Se ignoran las repeticiones automáticas y las combinaciones con Ctrl, Alt o Meta.
   - Al empezar, reanudar o reiniciar, el foco pasa a la pantalla del juego. Si quedara en PAUSA, el espacio pulsaría ese botón.
   - Con el foco en un botón o un enlace, el espacio lo acciona y no dispara.
5. **Pausa.** Agregar la tecla P y la pausa automática.
   - La automática responde a `blur` de la ventana y a `visibilitychange`, solo durante la partida.
   - Al pausar se sueltan todos los controles.
   - PAUSA y FIN están deshabilitados en la pantalla de inicio.
6. **Fin y reinicio.** Conectar el fin de la partida con el modal existente.
   - Al perder la última vida, el modal se abre 1 s después. Así se ve la explosión y no se escriben espacios en el campo del nombre.
   - Durante ese segundo, PAUSA y FIN están deshabilitados.
   - FIN termina la partida y abre el modal al instante, con el puntaje actual.
   - JUGAR DE NUEVO empieza otra partida sin pasar por la pantalla de inicio.
   - Al salir de la pantalla se descarta la partida, con la limpieza de `useLayoutEffect` que ya existe.
7. **Botones táctiles.** Agregarlos debajo de la pantalla CRT.
   - Se muestran solo con `@media (pointer: coarse)`.
   - Usan Pointer Events con captura, para mantener varios apretados a la vez.
   - Mantener un botón no selecciona texto, no abre el menú contextual y no hace zoom.
   - Cada uno lleva `aria-label` con su acción.
8. **Tamaño.** Limitar la pantalla de ROCAS según el alto de la ventana.
   - La barra del reproductor y la pantalla entran juntas, sin desplazar la página.
   - La pantalla conserva la proporción 4:3 y nunca mide menos de 320 px de ancho, o el ancho disponible si es menor.
   - Hasta 480 px, el marco CRT se afina para dejar más lugar al juego.
9. **Textos y documentación.** Corregir la descripción de ROCAS y actualizar `CLAUDE.md`.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/juegos/rocas/jugar` carga y se juega sin errores ni avisos de hidratación en la consola.
- [ ] El build muestra las mismas rutas estáticas que antes de este spec.
- [ ] `/juegos/rocas` muestra la descripción nueva, sin mencionar OVNIs.

**Inicio**

- [ ] Al entrar se ven los controles y `PULSA ESPACIO PARA EMPEZAR`, y nada se mueve.
- [ ] En la pantalla de inicio, PAUSA y FIN no se pueden pulsar.
- [ ] Espacio, o un clic en la pantalla, empieza la partida con 4 rocas, 3 vidas, nivel 01 y puntaje 0.
- [ ] La pulsación que empieza la partida no dispara.

**Juego**

- [ ] `←` y `→` giran la nave, y `↑` la propulsa y muestra la llama.
- [ ] Mantener el espacio apretado dispara una sola vez.
- [ ] Destruir una roca grande, una mediana y una pequeña suma 20, 50 y 100 puntos.
- [ ] Una roca grande se divide en 2 medianas, y una mediana en 2 pequeñas.
- [ ] La nave, las balas y las rocas que salen por un borde aparecen por el opuesto.
- [ ] Al chocar se pierde un corazón, y la nave reaparece a los 2 s parpadeando.
- [ ] Durante el parpadeo, una roca no destruye la nave.
- [ ] En cada nivel aparece un potenciador, a más tardar con la quinta roca destruida.
- [ ] El potenciador da disparo triple por 5 s, con el tiempo restante a la vista.
- [ ] Al destruir todas las rocas, el nivel sube a 02 y aparecen 5 rocas grandes.
- [ ] El puntaje, las vidas y el nivel se ven en la barra y no se repiten en el canvas.
- [ ] Con pasos de 1/60 s y de 1/144 s, un segundo de propulsión lleva la nave a la misma velocidad, con una diferencia menor al 2 %.

**Pausa**

- [ ] El botón PAUSA y la tecla P detienen todo y muestran `EN PAUSA`; REANUDAR y P continúan desde el mismo punto.
- [ ] Cambiar de pestaña o de ventana pausa la partida, y al volver sigue en pausa.
- [ ] Si se pausa con `←` apretada y se suelta en pausa, la nave no gira al reanudar.
- [ ] Después de pulsar REANUDAR con el mouse, el espacio dispara y no vuelve a pausar.

**Fin de la partida**

- [ ] Al perder la tercera vida, el modal se abre 1 s después, con el mismo puntaje que la barra.
- [ ] FIN abre el modal al instante, con el puntaje actual.
- [ ] En el modal se puede escribir la letra P y espacios en el nombre.
- [ ] JUGAR DE NUEVO empieza otra partida desde 0, sin pantalla de inicio, y el teclado responde sin hacer clic.
- [ ] GUARDAR PUNTUACIÓN muestra la confirmación, sin guardar nada.
- [ ] Al salir en plena partida y volver, se ve la pantalla de inicio con puntaje 0.

**Pantalla y teléfonos**

- [ ] A 1280×720, la barra del reproductor y la pantalla del juego se ven enteras sin desplazar la página.
- [ ] Durante la partida, las flechas y el espacio no desplazan la página.
- [ ] Con pantalla táctil se ven los 4 botones y `TOCA PARA EMPEZAR`; con mouse no se ven los botones.
- [ ] Se puede girar, propulsar y disparar a la vez con los botones táctiles.
- [ ] Mantener apretado un botón táctil no selecciona texto ni abre un menú.
- [ ] A 375 px no hay desplazamiento horizontal, y ningún botón ni texto queda cortado.

**Lo que no cambia**

- [ ] Los otros 7 juegos conservan la simulación, la pausa y el modal, y empiezan sin pantalla de inicio.
- [ ] Sin sesión se puede jugar ROCAS como `INVITADO`; con sesión se ve el nombre de la cuenta.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** el juego va en ROCAS, que ya es un juego de asteroides. Conserva id, título y portada.
- **No:** entrada nueva o cambio de nombre a ASTEROIDES. Habría dos juegos iguales o cambiaría la URL.
- **Sí:** guardar sigue simulado. Los puntajes reales exigen decidir sobre invitados, trampas y rankings, y pasan al SPEC 06.
- **No:** récord en `localStorage`. Se descartaría al llegar los puntajes en la base.
- **Sí:** botones táctiles. El detalle ya promete `TECLADO / TÁCTIL`.
- **Sí:** colores neón, con las formas y la jugabilidad del original.
- **Sí:** pantalla de inicio. Evita perder una vida mientras se leen los controles.
- **Sí:** marcador solo en la barra. Repetirlo en el canvas no agrega información.
- **Sí:** pausa con botón, con P y automática.
- **Sí:** un disparo por pulsación, como el original. Repetir al mantener haría el juego más fácil.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** motor separado de React. El bucle no provoca renders y las reglas se pueden probar sin la interfaz.
- **No:** mostrar el original en un `<iframe>`. La barra, la pausa y el modal no compartirían su estado.
- **No:** un sistema genérico de juegos. Hay uno solo; el contrato común se define al sumar el segundo.
- **Sí:** corregir el frenado de la nave. Sin eso, el puntaje dependería del monitor.
- **Sí:** esperar 1 s antes del modal. El jugador suele estar pulsando espacio al perder.
- **Sí:** limitar el tamaño según el alto de la ventana. Con el tamaño actual, el juego no entra completo en una notebook.
- **Sí:** balas claras y llama naranja. Se distinguen de la nave y de las rocas.
- **No:** agregar un framework de testing. Es una decisión para todo el proyecto y va aparte.

## Riesgos

| Riesgo                                                                                         | Mitigación                                                                                                 |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| El brillo del canvas (`shadowBlur`) puede bajar los cuadros por segundo en teléfonos.          | Brillo suave y resolución limitada a 2×. Si no alcanza, se reemplaza por un trazo ancho semitransparente.  |
| A 375 px la pantalla del juego mide cerca de 300 px y las rocas pequeñas se ven diminutas.     | Se acepta. El marco CRT se afina y todos los textos fuera del canvas son HTML.                             |
| Next.js oculta la página al navegar en vez de desmontarla, y el bucle podría seguir corriendo. | Los efectos cancelan el bucle y quitan los eventos en su limpieza. Se comprueba al salir en plena partida. |
| En desarrollo, React ejecuta los efectos dos veces y podría haber dos bucles a la vez.         | Cada efecto cancela su propio `requestAnimationFrame`.                                                     |
| Los rankings inventados no guardan relación con los puntajes reales de ROCAS.                  | Se acepta hasta el SPEC 06.                                                                                |
| El puntaje se calcula en el navegador y se puede alterar.                                      | Hoy no tiene efecto, porque no se guarda. El SPEC 06 debe resolverlo.                                      |

## Qué **no** está en este spec

- Puntajes guardados, rankings reales y récord personal.
- Sonido.
- OVNIs y otras mecánicas nuevas.
- Versiones jugables de los otros 7 juegos.
- Mandos y teclas configurables.
- Diseño para teléfonos en horizontal.

Cada uno de estos puntos, si llega, va en su propio spec.
