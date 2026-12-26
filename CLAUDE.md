# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. Se desarrolla con Spec Driven Design (flujo `/spec` → `/spec-impl`), siguiendo las prácticas de las skills `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`).

Estado actual: están implementados el MVP visual (`specs/01-mvp-visual.md`), la página de inicio (`specs/02-pagina-inicio.md`), «Acerca de» con su formulario de contacto (`specs/03-acerca-de-y-contacto.md`), las cuentas con Supabase (`specs/04-supabase-y-autenticacion.md`) y ROCAS, el primer juego jugable (`specs/05-rocas-jugable.md`): 7 pantallas, con datos mock (`lib/`) y componentes en `components/`. La única lógica de servidor propia es el envío del contacto. La base de datos solo guarda las cuentas y sus perfiles: los otros 7 juegos siguen simulados, los puntajes no se guardan y los botones de Google y GitHub son decorativos. No hay tests ni framework de testing configurado.

| Ruta                 | Pantalla                                                          |
| -------------------- | ----------------------------------------------------------------- |
| `/`                  | Inicio                                                            |
| `/juegos`            | Biblioteca                                                        |
| `/juegos/[id]`       | Detalle del juego                                                 |
| `/juegos/[id]/jugar` | Reproductor                                                       |
| `/salon`             | Salón de la Fama                                                  |
| `/acceso`            | Acceso; con `?modo=registro` abre la pestaña CREAR CUENTA         |
| `/acerca-de`         | Acerca de, con el formulario de contacto                          |

- **`specs/`**: specs numerados (`NN-slug.md`) y `.spec-config.yml`, que configura `/spec-impl`.
- **`references/templates/`**: prototipo de referencia (React 18 en el navegador). Es la fuente del diseño; no se modifica ni se importa desde la app. Las plantillas del Inicio y de «Acerca de» están aparte, en `references/templates/home-about/home-about/`.

## Stack y particularidades

- **Next.js 16.5 (App Router) + React 19.3 + TypeScript strict.** Es más nuevo que los datos de entrenamiento: consultá `node_modules/next/dist/docs/` antes de usar cualquier API de Next (ver AGENTS.md).
- **`next.config.ts`** activa `cacheComponents` y `partialPrefetching` (afectan cómo se cachean y prerenderizan Server Components y el uso de `"use cache"` / `Suspense`), y `experimental.agentFeedback`.
- **Tailwind CSS v4 sin PostCSS:** se procesa con el loader `@tailwindcss/turbopack` declarado en `turbopack.rules` de `next.config.ts`. No hay `tailwind.config` ni `postcss.config`. Se importa sin preflight a propósito: su reset alteraría el diseño.
- **Estilos:** en `app/globals.css`, los valores de los tokens van en `:root` y `@theme inline` los expone como utilidades (`text-cyan`, `font-pixel`…). Las clases del diseño (`.btn`, `.card`, `.av-*`) están en `app/arcade-vault.css`, portado de los `styles.css` de las dos plantillas. Las fuentes se cargan con `next/font` en `app/layout.tsx`. Press Start 2P es local (`app/fonts/`, solo caracteres latinos): la variante que descarga `next/font/google` se dibuja distinta a la plantilla en Windows.
- **Teléfonos (hasta 480 px):** la app se aparta a propósito de la plantilla, que se desborda a lo ancho. Esas reglas están en los bloques `@media (max-width: 480px)` de `app/arcade-vault.css`; no las quites para igualar el prototipo. Por el mismo motivo, el menú ≡ aparece hasta 1000 px, y no hasta 840 px.
- **Contacto:** la Server Action `app/acerca-de/actions.ts` envía el correo con Resend. Necesita `RESEND_API_KEY`, `CONTACT_FROM` y `CONTACT_TO` en `.env.local` (ver `.env.example`); si falta alguna, el sitio funciona, pero el formulario muestra un error. El remitente `onboarding@resend.dev` es solo para pruebas. Para probar sin enviar correos, `RESEND_BASE_URL` permite apuntar el SDK a un servidor local.
- **Supabase:** necesita `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local`. Las dos llegan al navegador y quedan fijas al compilar; la app no usa la clave secreta. Si falta alguna, el sitio funciona sin sesión y `/acceso` muestra un error de conexión.
- **Sesión:** la autenticación ocurre en el navegador. `lib/session.ts` expone `useSession()`, `signUp()`, `signIn()` y `signOut()`; `lib/auth.ts` tiene la validación y los mensajes de error. La sesión se guarda en cookies, pero ninguna página la lee en el servidor: no hay cliente de servidor ni `proxy.ts`. El nombre visible sale de `user_metadata`, que su dueño puede editar: solo sirve para mostrarlo. El oficial es `profiles.username`.
- **Ajustes del panel de Supabase** (no están en el repo): «Confirm email» desactivado y contraseña de 8 caracteres como mínimo. Con la confirmación activada, crear una cuenta falla.
- **Perfiles:** el trigger `on_auth_user_created` crea la fila de `profiles` junto con la cuenta. Si el usuario no es válido o ya existe, la cuenta no se crea. Por eso falla crear usuarios desde el panel: las cuentas de prueba se crean desde `/acceso`. `profiles` es de lectura pública: no agregues datos privados.
- **Migraciones:** van en `supabase/migrations/` y se aplican al único proyecto remoto, sin entorno local. Aplicá el SQL con `apply_migration` del MCP de Supabase, consultá la versión registrada con `list_migrations` y guardá el mismo SQL en `<versión>_<nombre>.sql`. No edites una migración ya aplicada: creá otra. Declará los permisos con `grant` y `revoke` explícitos, revisá `get_advisors` y regenerá `lib/supabase/database.types.ts` con `generate_typescript_types`.
- **Estado entre navegaciones:** con `cacheComponents`, Next oculta las páginas al navegar en vez de desmontarlas, así que su estado (formularios, modales) reaparece al volver. Si debe reiniciarse, hay que hacerlo explícitamente; ver `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`.
- **ROCAS:** el motor está en `lib/rocas.ts`, sin React ni DOM, y `components/rocas-screen.tsx` lo conecta con el canvas, el teclado y los botones táctiles. `components/game-player.tsx` tiene el estado de la partida (`PlayerStatus`), la barra y el modal, y elige entre ROCAS y la simulación según `game.id`. Las reglas salen de `references/started-games/02-asteroids/game.js`, que no se modifica. Los colores del motor repiten a mano los tokens de `app/globals.css`. Si cambia el alto del menú, de la barra o del marco CRT, hay que ajustar `--around` en `.rocas-crt`.
- **Tipos globales de rutas:** los layouts/páginas usan helpers generados como `LayoutProps<"/">` (sin import), que salen de `.next/types` al correr `dev`/`build`.
- **Formato y lint:** un hook (`.claude/settings.json`, `.claude/hooks/format-and-lint.mjs`) pasa por Prettier y ESLint los archivos JS/TS/React y Markdown que Claude crea o modifica con `Write` o `Edit`. Formatea el archivo completo, no solo las líneas cambiadas, y en el código quita todas las líneas vacías (salvo dentro de template literals); en Markdown las conserva. No actúa sobre los cambios hechos desde la terminal; no reformatees archivos en bloque sin que se pida.
- Alias de imports: `@/*` apunta a la raíz del repo.
