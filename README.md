## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Comandos

- `npm run dev` — servidor de desarrollo (Turbopack). También reescribe `AGENTS.md`; no borres sus bloques.
- `npm run build` — build de producción (incluye type-check).
- `npm run start` — sirve el build.
- `npm run lint` — ESLint flat config (`eslint.config.mjs`: `core-web-vitals` + `typescript` de `eslint-config-next`). Para un archivo: `npx eslint app/page.tsx`.