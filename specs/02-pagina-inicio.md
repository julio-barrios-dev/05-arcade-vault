# SPEC 02 — Página de inicio

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-25
> **Objetivo:** Implementar en `/` la página de inicio de `home.jsx` y mudar la Biblioteca a `/juegos`.

La plantilla está en `references/templates/home-about/home-about/`.
En este spec, «la plantilla» es esa carpeta.

## Alcance

**Incluye:**

- Página de inicio en `/`, con las secciones de `home.jsx` en este orden:

  | Sección             | Contenido                                                          |
  | ------------------- | ------------------------------------------------------------------ |
  | Portada             | Título, botones y 8 figuras flotantes                              |
  | `// 01`             | ¿POR QUÉ ARCADE VAULT?, con 4 tarjetas                             |
  | `// 02`             | JUEGOS DISPONIBLES AHORA, con los primeros 6 juegos de `GAMES`     |
  | Estadísticas        | 3 bloques                                                          |
  | `// 03`             | ACTIVIDAD EN VIVO, con 7 puntuaciones y el top 5 de jugadores      |
  | `// 04`             | PRECIOS, con el plan único y 3 preguntas frecuentes                |
  | Cierre              | ¿LISTO PARA JUGAR?                                                 |

- Biblioteca en `/juegos`, sin cambios de aspecto ni de comportamiento.
- Enlace «Inicio» en la barra y en el menú móvil.
- Actualización de los enlaces que apuntaban a la Biblioteca en `/`.
- Botones de registro que cambian si hay sesión.
- `/acceso?modo=registro`, que abre la pestaña CREAR CUENTA.
- Aparición de las secciones al hacer scroll.
- Adaptación a teléfonos, hasta 480 px.

**Fuera de alcance (para futuros specs):**

- Página «Acerca de» y formulario de contacto (`about.jsx`).
- Enlace «Acerca de» en la navegación.
- Gamepad y selector de temas: sus estilos vienen en el `styles.css` de la plantilla, pero ninguna pantalla los usa.
- Actividad, ranking y estadísticas reales.
- Soporte de `prefers-reduced-motion`.
- Redirecciones por el cambio de ruta de la Biblioteca.

## Modelo de datos

Los datos mock de la actividad viven en `lib/activity.ts`:

```ts
import type { GameColor } from "@/lib/games";

export type RecentScore = {
  player: string;
  game: string; // nombre visible, p. ej. "Bloque Buster"
  score: number;
  ago: string; // p. ej. "hace 2 min"
  color: GameColor;
};

export type TopPlayer = {
  rank: number;
  player: string;
  score: number;
};
```

`lib/activity.ts` exporta `RECENT_SCORES` (7 filas) y `TOP_PLAYERS` (5 filas), con los valores de `home.jsx`.

Convenciones:

- Los números se muestran con `toLocaleString("es-ES")`, como en el SPEC 01.
- Los textos de las secciones quedan en sus componentes, porque no se reutilizan.
- `modo=registro` es el único valor reconocido de `modo`. Cualquier otro equivale a no tenerlo.
- No se agregan claves a `localStorage`.

### Textos que cambian respecto de la plantilla

| Lugar                        | Plantilla                                  | Este spec                                          |
| ---------------------------- | ------------------------------------------ | -------------------------------------------------- |
| Tarjeta JUEGOS CLÁSICOS      | `Arkanoid, Tetris, Snake y muchos más.`    | `Bloque Buster, Caída, Serpentina y muchos más.`   |
| Primer bloque de estadísticas | `12+`                                     | `GAMES.length` (hoy, `8`)                          |

Todos los demás textos son iguales a los de la plantilla.

## Archivos

**Nuevos:**

- `app/juegos/page.tsx`
- `lib/activity.ts`
- `components/home.tsx`: las secciones de la página.
- `components/home-silhouettes.tsx`: las figuras flotantes.
- `components/feature-icon.tsx`: los 4 íconos de las tarjetas.
- `components/mini-card.tsx`
- `components/reveal.tsx`: la aparición al hacer scroll.
- `components/signup-cta.tsx`: los dos botones que dependen de la sesión.

**Modificados:**

- `app/page.tsx`: muestra el Inicio en lugar de la Biblioteca.
- `app/acceso/page.tsx` y `components/auth-form.tsx`: lectura de `modo`.
- `components/nav.tsx`: enlace «Inicio» y nueva ruta de la Biblioteca.
- `components/game-detail.tsx`, `components/game-over-modal.tsx`, `components/hall-of-fame.tsx` y `app/not-found.tsx`: enlaces a `/juegos`.
- `app/arcade-vault.css`: estilos del Inicio.
- `CLAUDE.md`: pantallas y rutas actuales.

`references/templates/` no se modifica.

## Plan de implementación

1. **Mudanza de la Biblioteca.** Crear `app/juegos/page.tsx` con `<Library />` y apuntar a `/juegos` los enlaces del detalle, el modal, el Salón y la pantalla 404.
   - `/` sigue mostrando la Biblioteca hasta el paso 4.
   - Los `router.push("/")` de `components/auth-form.tsx` no se tocan: el destino pedido es el Inicio.
2. **Navegación.** Agregar «Inicio» como primer enlace en la barra y en el menú móvil de `components/nav.tsx`.
   - «Inicio» queda activo solo en `/`.
   - «Biblioteca» lleva a `/juegos` y queda activa en `/juegos` y en todo `/juegos/...`.
   - El logo sigue llevando a `/`.
3. **Estilos.** Copiar a `app/arcade-vault.css` los bloques HOME PAGE, ACTIVITY y PRICING de la plantilla.
   - No copiar ABOUT PAGE, GAMEPAD, `.live-led` ni `.tp-bar`.
   - Renombrar `@keyframes bounce` a `av-bounce`, porque Tailwind define uno con el mismo nombre.
4. **Portada.** Crear `components/home-silhouettes.tsx` y `components/home.tsx`, y usarlos en `app/page.tsx`.
   - EXPLORAR JUEGOS lleva a `/juegos`.
   - CREAR CUENTA lleva a `/acceso`.
5. **Aparición al hacer scroll.** Crear `components/reveal.tsx` con `IntersectionObserver` y umbral `0.12`.
   - Es un Client Component que recibe la sección como `children`; el resto del Inicio queda en el servidor.
   - Una sección que ya apareció no vuelve a ocultarse.
6. **Tarjetas, juegos y estadísticas.** Crear `components/feature-icon.tsx` y `components/mini-card.tsx`, y agregar las secciones `// 01`, `// 02` y estadísticas.
   - Cada tarjeta de juego es un único enlace a `/juegos/[id]`.
   - VER TODOS LOS JUEGOS lleva a `/juegos`.
7. **Actividad.** Crear `lib/activity.ts` y agregar la sección `// 03`.
   - VER SALÓN lleva a `/salon`.
8. **Precios y cierre.** Agregar la sección `// 04` y el cierre.
   - EMPEZAR GRATIS lleva a `/acceso`.
   - INSERTAR MONEDA lleva a `/juegos`.
9. **Pestaña de registro.** Hacer que `/acceso?modo=registro` abra la pestaña CREAR CUENTA.
   - Leer `modo` con `useSearchParams`, dentro de un `<Suspense>` cuyo fallback es el formulario en INICIAR SESIÓN.
   - La pestaña elegida a mano tiene prioridad sobre la URL y se olvida al salir de la pantalla.
   - Apuntar CREAR CUENTA y EMPEZAR GRATIS a `/acceso?modo=registro`.
10. **Botones según la sesión.** Crear `components/signup-cta.tsx` con `useSession()` y reemplazar los dos botones de registro.
    - Con sesión, CREAR CUENTA no se muestra.
    - Con sesión, EMPEZAR GRATIS conserva su texto y lleva a `/juegos`.
11. **Teléfonos.** Agregar las reglas necesarias en un bloque `@media (max-width: 480px)` de `app/arcade-vault.css`.
    - Revisar el título de la portada, los botones `.btn.xl` y el sello FREE PLAY.
12. **Documentación.** Actualizar en `CLAUDE.md` el estado del proyecto, las pantallas y la ubicación de la nueva plantilla.

El HTML es semántico, como en el SPEC 01: un solo `<h1>`, un `<h2>` por sección, enlaces para navegar y listas donde corresponda.
Las figuras y los íconos llevan `aria-hidden="true"`.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] `/`, `/juegos` y `/acceso?modo=registro` cargan sin errores ni avisos de hidratación en la consola.
- [ ] A 1280 px y a 375 px, el Inicio tiene los mismos bloques, colores y textos que la plantilla, salvo los dos textos de la tabla.
- [ ] A 375 px, ningún texto ni botón del Inicio queda cortado y no hay desplazamiento horizontal.

**Navegación**

- [ ] «Inicio» aparece activo en `/` y no en `/juegos`.
- [ ] «Biblioteca» aparece activa en `/juegos`, `/juegos/caida` y `/juegos/caida/jugar`, y no en `/`.
- [ ] El menú móvil muestra «Inicio», «Biblioteca» y «Salón de la Fama».
- [ ] No hay ningún enlace a «Acerca de».
- [ ] El logo lleva a `/`.
- [ ] VOLVER AL VAULT, en el detalle y en el modal de fin de juego, lleva a `/juegos`.
- [ ] VOLVER A LA BIBLIOTECA, en el Salón y en la pantalla 404, lleva a `/juegos`.

**Biblioteca**

- [ ] `/juegos` muestra las 8 tarjetas, la búsqueda y los filtros.
- [ ] La búsqueda y el filtro se conservan al abrir un juego y volver.

**Inicio**

- [ ] EXPLORAR JUEGOS, VER TODOS LOS JUEGOS e INSERTAR MONEDA llevan a `/juegos`.
- [ ] Se ven 6 tarjetas de juego y cada una abre el detalle de su juego.
- [ ] El primer bloque de estadísticas muestra `8`.
- [ ] La tarjeta JUEGOS CLÁSICOS no nombra Arkanoid, Tetris ni Snake.
- [ ] Se ven 7 puntuaciones recientes y 5 jugadores en el top.
- [ ] VER SALÓN lleva a `/salon`.
- [ ] Cada sección aparece al llegar a ella con el scroll.
- [ ] Al ir a otra pantalla y volver, las secciones que ya aparecieron siguen visibles.

**Acceso y sesión**

- [ ] Sin sesión, CREAR CUENTA y EMPEZAR GRATIS abren `/acceso` en la pestaña CREAR CUENTA.
- [ ] «Iniciar Sesión», en la barra, abre `/acceso` en la pestaña INICIAR SESIÓN.
- [ ] En `/acceso?modo=registro` se puede cambiar a la pestaña INICIAR SESIÓN.
- [ ] `/acceso?modo=otro` abre la pestaña INICIAR SESIÓN.
- [ ] Iniciar sesión, crear cuenta y JUGAR COMO INVITADO llevan a `/`.
- [ ] Con sesión, CREAR CUENTA no se ve en el Inicio.
- [ ] Con sesión, EMPEZAR GRATIS lleva a `/juegos`.
- [ ] Al cerrar la sesión desde el Inicio, CREAR CUENTA vuelve a aparecer sin recargar.

**Teclado**

- [ ] Con Tab y Enter se puede usar cada enlace del Inicio.
- [ ] Todo elemento del Inicio enfocado con Tab tiene un indicador visible.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** solo la página de inicio. «Acerca de» queda para otro spec y su enlace no se muestra, para no llevar a un 404.
- **Sí:** Biblioteca en `/juegos`. Es la raíz de las rutas que ya existen.
- **No:** `/biblioteca`. Deja el listado y el detalle en ramas distintas.
- **Sí:** el acceso lleva al Inicio.
- **No:** llevar a la Biblioteca después de entrar, aunque era el comportamiento del SPEC 01.
- **Sí:** corregir la cantidad y los nombres de los juegos. Son datos que el sitio puede comprobar.
- **Sí:** dejar las demás promesas, como guardar puntuaciones o los juegos nuevos cada mes. Son la propuesta del producto y el sitio es un MVP con datos mock.
- **Sí:** adaptar los botones de registro a la sesión. Después de entrar se llega al Inicio, y no tiene sentido invitar a registrarse.
- **Sí:** `/acceso?modo=registro`. El botón CREAR CUENTA abre la pestaña que promete.
- **Sí:** animar siempre, como la plantilla.
- **No:** respetar `prefers-reduced-motion` en este spec.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** nombrar Bloque Buster, Caída y Serpentina. Son los equivalentes del catálogo a Arkanoid, Tetris y Snake.
- **Sí:** calcular la cantidad con `GAMES.length`. El número no se desactualiza al agregar juegos.
- **Sí:** los enlaces VOLVER siguen llevando a la Biblioteca. Conservan su destino, aunque cambie la ruta.
- **No:** redirigir a `/juegos` a quien tenga guardada `/`. La Biblioteca queda a un clic del Inicio.
- **No:** copiar los estilos sin uso de la plantilla. `.tp-bar` no se ve en pantalla, porque su relleno no tiene estilos.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Sin JavaScript, o si falla, las secciones con aparición quedan invisibles. | Se acepta: es así en la plantilla. La portada no usa la aparición y siempre se ve. |
| La sesión solo existe en el navegador: al recargar con sesión, CREAR CUENTA puede verse un instante. | Se acepta, igual que con «Iniciar Sesión» en el SPEC 01. |
| `useSearchParams` sin `<Suspense>` puede romper el prerender de `/acceso`. | `<Suspense>` con el formulario como fallback (paso 9). |
| Next.js oculta las páginas al navegar en vez de desmontarlas, y la pestaña elegida reaparecería. | La limpieza con `useLayoutEffect` que ya tiene `components/auth-form.tsx` también olvida la pestaña. |
| El título de la portada y los botones grandes no entran en 375 px, y `overflow-x: hidden` en `body` oculta el desborde. | Paso 11. Se verifica que nada quede cortado, no solo que no haya scroll. |

## Qué **no** está en este spec

- Página «Acerca de», formulario de contacto y su enlace.
- Gamepad y selector de temas.
- Actividad, ranking y estadísticas reales.
- Soporte de `prefers-reduced-motion`.
- Redirecciones.
- Cambios en el diseño de la Biblioteca o de las demás pantallas.

Cada uno de estos puntos, si llega, va en su propio spec.
