# SPEC 04 — Supabase y autenticación

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-26
> **Objetivo:** Conectar la app a Supabase y reemplazar la sesión simulada de `/acceso` por cuentas reales con correo y contraseña.

## Alcance

**Incluye:**

- Conexión con el proyecto de Supabase ya configurado en `.mcp.json`. Hoy está vacío.
- Tabla `profiles`, con el nombre de usuario de cada cuenta.
- Migraciones SQL versionadas en `supabase/migrations/` y aplicadas al proyecto remoto.
- Crear cuenta con usuario, correo y contraseña. La sesión se inicia al instante.
- Iniciar sesión con correo y contraseña.
- Cerrar sesión desde la barra, el menú móvil y JUGAR COMO INVITADO.
- Validación y mensajes de error en `/acceso`, que hoy acepta cualquier dato.

**Fuera de alcance (para futuros specs):**

- Puntajes, catálogo de juegos y actividad en la base de datos. Los puntajes van en el SPEC 05.
- Acceso con Google y GitHub. Sus botones siguen visibles y sin función.
- Confirmación del correo y recuperación de la contraseña.
- Dominio propio y SMTP.
- Cambiar el usuario, el correo o la contraseña, y eliminar la cuenta.
- Rutas que exijan sesión.
- Lectura de la sesión en el servidor: cliente de servidor y `proxy.ts`.

## Modelo de datos

### Base de datos

```sql
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Z0-9_]{3,10}$'),
  constraint profiles_username_reserved check (username <> 'INVITADO')
);
```

| Elemento                    | Regla                                                                          |
| --------------------------- | ------------------------------------------------------------------------------ |
| RLS                         | Activado                                                                       |
| Lectura                     | `anon` y `authenticated` leen todas las filas                                  |
| Escritura                   | Ninguna desde la app: sin políticas ni permisos de inserción, cambio o borrado |
| `private.handle_new_user()` | Función `security definer` con `search_path` vacío, en un esquema no expuesto  |
| `on_auth_user_created`      | Trigger que llama a la función después de insertar en `auth.users`             |

- La función toma `username` de `raw_user_meta_data`, le quita los espacios de los extremos y lo pasa a mayúsculas.
- Si el usuario no es válido o ya existe, el trigger falla y la cuenta no se crea.
- El correo no se copia a `profiles`, porque la tabla es de lectura pública.

### Código

La validación vive en `lib/auth.ts`:

```ts
export type AuthField = "username" | "email" | "password";

// passwordMax se mide en bytes, como lo hace Supabase.
export const AUTH_LIMITS = { usernameMin: 3, usernameMax: 10, passwordMin: 8, passwordMax: 72 };

export type AuthResult =
  | { status: "ok" }
  | { status: "invalid"; field: AuthField; message: string }
  | { status: "error"; message: string };
```

`lib/session.ts` conserva `SessionUser`, `useSession()` y `signOut()`, y cambia el acceso:

```ts
export async function signUp(input: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthResult>;
export async function signIn(input: { email: string; password: string }): Promise<AuthResult>;
```

`SessionUser.name` sale de `user_metadata.username`, que viaja con la sesión.
Ese dato lo puede editar su dueño, así que solo sirve para mostrarlo. El nombre oficial es `profiles.username`.

### Variables de entorno

| Variable                               | Valor                                   |
| -------------------------------------- | --------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | URL del proyecto                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (`sb_publishable_...`) |

- Las dos llegan al navegador. Es lo previsto: RLS protege los datos.
- La app no usa la clave secreta ni `SUPABASE_DB_PASSWORD`.

### Mensajes

| Caso                                     | Texto                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| Usuario con formato inválido             | `Usa de 3 a 10 letras sin acentos, números o guiones bajos.`            |
| Usuario ocupado o reservado              | `Ese usuario ya está en uso.`                                           |
| Correo vacío, mal formado o rechazado    | `Escribe un correo electrónico válido.`                                 |
| Correo ya registrado                     | `Ya existe una cuenta con ese correo.`                                  |
| Contraseña corta o débil, al registrarse | `Usa una contraseña de al menos 8 caracteres.`                          |
| Contraseña de más de 72 bytes            | `Usa una contraseña más corta.`                                         |
| Contraseña vacía, al entrar              | `Escribe tu contraseña.`                                                |
| Correo o contraseña incorrectos          | `Correo o contraseña incorrectos.`                                      |
| Demasiados intentos                      | `Demasiados intentos. Espera unos minutos.`                             |
| Cualquier otra falla                     | `No pudimos conectar con el Vault. Inténtalo de nuevo en unos minutos.` |
| Botón durante el envío                   | `CONECTANDO…`                                                           |

## Archivos

**Nuevos:**

- `supabase/migrations/<versión>_create_profiles.sql`
- `lib/supabase/client.ts`: cliente para el navegador.
- `lib/supabase/database.types.ts`: tipos generados desde la base.
- `lib/auth.ts`: tipos, límites, validación y traducción de los errores de Supabase.

**Modificados:**

- `lib/session.ts`: la sesión pasa de `localStorage` a Supabase.
- `components/auth-form.tsx`: campos, validación, errores y espera.
- `app/arcade-vault.css`: estilos del mensaje de error y de la sacudida en `/acceso`.
- `.env.example`: las dos variables nuevas.
- `package.json` y `package-lock.json`: `@supabase/supabase-js` y `@supabase/ssr`, con versión exacta.
- `CLAUDE.md`: estado, variables, migraciones y sesión.

`components/nav.tsx`, `components/signup-cta.tsx`, `components/hall-of-fame.tsx` y `components/game-player.tsx` siguen usando `lib/session.ts` sin cambios.

## Plan de implementación

1. **Panel de Supabase.** El usuario hace estos dos ajustes, porque no se pueden hacer desde el repo:
   - Desactivar «Confirm email» en el proveedor de correo.
   - Fijar en 8 el largo mínimo de la contraseña.
2. **Base de datos.** Escribir la migración y aplicarla al proyecto remoto con el MCP de Supabase.
   - El archivo lleva la misma versión que registra el proyecto remoto.
   - Los permisos se declaran con `grant` y `revoke` explícitos, sin depender de los valores por defecto.
   - Revisar los avisos de seguridad con `get_advisors`.
3. **Conexión.** Instalar las dependencias, completar `.env.example` y `.env.local`, generar los tipos y crear `lib/supabase/client.ts`.
   - El cliente usa `createBrowserClient` de `@supabase/ssr`, que guarda la sesión en cookies.
   - Se crea al usarlo por primera vez en el navegador, nunca al importar el módulo.
   - Si falta una variable, devuelve `null` y registra cuál falta con `console.error`.
4. **Validación.** Crear `lib/auth.ts`.
   - El usuario se valida sin espacios en los extremos y en mayúsculas.
   - La contraseña se usa tal como se escribió.
   - Los errores se reconocen por su `code`, no por su texto.
5. **Sesión y formulario.** Cambiar juntos `lib/session.ts` y `components/auth-form.tsx`.
   - `useSession()` conserva `useSyncExternalStore` y escucha `onAuthStateChange`. El servidor siempre ve «sin sesión».
   - INICIAR SESIÓN pide correo y contraseña. CREAR CUENTA pide usuario, correo y contraseña.
   - `signUp` consulta primero en `profiles` si el usuario está libre.
   - Si el registro falla por una causa desconocida, `signUp` repite esa consulta, por si otra persona tomó el nombre en ese instante.
   - Si el registro no devuelve una sesión, se trata como una falla.
   - `signOut` cierra solo la sesión de este navegador.
   - Al iniciar se borra la clave `av_user` de `localStorage`, que ya no se usa.
6. **Estados del formulario.** Agregar la espera y los errores, con el mismo comportamiento que `components/contact-form.tsx`.
   - El formulario lleva `noValidate`.
   - Un error sacude el formulario, muestra el mensaje sobre el botón con `role="alert"` y conserva los datos.
   - Un dato inválido enfoca su campo.
   - Durante el envío el botón queda deshabilitado con `CONECTANDO…`.
   - Cambiar de pestaña borra el mensaje de error.
   - Los campos llevan `autoComplete`: `username`, `email`, y `current-password` o `new-password`.
   - Entrar o crear la cuenta lleva a `/`, como hoy.
   - Al salir de la pantalla se vacía todo, y una respuesta que llega después no navega.
7. **Documentación.** Actualizar `CLAUDE.md` con el estado del proyecto, las variables, los ajustes del panel y la forma de crear migraciones.

## Criterios de aceptación

**General**

- [ ] `npm run lint` y `npm run build` terminan sin errores, también sin las variables de Supabase.
- [ ] Las 7 pantallas cargan sin errores ni avisos de hidratación en la consola.
- [ ] Sin las variables de Supabase, el sitio carga sin sesión y `/acceso` muestra el mensaje de falla de conexión.
- [ ] El build muestra las mismas rutas estáticas que antes de este spec.

**Base de datos**

- [ ] La versión de la migración en el repo coincide con la del proyecto remoto.
- [ ] `get_advisors` no muestra avisos de seguridad sobre los objetos de este spec.
- [ ] Con la clave publicable se puede leer `profiles`.
- [ ] Con la clave publicable no se puede insertar, modificar ni borrar en `profiles`, con sesión o sin ella.
- [ ] `profiles` no contiene correos.
- [ ] Al borrar una cuenta desde el panel, su fila de `profiles` desaparece.

**Crear cuenta**

- [ ] Con datos válidos se crea la cuenta, se llega a `/` y la barra muestra el usuario.
- [ ] El usuario `px_kai` queda guardado y se muestra como `PX_KAI`.
- [ ] Los usuarios `ab`, `ñandú` y `once_letras` muestran el mensaje de formato.
- [ ] Un usuario ocupado, aunque se escriba en minúsculas, muestra `Ese usuario ya está en uso.`
- [ ] `invitado` muestra `Ese usuario ya está en uso.`
- [ ] Un correo ya registrado muestra `Ya existe una cuenta con ese correo.`
- [ ] Una contraseña de 7 caracteres muestra el mensaje de contraseña.
- [ ] Un registro con usuario inválido, hecho directamente contra la API, no crea la cuenta.

**Iniciar y cerrar sesión**

- [ ] INICIAR SESIÓN muestra solo correo y contraseña.
- [ ] Con los datos correctos se llega a `/` y la barra muestra el usuario.
- [ ] Una contraseña incorrecta y un correo sin cuenta muestran el mismo mensaje.
- [ ] La sesión se mantiene al recargar y al cerrar y volver a abrir el navegador.
- [ ] Pulsar el nombre en la barra, o «Cerrar sesión» en el menú móvil, cierra la sesión sin recargar.
- [ ] Cerrar la sesión en un navegador no la cierra en otro.
- [ ] JUGAR COMO INVITADO cierra la sesión, si la hay, y lleva a `/`.
- [ ] Después de cargar el sitio, `av_user` no está en `localStorage`.

**Formulario**

- [ ] Durante el envío, el botón muestra `CONECTANDO…` y no se puede pulsar.
- [ ] Sin conexión se ve el mensaje de falla, los datos se conservan y se puede reintentar sin recargar.
- [ ] Un dato inválido sacude el formulario, enfoca el campo y no llama a Supabase.
- [ ] Al ir a otra pantalla y volver, el formulario está vacío y sin mensajes.
- [ ] A 375 px, ningún mensaje ni botón de `/acceso` queda cortado.
- [ ] GOOGLE y GITHUB siguen visibles y no hacen nada.

**Lo que no cambia**

- [ ] Sin sesión se puede entrar a las 7 pantallas y jugar como `INVITADO`.
- [ ] Con sesión, el Salón muestra la fila propia y el reproductor usa el nombre de la cuenta.
- [ ] Con sesión, CREAR CUENTA no se ve en el Inicio.

**Repositorio**

- [ ] `.env.example` tiene las dos variables nuevas sin valores reales.
- [ ] Ninguna clave secreta de Supabase aparece en el repo ni en `.next/static`.

## Decisiones

**Confirmadas por el usuario**

- **Sí:** solo conexión y autenticación en este spec. Los puntajes necesitan saber quién juega.
- **No:** todo Supabase en un solo spec. Es largo y difícil de revisar.
- **Sí:** entrar con correo y contraseña. Es lo que Supabase ofrece de forma nativa.
- **No:** entrar con el usuario. Exige buscar su correo en el servidor sin revelar qué cuentas existen.
- **Sí:** Google y GitHub quedan decorativos. Cada uno exige credenciales propias y resolver el nombre de usuario.
- **Sí:** migraciones en archivos SQL, aplicadas al proyecto remoto. No necesita Docker.
- **No:** crear las tablas solo en el panel. El esquema no quedaría versionado.
- **Sí:** entrar sin confirmar el correo. Sin SMTP propio, Supabase solo escribe a miembros del equipo.
- **No:** recuperación de la contraseña. Necesita el mismo dominio que la confirmación.
- **Sí:** usuario único, de 3 a 10 caracteres. Evita suplantaciones y conserva el máximo actual.
- **Sí:** los invitados pueden ver y jugar todo. Guardar puntajes sin cuenta se decide en el SPEC 05.

**Tomadas al redactar (revisar antes de aprobar)**

- **Sí:** autenticación desde el navegador. Las páginas siguen estáticas y los límites de intentos se aplican a la IP de cada visitante, no a la del servidor.
- **No:** cliente de servidor ni `proxy.ts` todavía. Ninguna página lee la sesión en el servidor, así que sería código sin uso. Entran cuando el SPEC 05 los necesite.
- **Sí:** `@supabase/ssr` desde ahora. Guarda la sesión en cookies, y el servidor podrá leerla después sin cerrar las sesiones existentes.
- **Sí:** trigger para crear el perfil. La cuenta y su usuario se crean juntos o no se crean.
- **Sí:** `profiles` de lectura pública. El Salón de la Fama mostrará esos nombres.
- **Sí:** mostrar el nombre desde la sesión. Evita una consulta en cada carga.
- **Sí:** reservar `INVITADO`. Es el nombre que el reproductor muestra sin sesión.
- **Sí:** contraseña de 8 caracteres como mínimo. Supabase desaconseja menos.
- **Sí:** cerrar sesión solo en este navegador. Es lo que se espera de un botón en la barra.
- **Sí:** variables `NEXT_PUBLIC_` y clave publicable. Las claves `anon` quedan solo por compatibilidad.

## Riesgos

| Riesgo                                                                  | Mitigación                                                                                     |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Alguien se registra con un correo ajeno, y su dueño ya no puede usarlo. | Se acepta hasta tener un dominio y activar la confirmación. La cuenta se borra desde el panel. |
| Quien olvida su contraseña no puede recuperarla solo.                   | Se restablece desde el panel hasta el spec de recuperación.                                    |
| Un bot puede crear muchas cuentas y ocupar nombres.                     | Límites de intentos de Supabase. El CAPTCHA va en otro spec.                                   |
| El mensaje de correo ya registrado revela que esa cuenta existe.        | Se acepta. Sin confirmación por correo no hay otra forma de explicar la falla.                 |
| Si el trigger falla, nadie puede registrarse.                           | Se prueba un registro real apenas se aplica la migración.                                      |
| Crear un usuario desde el panel falla, porque no lleva `username`.      | Las cuentas de prueba se crean desde `/acceso`.                                                |
| Las migraciones van directo al único proyecto remoto.                   | Hoy está vacío. Antes de publicar el sitio conviene separar desarrollo y producción.           |
| Supabase rechaza los dominios de prueba, como `example.com`.            | Probar con un correo de un dominio real.                                                       |
| Con sesión, al recargar puede verse un instante «Iniciar Sesión».       | Se acepta, igual que en el SPEC 01.                                                            |

## Qué **no** está en este spec

- Puntajes, catálogo y actividad en la base de datos.
- Acceso con Google y GitHub.
- Confirmación del correo y recuperación de la contraseña.
- Dominio propio, SMTP y CAPTCHA.
- Edición y eliminación de la cuenta.
- Rutas que exijan sesión y lectura de la sesión en el servidor.

Cada uno de estos puntos, si llega, va en su propio spec.
