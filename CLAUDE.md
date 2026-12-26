# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. Se desarrolla con Spec Driven Design (flujo `/spec` → `/spec-impl`), siguiendo las prácticas de las skills `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`).

Estado actual: están implementados el MVP visual (`specs/01-mvp-visual.md`), la página de inicio (`specs/02-pagina-inicio.md`) y «Acerca de» con su formulario de contacto (`specs/03-acerca-de-y-contacto.md`): 7 pantallas, con datos mock (`lib/`), sesión simulada en `localStorage` y componentes en `components/`. La única lógica de servidor es el envío del contacto. Todavía no hay juegos jugables, base de datos, autenticación real ni puntajes persistentes. No hay tests ni framework de testing configurado.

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
- **Estado entre navegaciones:** con `cacheComponents`, Next oculta las páginas al navegar en vez de desmontarlas, así que su estado (formularios, modales) reaparece al volver. Si debe reiniciarse, hay que hacerlo explícitamente; ver `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`.
- **Tipos globales de rutas:** los layouts/páginas usan helpers generados como `LayoutProps<"/">` (sin import), que salen de `.next/types` al correr `dev`/`build`.
- **Formato y lint:** un hook (`.claude/settings.json`, `.claude/hooks/format-and-lint.mjs`) pasa por Prettier y ESLint los archivos JS/TS/React y Markdown que Claude crea o modifica con `Write` o `Edit`. Formatea el archivo completo, no solo las líneas cambiadas, y en el código quita todas las líneas vacías (salvo dentro de template literals); en Markdown las conserva. No actúa sobre los cambios hechos desde la terminal; no reformatees archivos en bloque sin que se pida.
- Alias de imports: `@/*` apunta a la raíz del repo.
