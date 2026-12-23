# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Proyecto

Arcade Vault: plataforma para jugar online y competir por la mayor cantidad de puntos. Se desarrolla con Spec Driven Design (flujo `/spec` → `/spec-impl`), siguiendo las prácticas de las skills `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`).

Estado actual: scaffold recién generado por Create Next App (`app/page.tsx` y `app/layout.tsx` todavía son los de plantilla). No hay tests ni framework de testing configurado.

## Comandos

- `npm run dev` — servidor de desarrollo (Turbopack). También reescribe `AGENTS.md`; no borres sus bloques.
- `npm run build` — build de producción (incluye type-check).
- `npm run start` — sirve el build.
- `npm run lint` — ESLint flat config (`eslint.config.mjs`: `core-web-vitals` + `typescript` de `eslint-config-next`). Para un archivo: `npx eslint app/page.tsx`.

## Stack y particularidades

- **Next.js 16.5 (App Router) + React 19.3 + TypeScript strict.** Es más nuevo que los datos de entrenamiento: consultá `node_modules/next/dist/docs/` antes de usar cualquier API de Next (ver AGENTS.md).
- **`next.config.ts`** activa `cacheComponents` y `partialPrefetching` (afectan cómo se cachean y prerenderizan Server Components y el uso de `"use cache"` / `Suspense`), y `experimental.agentFeedback`.
- **Tailwind CSS v4 sin PostCSS:** se procesa con el loader `@tailwindcss/turbopack` declarado en `turbopack.rules` de `next.config.ts`. No hay `tailwind.config` ni `postcss.config`; los tokens de tema van en `@theme` dentro de `app/globals.css`.
- **Tipos globales de rutas:** los layouts/páginas usan helpers generados como `LayoutProps<"/">` (sin import), que salen de `.next/types` al correr `dev`/`build`.
- Alias de imports: `@/*` apunta a la raíz del repo.
