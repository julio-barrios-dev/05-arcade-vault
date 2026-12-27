# Skill `/nuevo-juego`: diseño

**Estado:** aprobado por el usuario el 2026-12-26.

## Intención

Sumar juegos jugables a Arcade Vault, con su ranking, sin redescubrir lo que resolvieron los specs 05 (ROCAS) y 06 (catálogo y leaderboard). El juego puede venir de `references/started-games/` o de una idea.

## Objetivos

- `/nuevo-juego 03-tetris` o `/nuevo-juego una serpiente que crece al comer` termina en `specs/NN-slug.md`, en estado `Borrador`.
- El usuario lo aprueba y `/spec-impl` lo construye.
- El spec cubre catálogo, motor, reproductor, controles de teclado y táctiles, pausa, fin de partida, puntaje, migración y criterios de aceptación.

## Fuera de alcance

- Escribir código del juego o aplicar migraciones desde el skill.
- Agregar juegos nuevos en este trabajo.
- Modificar `references/`, `/spec` o `/spec-impl`.

## Restricciones

- `/spec` y `/spec-impl` tienen `disable-model-invocation`: el skill no puede invocarlos. Escribe el spec él mismo, con el formato de los existentes.
- `/spec-impl` no carga este skill. Por eso cada spec cita la guía técnica por su ruta.
- La base de Supabase es única y remota.
- El contrato común de juegos no existe todavía: el skill comprueba el estado del código en vez de darlo por hecho.

## Enfoques

| Enfoque                         | A favor                                                    | En contra                      |
| ------------------------------- | ---------------------------------------------------------- | ------------------------------ |
| **Pasar por un spec (elegido)** | Respeta el flujo del proyecto; las reglas se revisan antes | Suma una pausa de aprobación   |
| Construir directamente          | Más rápido                                                 | No queda un spec de cada juego |

## Piezas

- `.claude/skills/nuevo-juego/SKILL.md`: el proceso, desde el pedido hasta el spec guardado.
- `.claude/skills/nuevo-juego/guia-tecnica.md`: lo que debe cumplir la implementación. La leen el skill y `/spec-impl`.
- `CLAUDE.md`: una línea que presenta el comando.

## Prueba

Comparar specs hechos por agentes con y sin el skill, para Tetris y para un juego sin referencia. Los agentes escriben fuera del repo y no tocan Supabase.
