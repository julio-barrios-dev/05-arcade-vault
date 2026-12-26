# SPEC 01 — MVP visual de Arcade Vault

> **Estado:** Implementado
> **Depende de:** ninguno
> **Fecha:** 2026-12-25
> **Objetivo:** Implementar en Next.js las 5 pantallas de `references/templates/` con datos mock y sin ningún juego real.

## Por qué existe este spec

Las plantillas son un prototipo de una sola página: React 18 en el navegador, navegación por hash y variables globales.
El proyecto usa App Router con `cacheComponents`, así que no alcanza con copiar los archivos.
Este spec fija qué se conserva del prototipo y qué se adapta.

Punto de partida: los estilos (`app/arcade-vault.css`), los tokens (`app/globals.css`), las fuentes y los fondos (`app/layout.tsx`) ya están portados.
Faltan las rutas, los componentes y los datos.

## Alcance

**Incluye:**

- Cinco pantallas, cada una con su ruta:

  | Pantalla           | Ruta                 | Plantilla         |
  | ------------------ | -------------------- | ----------------- |
  | Biblioteca         | `/`                  | `biblioteca.jsx`  |
  | Detalle de juego   | `/juegos/[id]`       | `detalle.jsx`     |
  | Reproductor        | `/juegos/[id]/jugar` | `reproductor.jsx` |
  | Salón de la Fama   | `/salon`             | `salon.jsx`       |
  | Acceso             | `/acceso`            | `auth.jsx`        |

- Barra de navegación, menú móvil y pie de página compartidos.
- Los 8 juegos mock y las tablas de puntajes generadas de `data.jsx`.
- Búsqueda por nombre y filtro por categoría en la Biblioteca.
- Sesión simulada: guarda solo el nombre en `localStorage`.
- Simulación decorativa del Reproductor: puntaje y nivel automáticos, pausa y modal de fin de juego.
- Pantalla 404 con el estilo del sitio, para ids de juego inexistentes y rutas desconocidas.
- HTML semántico y navegable por teclado, con la misma apariencia que la plantilla.
- Título y descripción del sitio en `metadata`.

**Fuera de alcance (para futuros specs):**

- Cualquier juego jugable, controles de teclado o táctiles y pérdida de vidas.
- Autenticación real, validación de credenciales y registro de usuarios.
- Acceso con Google o GitHub: los botones se ven, pero no hacen nada.
- Persistencia de puntajes y rankings reales.
- Sistema de créditos: el contador queda fijo en `CRÉDITOS · 03`.
- Backend, base de datos y API.
- Framework de testing.

## Modelo de datos

Los tipos y datos de juegos viven en `lib/games.ts`:

```ts
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string; // p. ej. "bloque-buster"; es el segmento [id] de la URL
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string; // clase CSS, p. ej. "cover-bricks"
  color: GameColor;
  best: number;
  plays: string; // ya formateado, p. ej. "12.4K"
};
```

`lib/games.ts` exporta `GAMES`, `CATS` (con `"TODOS"` al inicio) y `getGame(id)`, que devuelve `Game | undefined`.

Los puntajes viven en `lib/scores.ts`:

```ts
export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string; // "DD/MM/2026"
};
```

`lib/scores.ts` exporta `seededScores(seed, count)`, con el mismo algoritmo que la plantilla.

La sesión vive en `lib/session.ts`:

```ts
export type SessionUser = { name: string };
// localStorage["av_user"] = '{"name":"PX_KAI"}'
```

`lib/session.ts` exporta `useSession()`, `signIn(name)` y `signOut()`.

Convenciones:

- El nombre se guarda en mayúsculas y con un máximo de 10 caracteres.
- Si el usuario deja el nombre vacío, se usa `PLAYER1`.
- La contraseña y el correo nunca se guardan.
- Un `av_user` ausente o corrupto equivale a no tener sesión.
- Los números se muestran con `toLocaleString("es-ES")`.
- Semillas: el Detalle usa `id.length * 17 + 3` con 10 filas y el Salón usa `id.length * 23 + 7` con 12 filas.

## Archivos

**Nuevos:**

- `lib/games.ts`, `lib/scores.ts`, `lib/session.ts`
- `components/nav.tsx`, `components/footer.tsx`
- `components/library.tsx`, `components/game-card.tsx`
- `components/game-detail.tsx`
- `components/game-player.tsx`, `components/game-over-modal.tsx`
- `components/hall-of-fame.tsx`
- `components/auth-form.tsx`
- `app/juegos/[id]/page.tsx`, `app/juegos/[id]/jugar/page.tsx`
- `app/salon/page.tsx`, `app/acceso/page.tsx`
- `app/not-found.tsx`

**Modificados:**

- `app/layout.tsx`: `metadata`, navegación, `<main className="av-main">` y pie.
- `app/page.tsx`: la Biblioteca reemplaza la página de Create Next App.
- `app/arcade-vault.css`: solo los ajustes que exige el HTML semántico.

`references/templates/` no se modifica.

## Plan de implementación

Hasta completar el paso 9, los enlaces a pantallas pendientes muestran un 404. Es esperable.

1. **Datos.** Crear `lib/games.ts` y `lib/scores.ts` portando `data.jsx` con tipos. Verificar: `npx tsc --noEmit` pasa.
2. **Sesión.** Crear `lib/session.ts` con `useSyncExternalStore`. El servidor siempre ve «sin sesión». Si `localStorage` falla, la sesión queda en memoria.
3. **Marco común.** Crear `components/nav.tsx` y `components/footer.tsx`, y montarlos en `app/layout.tsx`.
   - La navegación usa `usePathname` y va dentro de `<Suspense>`, porque un id desconocido suspende el prerender.
   - «Biblioteca» queda activa en `/` y en todo `/juegos/...`.
   - El menú móvil cerrado lleva `inert`, para que sus enlaces no reciban foco.
   - Con sesión, el menú móvil muestra «Cerrar sesión» en lugar de «Cuenta».
   - Actualizar `metadata` con el título `Arcade Vault · Portal Retro`.
4. **Biblioteca.** Crear `components/game-card.tsx` y `components/library.tsx`, y usarlos en `app/page.tsx`.
   - La tarjeta conserva la inclinación con el mouse.
   - Toda la tarjeta y su botón JUGAR llevan a `/juegos/[id]`, sin anidar elementos interactivos.
5. **Detalle.** Crear `components/game-detail.tsx` y `app/juegos/[id]/page.tsx`, con `generateStaticParams` para los 8 juegos y `notFound()` si el id no existe.
6. **Reproductor.** Crear `components/game-player.tsx` y `app/juegos/[id]/jugar/page.tsx`, con el mismo tratamiento de ids.
   - Incluye HUD, pantalla CRT, simulación y pausa.
   - Cada 220 ms el puntaje sube entre 10 y 99 puntos.
   - El nivel es `1 + Math.floor(score / 2500)`.
   - Las vidas quedan fijas en 3.
7. **Fin de juego.** Crear `components/game-over-modal.tsx` y conectarlo al botón FIN.
   - GUARDAR PUNTUACIÓN muestra `▸ PUNTUACIÓN GUARDADA_` y no escribe datos.
   - Al salir de la pantalla, la partida se reinicia con una limpieza de `useLayoutEffect`.
8. **Salón de la Fama.** Crear `components/hall-of-fame.tsx` y `app/salon/page.tsx`, con pestañas por juego, podio, tabla y la fila propia si hay sesión.
9. **Acceso.** Crear `components/auth-form.tsx` y `app/acceso/page.tsx`, con las pestañas INICIAR SESIÓN y CREAR CUENTA.
   - Enviar el formulario inicia la sesión simulada y lleva a `/`.
   - JUGAR COMO INVITADO cierra la sesión, si la hay, y lleva a `/`.
   - Los campos se vacían al salir de la pantalla.
10. **404 y foco.** Crear `app/not-found.tsx` con un enlace a la Biblioteca. Agregar a `app/arcade-vault.css` los estilos de `:focus-visible` que falten. En `.btn` el indicador va por dentro, porque su `clip-path` recorta el contorno exterior.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores.
- [ ] Las 5 rutas cargan sin errores ni avisos de hidratación en la consola.
- [ ] Recargar cualquiera de las 5 rutas muestra la misma pantalla.
- [ ] El botón atrás del navegador vuelve a la pantalla anterior.
- [ ] La pestaña del navegador muestra `Arcade Vault · Portal Retro`.
- [ ] A 1280 px y a 375 px de ancho, cada pantalla tiene los mismos bloques, textos y colores que la plantilla.
- [ ] A 375 px ninguna pantalla tiene desplazamiento horizontal.

**Navegación**

- [ ] «Biblioteca» aparece activa en `/`, `/juegos/caida` y `/juegos/caida/jugar`.
- [ ] A 840 px o menos se ve el botón ≡, que abre el menú móvil.
- [ ] El menú móvil se cierra al tocar el fondo o elegir una opción.
- [ ] Con el menú móvil cerrado, la tecla Tab no enfoca sus enlaces.

**Biblioteca**

- [ ] Se ven 8 tarjetas al entrar.
- [ ] Escribir `ca` deja solo CAÍDA y ROCAS.
- [ ] Elegir SHOOTER deja solo INVASORES y ROCAS.
- [ ] Una búsqueda sin coincidencias muestra `NO HAY RESULTADOS`.
- [ ] Pulsar una tarjeta o su botón JUGAR abre el detalle de ese juego.

**Detalle**

- [ ] `/juegos/caida` muestra los datos de CAÍDA y 10 puntajes.
- [ ] JUGAR AHORA abre `/juegos/caida/jugar`.
- [ ] VOLVER AL VAULT abre `/`.
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran la pantalla 404 del sitio.

**Reproductor**

- [ ] El puntaje sube solo al entrar.
- [ ] PAUSA detiene el puntaje y muestra `EN PAUSA`; REANUDAR lo continúa.
- [ ] FIN detiene el puntaje y abre el modal con el puntaje final.
- [ ] El nombre es el de la sesión, o `INVITADO` si no hay sesión.
- [ ] GUARDAR PUNTUACIÓN muestra la confirmación y no crea la clave `av_scores`.
- [ ] JUGAR DE NUEVO cierra el modal y reinicia el puntaje desde 0.
- [ ] Salir con el modal abierto y volver a entrar muestra una partida nueva.

**Salón de la Fama**

- [ ] Se ven 8 pestañas, el podio y 12 filas.
- [ ] Cambiar de pestaña marca ese juego como activo.
- [ ] La fila propia aparece con sesión y no aparece sin sesión.

**Acceso y sesión**

- [ ] Entrar con el usuario `px_kai` lleva a `/` y la barra muestra `PX_KAI`.
- [ ] La sesión se mantiene al recargar.
- [ ] `av_user` contiene solo el nombre.
- [ ] CREAR CUENTA agrega el campo de correo electrónico.
- [ ] Al volver a `/acceso` después de entrar, los campos están vacíos.
- [ ] Pulsar el nombre en la barra cierra la sesión.
- [ ] En el menú móvil, «Cerrar sesión» cierra la sesión.
- [ ] Con `av_user` corrupto, el sitio carga sin sesión y sin errores.

**Teclado**

- [ ] Con Tab y Enter se puede ir de la Biblioteca al Reproductor y abrir el modal de fin de juego.
- [ ] Todo elemento enfocado con Tab tiene un indicador visible.
- [ ] Pulsar la etiqueta de un campo de `/acceso` enfoca ese campo.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** rutas reales en español. Coinciden con la interfaz y con los ids, y permiten enlaces directos.
- **No:** página única con hash. Se pierden las ventajas del App Router.
- **Sí:** sesión simulada en `localStorage`. Permite ver los estados con y sin sesión.
- **Sí:** simulación completa del Reproductor. Es decorativa y muestra todos los estados visuales.
- **No:** escribir `av_scores`. En la plantilla ninguna pantalla lo lee.
- **Sí:** `components/` y `lib/` en la raíz. `app/` queda solo con rutas y estilos.
- **Sí:** misma apariencia con HTML semántico. La copia literal no se puede usar con teclado.
- **Sí:** GOOGLE, GITHUB y los créditos visibles y sin acción. Respeta el diseño.
- **Sí:** «Cerrar sesión» en el menú móvil. «Cuenta» llevaba al formulario de acceso aun con sesión.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** el nombre del producto es «Arcade Vault». El pedido decía «Arcade Bot», pero las plantillas y el repo usan «Arcade Vault».
- **Sí:** reutilizar `app/arcade-vault.css`. Reescribirlo con utilidades de Tailwind no cambia el resultado y arriesga la fidelidad.
- **Sí:** nivel calculado a partir del puntaje. La fórmula de la plantilla puede saltear niveles o subir varios seguidos.
- **Sí:** pantalla 404 propia. La plantilla deja la página vacía si el id no existe.
- **Sí:** conservar la búsqueda y el filtro al volver a la Biblioteca. Es el comportamiento por defecto con `cacheComponents` y evita repetir la búsqueda.
- **Sí:** reiniciar el Reproductor y el Acceso al salir. Evita mostrar un modal viejo o una contraseña ya escrita.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Con `cacheComponents`, Next.js oculta las páginas al navegar en vez de desmontarlas, y su estado reaparece al volver. | Limpieza con `useLayoutEffect` en Reproductor y Acceso (pasos 7 y 9). Ver `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`. |
| La sesión solo existe en el navegador y puede causar errores de hidratación. | `useSyncExternalStore` con «sin sesión» en el servidor. Al recargar puede verse un instante «Iniciar Sesión». |
| `usePathname` en el layout rompe el build con ids desconocidos. | `<Suspense>` alrededor de la navegación y `generateStaticParams` en ambas rutas de juego. |
| Los datos mock no son coherentes entre sí: el mejor puntaje del juego no coincide con su tabla, y los ids del mismo largo (`caida` y `rocas`) comparten puntajes. | Se acepta: es así en la plantilla. Se resuelve cuando haya puntajes reales. |

## Qué **no** está en este spec

- Juegos jugables.
- Autenticación real, ni acceso con Google o GitHub.
- Puntajes guardados o rankings reales.
- Sistema de créditos.
- Backend o base de datos.
- Tests automatizados.

Cada uno de estos puntos, si llega, va en su propio spec.
