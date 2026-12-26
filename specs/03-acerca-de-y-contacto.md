# SPEC 03 — Acerca de y contacto

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-26
> **Objetivo:** Implementar en `/acerca-de` la página de `about.jsx`, con un formulario de contacto que envía correos reales con Resend.

La plantilla está en `references/templates/home-about/home-about/`.
En este spec, «la plantilla» es esa carpeta.

## Alcance

**Incluye:**

- Página en `/acerca-de`, con los bloques de `about.jsx` en este orden:

  | Bloque      | Contenido                                                             |
  | ----------- | --------------------------------------------------------------------- |
  | Portada     | ACERCA DE ARCADE VAULT, la misión y 3 destacados con ícono            |
  | Separador   | Dos líneas y 24 píxeles que parpadean                                 |
  | Contacto    | CONTÁCTANOS, 3 avisos y el formulario                                 |
  | Confirmación | Terminal `VAULT-OS // TERMINAL`, que reemplaza los campos al enviar  |

- Enlace «Acerca de» en la barra y en el menú móvil.
- Envío de un correo al equipo con Resend, en HTML con estilo arcade.
- Validación de los datos en el navegador y en el servidor.
- Estados que la plantilla no tiene: enviando, dato inválido y error de envío.
- Protección básica contra spam: campo trampa y largo máximo por campo.
- Adaptación a teléfonos, hasta 480 px.

**Fuera de alcance (para futuros specs):**

- Correo de confirmación al visitante.
- Dominio propio verificado en Resend.
- Límite de envíos por IP y CAPTCHA.
- Guardar los mensajes en una base de datos.
- Archivos adjuntos.
- Seguimiento de entregas y rebotes (webhooks de Resend).

## Modelo de datos

Los tipos, los límites y la validación viven en `lib/contact.ts`, que usan el navegador y el servidor:

```ts
export type ContactMessage = {
  name: string;
  email: string;
  msg: string;
};

export type ContactField = keyof ContactMessage;

export const CONTACT_LIMITS = { name: 60, email: 254, msg: 2000 };

export type ContactResult =
  | { status: "sent" }
  | { status: "invalid"; field: ContactField; message: string }
  | { status: "error"; message: string };
```

`lib/contact.ts` exporta también `validateContact(input)`, que devuelve los datos sin espacios sobrantes o el primer campo inválido.

La Server Action vive en `app/acerca-de/actions.ts`:

```ts
export async function sendContactMessage(formData: FormData): Promise<ContactResult>;
```

### Variables de entorno

| Variable         | Valor                                                     |
| ---------------- | --------------------------------------------------------- |
| `RESEND_API_KEY` | Clave de API de Resend                                    |
| `CONTACT_FROM`   | Remitente. Hoy, `Arcade Vault <onboarding@resend.dev>`    |
| `CONTACT_TO`     | Casilla del equipo. Hoy, la de la cuenta de Resend        |

- Los valores reales van en `.env.local`, que git ignora.
- `.env.example` se versiona, con `RESEND_API_KEY` y `CONTACT_TO` vacías.
- Ninguna lleva el prefijo `NEXT_PUBLIC_`, así que no llegan al navegador.

### Correo

| Campo     | Valor                                                                      |
| --------- | -------------------------------------------------------------------------- |
| `from`    | `CONTACT_FROM`                                                             |
| `to`      | `CONTACT_TO`                                                               |
| `replyTo` | El correo del visitante                                                    |
| `subject` | `[Arcade Vault] Mensaje de NOMBRE`, con el nombre en una sola línea        |
| `html`    | Fondo oscuro, título cian, y nombre, correo y mensaje con sus saltos de línea |
| `text`    | Los mismos datos en texto plano                                            |

### Mensajes nuevos

| Caso                         | Texto                                                              |
| ---------------------------- | ------------------------------------------------------------------ |
| Nombre vacío                 | `Escribe tu nombre.`                                               |
| Correo vacío o mal formado   | `Escribe un correo electrónico válido.`                            |
| Mensaje vacío                | `Escribe un mensaje.`                                              |
| Campo que supera su límite   | `Este campo admite hasta N caracteres.`                            |
| Falla el envío               | `No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.` |
| Botón durante el envío       | `ENVIANDO…`                                                        |

Todos los demás textos son iguales a los de la plantilla.

Convenciones:

- Un campo con solo espacios cuenta como vacío.
- El campo trampa se llama `av_extra`. No es parte de `ContactMessage`.
- No se agregan claves a `localStorage`.

## Archivos

**Nuevos:**

- `app/acerca-de/page.tsx`
- `app/acerca-de/actions.ts`: la Server Action.
- `components/about.tsx`: portada, separador y sección de contacto.
- `components/highlight-icon.tsx`: los 3 íconos de los destacados.
- `components/contact-form.tsx`: el formulario y la terminal.
- `lib/contact.ts`: tipos, límites y validación.
- `lib/contact-email.ts`: asunto, HTML y texto del correo.
- `.env.example`

**Modificados:**

- `components/nav.tsx`: enlace «Acerca de».
- `app/arcade-vault.css`: estilos de la página.
- `package.json` y `package-lock.json`: dependencia `resend`.
- `.gitignore`: excepción `!.env.example`, porque hoy `.env*` lo ignora.
- `CLAUDE.md`: ruta, variables de entorno y estado del proyecto.

`references/templates/` no se modifica.

## Plan de implementación

1. **Estilos.** Copiar a `app/arcade-vault.css` el bloque ABOUT PAGE de la plantilla, hasta `.term-body .caret`.
   - No copiar `.divider` ni GAMEPAD.
2. **Página.** Crear `components/highlight-icon.tsx`, `components/about.tsx` y `app/acerca-de/page.tsx`, con la portada, el separador y la presentación del contacto.
   - El separador y el contacto usan `components/reveal.tsx`. La portada siempre se ve.
   - La página queda en el servidor; solo `Reveal` y el formulario son Client Components.
3. **Navegación.** Agregar «Acerca de» en `components/nav.tsx`, después de «Salón de la Fama», en la barra y en el menú móvil.
   - Queda activo solo en `/acerca-de`.
4. **Datos y correo.** Crear `lib/contact.ts` y `lib/contact-email.ts`.
   - El HTML del correo es un string con estilos en línea.
   - Los datos del visitante se escapan antes de insertarlos en el HTML.
5. **Envío.** Instalar `resend`, crear `.env.example`, ajustar `.gitignore` y crear `app/acerca-de/actions.ts`.
   - Si `av_extra` tiene contenido, la acción devuelve `sent` sin enviar nada.
   - La acción vuelve a validar los datos con `validateContact`.
   - El cliente de Resend se crea dentro de la acción, para que `npm run build` no necesite la clave.
   - El SDK devuelve `{ data, error }`: se revisa `error`, y un `try/catch` cubre las fallas de red.
   - Si falta una variable o falla el envío, la acción devuelve `error` y registra el motivo con `console.error`, sin los datos del visitante.
6. **Formulario.** Crear `components/contact-form.tsx` con los campos y la terminal, y conectarlo a la acción.
   - El formulario lleva `noValidate`: los avisos son los de la tabla, no los del navegador.
   - Un dato inválido sacude el formulario, muestra el mensaje sobre el botón y enfoca el campo.
   - El mensaje de error se anuncia con `role="alert"`.
   - Durante el envío el botón queda deshabilitado con `ENVIANDO…`.
   - La terminal aparece solo si la acción devuelve `sent`, y se anuncia con `role="status"`.
   - Un error de envío conserva los datos escritos. Una falla de conexión con la acción se trata igual.
   - ENVIAR OTRO MENSAJE vuelve al formulario vacío.
   - `av_extra` queda fuera de la vista, con `aria-hidden="true"`, `tabIndex={-1}` y `autoComplete="off"`.
7. **Salida de la pantalla.** Reiniciar el formulario con una limpieza de `useLayoutEffect`, como en `components/auth-form.tsx`.
   - Una respuesta que llega después de salir se descarta.
8. **Teléfonos.** Agregar las reglas necesarias en un bloque `@media (max-width: 480px)` de `app/arcade-vault.css`.
   - Revisar los títulos, el botón ENVIAR MENSAJE y la terminal.
9. **Documentación.** Actualizar en `CLAUDE.md` el estado del proyecto, la tabla de rutas, la ubicación de la plantilla y las variables de entorno.

El HTML es semántico, como en los specs anteriores: un solo `<h1>`, un `<h2>` en el contacto y cada `<label>` asociada a su campo.
Los íconos y el separador llevan `aria-hidden="true"`.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores, también sin `.env.local`.
- [ ] `/acerca-de` carga sin errores ni avisos de hidratación en la consola.
- [ ] A 1280 px y a 375 px, la página tiene los mismos bloques, colores y textos que la plantilla.
- [ ] A 375 px, ningún texto ni botón queda cortado y no hay desplazamiento horizontal, tampoco en la terminal.
- [ ] El separador y el contacto aparecen al llegar a ellos con el scroll.

**Navegación**

- [ ] «Acerca de» es el cuarto enlace de la barra y del menú móvil, y lleva a `/acerca-de`.
- [ ] «Acerca de» aparece activo en `/acerca-de` y en ninguna otra ruta.
- [ ] Hasta 1000 px se ve el botón ≡; desde 1001 px, los cuatro enlaces y los botones de la barra entran sin cortarse.

**Validación**

- [ ] Enviar con un campo vacío, o con solo espacios, sacude el formulario y muestra el mensaje de ese campo.
- [ ] Enviar con el correo `jugador@` muestra `Escribe un correo electrónico válido.`
- [ ] Un mensaje de 2001 caracteres no se envía.
- [ ] Un dato inválido no llama a la Server Action.
- [ ] La Server Action rechaza un dato inválido aunque se la llame sin pasar por el formulario.

**Envío**

- [ ] Un mensaje válido llega a la casilla de `CONTACT_TO`.
- [ ] El correo recibido muestra el nombre, el correo y el mensaje, con sus saltos de línea.
- [ ] Responder ese correo lo dirige al visitante.
- [ ] Un mensaje con `<b>hola</b>` llega como texto literal, sin negrita.
- [ ] Durante el envío, el botón muestra `ENVIANDO…` y no se puede pulsar.
- [ ] Al terminar se ve la terminal, con el nombre del visitante en mayúsculas.
- [ ] ENVIAR OTRO MENSAJE muestra el formulario vacío.
- [ ] Con `av_extra` completo se ve la terminal y no sale ningún correo.

**Errores**

- [ ] Con una `RESEND_API_KEY` inválida se ve el mensaje de error de envío y los campos conservan sus datos.
- [ ] Sin `RESEND_API_KEY` se ve el mismo mensaje, y la consola del servidor indica qué variable falta.
- [ ] Sin conexión al servidor se ve el mismo mensaje.
- [ ] Después de un error se puede volver a enviar sin recargar.
- [ ] El valor de `RESEND_API_KEY` no aparece en `.next/static`.

**Estado y teclado**

- [ ] Al ir a otra pantalla y volver, el formulario está vacío y sin mensajes.
- [ ] Con Tab y Enter se puede completar y enviar el formulario.
- [ ] La tecla Tab no enfoca `av_extra`.
- [ ] Todo elemento enfocado con Tab tiene un indicador visible.
- [ ] Pulsar la etiqueta de un campo enfoca ese campo.

**Repositorio**

- [ ] `git status` muestra `.env.example` y no muestra `.env.local`.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** Resend para el envío.
- **Sí:** misma apariencia que la plantilla.
- **Sí:** `/acerca-de`. Coincide con el nombre del enlace.
- **No:** `/acerca`.
- **Sí:** remitente de prueba `onboarding@resend.dev`. No requiere dominio y se cambia con una variable de entorno.
- **Sí:** un único correo, al equipo, con `replyTo` del visitante.
- **No:** confirmación al visitante. Exige un dominio verificado y permite usar el formulario para escribir a terceros.
- **Sí:** correo en HTML con estilo arcade.
- **Sí:** aviso de error en el formulario, con los datos intactos.
- **No:** terminal en rojo para los errores.
- **Sí:** sacudida y mensaje ante un dato inválido. La plantilla solo sacude y no dice qué corregir.
- **Sí:** botón `ENVIANDO…`. Evita los envíos dobles y la terminal solo confirma envíos aceptados.
- **Sí:** campo trampa y largo máximo.
- **Sí:** menú ≡ hasta 1000 px, en lugar de 840 px. Con el cuarto enlace, la barra se corta por debajo de ese ancho.
- **No:** límite por IP en memoria. Se pierde con cada despliegue y no se comparte entre instancias.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** Server Action. Next.js la recomienda para formularios y evita mantener un endpoint propio.
- **Sí:** límites de 60, 254 y 2000 caracteres. Alcanzan para un mensaje de contacto y acotan el abuso.
- **Sí:** simular éxito cuando el campo trampa está completo. Un error le avisaría al bot.
- **Sí:** HTML del correo como string. Es un solo correo y no justifica sumar React Email.
- **Sí:** incluir también `text`. Es la versión para clientes que no muestran HTML.
- **No:** Zod. Son tres campos y no es una dependencia directa del proyecto.
- **Sí:** vaciar el formulario al salir. Es lo que hace la plantilla, que desmonta la página.
- **No:** completar el nombre con el de la sesión. La plantilla empieza con los campos vacíos.
- **Sí:** mensajes nuevos en español neutro (`Escribe`). Es el tono de la plantilla (`Escríbenos`).

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Con `onboarding@resend.dev`, Resend entregaría solo a la dirección de la propia cuenta. Las páginas de documentación consultadas no lo aclaran. | `CONTACT_TO` es la casilla de la cuenta. Se comprueba con el primer envío real. |
| Resend desaconseja el remitente de prueba en producción. | Antes de publicar el sitio hay que verificar un dominio y cambiar `CONTACT_FROM`. |
| Un ataque dirigido puede evitar el campo trampa y agotar la cuota de Resend. | Se acepta en este spec. El límite por IP o el CAPTCHA van en otro. |
| Un gestor de contraseñas puede completar el campo trampa y el mensaje se perdería sin aviso. | Nombre sin significado (`av_extra`) y `autoComplete="off"`. |
| Que Resend acepte el correo no garantiza que llegue a la bandeja de entrada. | Se acepta. El envío se puede revisar en el panel de Resend. |
| Next.js oculta las páginas al navegar en vez de desmontarlas, y la terminal reaparecería. | Limpieza con `useLayoutEffect` (paso 7). |
| Los clientes de correo no muestran las fuentes ni los efectos del sitio. | El correo usa colores planos y fuentes monoespaciadas del sistema. |

## Qué **no** está en este spec

- Correo de confirmación al visitante.
- Dominio propio verificado.
- Límite por IP y CAPTCHA.
- Mensajes guardados en una base de datos.
- Archivos adjuntos.
- Seguimiento de entregas y rebotes.

Cada uno de estos puntos, si llega, va en su propio spec.
