---
name: nuevo-juego
description: Use when the user wants to add, create, port or activate a playable game with its leaderboard in Arcade Vault, with or without reference code. Triggers include "agregar un juego", "sumar el Tetris", "hacer jugable CAÍDA", "convertir un juego simulado", or a folder from references/started-games.
argument-hint: "carpeta de referencia o descripción del juego"
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(date:*)
---

# /nuevo-juego: de una idea o una referencia a un spec

Lleva un juego hasta un spec en estado `Borrador`. El usuario lo aprueba y `/spec-impl` lo construye.

El resultado es un solo archivo: `specs/NN-slug.md`. El código, la migración y la base se tocan recién en `/spec-impl`.

Pedido: `$ARGUMENTS`. Si está vacío, preguntá qué juego quiere sumar y mostrá las carpetas de `references/started-games/`.

## 1. Leer el estado actual

- `.claude/skills/spec/SKILL.md` y `.claude/skills/spec/template.md`: cómo se pregunta y cómo se escribe un spec en este proyecto. Leelos como archivos con `Read`: `/spec` no se puede invocar desde acá. Donde este skill diga otra cosa, vale este.
- `guia-tecnica.md`, en esta misma carpeta: lo que tiene que cumplir todo juego.
- `CLAUDE.md`, la lista de `specs/` y el último spec de un juego jugable. El primero fue `specs/05-rocas-jugable.md`.
- `components/game-player.tsx` y la pantalla de juego que use. Fijate si el contrato común de la guía ya existe.
- Las migraciones de `supabase/migrations/` que tocan `games`: qué juegos hay, en qué orden y cuáles son jugables.

Si `CLAUDE.md`, los specs y el código se contradicen, vale el código. Avisale al usuario de la diferencia, por ejemplo si un spec ya implementado sigue en `Aprobado`, y seguí.

## 2. Ubicar el juego en el catálogo

| Situación                             | Qué lleva el spec                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| Ya existe como simulado               | Usa su `id`, textos, portada y URL. La migración es un `update`                              |
| Ya es jugable                         | Pará: es un cambio a un juego existente y corresponde `/spec`                                |
| No existe                             | Entrada nueva: todos los campos de `games`, la portada y una migración con `insert`          |

Buscá por mecánica y no por nombre: el Tetris de referencia es CAÍDA, y Arkanoid es BLOQUE BUSTER.

## 3. Definir las reglas

**Con referencia.** Leé todo el código del juego, no solo su README: para saber qué hace el original, vale el código. `references/` no se modifica. Anotá:

- Constantes, puntaje, niveles, controles, y cómo se gana y se pierde.
- Lo que depende de los cuadros por segundo o de la repetición del teclado. Se corrige y se registra como diferencia a propósito.
- Lo que no pasa a la plataforma: marcador propio, menús, temas, atajos para saltar niveles.
- Archivos que usa, como imágenes y sonidos.

**Jugabilidad.** Con o sin referencia, comprobá que el resultado dependa de la habilidad y que la partida no pueda quedar trabada. En el Arkanoid de referencia, por ejemplo, la paleta no dirige la pelota. Si el original falla en esto, proponé el cambio en la sección 4.

**Sin referencia.** Proponé un juego completo y chico, con valores concretos para cada regla. El usuario corrige una propuesta más rápido de lo que inventa un reglamento.

## 4. Preguntar

Usá `AskUserQuestion`, en bloques de hasta 4, con tu recomendación primero. Preguntá solo lo que el pedido, el código y los specs no contestan. Suele quedar abierto:

- La entrada del catálogo, si el juego ya existe con otro nombre.
- Las mecánicas de la referencia que conviene cambiar o dejar afuera.
- Sin referencia: vidas, bordes, dificultad y escala de puntos.
- Controles táctiles, si no alcanzan unos pocos botones.
- El Salón abre en el primer juego jugable según `sort_order`. Si el juego nuevo queda antes que el actual, ¿puede abrir ahí, con la tabla vacía al principio?

Si no podés preguntar, elegí la opción recomendada. En las mecánicas de una referencia, la opción por defecto es conservar las del original, y el cambio queda como pregunta. Agregá al spec una sección `## Preguntas pendientes`, con lo elegido y qué cambia si la respuesta es otra.

## 5. Escribir el spec

Tomá la fecha con `date +%F` y el número siguiente al más alto de `specs/`. El slug es `<id>-jugable`. Si el archivo ya existe, preguntá antes de reemplazarlo.

Seguí las reglas de escritura de `/spec` y su plantilla, con los encabezados principales de `specs/05-rocas-jugable.md` y en español neutro como los demás specs. Las partes 4 a 9 son subsecciones de `## Modelo de datos`, y `## Preguntas pendientes` va después de `## Decisiones`. Estas partes son obligatorias:

1. **Encabezado.** Estado `Borrador`, dependencias, fecha y objetivo de una sola frase.
2. **Referencia a la guía.** Justo después del encabezado, este texto:
   `La implementación debe cumplir .claude/skills/nuevo-juego/guia-tecnica.md. Hay que leerla antes de empezar el paso 1. Si este spec dice otra cosa, vale el spec.`
3. **Alcance**, con lo que queda fuera.
4. **Catálogo.** El SQL de la fila, con `max_score` y `score_step` y la cuenta que los justifica.
5. **Reglas**, en una tabla con todos los valores.
6. **Diferencias a propósito con el original**, si hay referencia.
7. **Fin de la partida.** Todas las formas de terminar, y qué muestra la barra: vidas, líneas u otro contador.
8. **Controles**, en una tabla con teclado y botón táctil.
9. **Dibujo, colores y textos nuevos.** Si el juego es nuevo, también cómo es su portada.
10. **Archivos** nuevos, renombrados y modificados.
11. **Plan de implementación**, en el orden de la guía.
12. **Criterios de aceptación** verificables. Partí de los de la guía y sumá los de las reglas propias.
13. **Decisiones.** Separá las confirmadas por el usuario, incluido lo que dice su pedido, de las que tomaste vos.
14. **Riesgos** y **Qué no está en este spec**.

La guía no se copia en el spec: ahí va solo lo propio de este juego.

## 6. Revisar y entregar

Antes de guardar, comprobá:

- Cada regla tiene un número o una condición, y al menos un criterio que la verifica.
- Ninguna partida posible según las reglas supera `max_score`, y todo puntaje posible es múltiplo de `score_step`.
- La migración que activa los puntajes está después de la prueba completa del juego.

Al terminar, decile al usuario la ruta del spec, las decisiones que tomaste por tu cuenta y las diferencias que encontraste. Recordale que lo pase a `Aprobado` y ejecute `/spec-impl NN-slug`. Ahí termina este comando.
