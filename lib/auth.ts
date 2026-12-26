export type AuthField = "username" | "email" | "password";
// `passwordMax` se mide en bytes, como lo hace Supabase: una letra con acento ocupa dos.
export const AUTH_LIMITS = { usernameMin: 3, usernameMax: 10, passwordMin: 8, passwordMax: 72 };
export type AuthResult =
  | { status: "ok" }
  | { status: "invalid"; field: AuthField; message: string }
  | { status: "error"; message: string };
export type SignUpInput = { username: string; email: string; password: string };
export type SignInInput = { email: string; password: string };
export type AuthInvalid = Extract<AuthResult, { status: "invalid" }>;
export type AuthValidation<T> = { status: "ok"; data: T } | AuthInvalid;
export const AUTH_CONNECTION_ERROR =
  "No pudimos conectar con el Vault. Inténtalo de nuevo en unos minutos.";
export const USERNAME_TAKEN: AuthInvalid = {
  status: "invalid",
  field: "username",
  message: "Ese usuario ya está en uso.",
};
const EMAIL_INVALID: AuthInvalid = {
  status: "invalid",
  field: "email",
  message: "Escribe un correo electrónico válido.",
};
const EMAIL_TAKEN: AuthInvalid = {
  status: "invalid",
  field: "email",
  message: "Ya existe una cuenta con ese correo.",
};
const PASSWORD_WEAK: AuthInvalid = {
  status: "invalid",
  field: "password",
  message: `Usa una contraseña de al menos ${AUTH_LIMITS.passwordMin} caracteres.`,
};
const TOO_MANY_ATTEMPTS: AuthResult = {
  status: "error",
  message: "Demasiados intentos. Espera unos minutos.",
};
// Las mismas reglas que la tabla `profiles`.
const USERNAME = new RegExp(`^[A-Z0-9_]{${AUTH_LIMITS.usernameMin},${AUTH_LIMITS.usernameMax}}$`);
const RESERVED_USERNAME = "INVITADO";
const EMAIL = /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/;
const EMAIL_MAX = 254;
/** Devuelve los datos listos para enviar, o el primer campo inválido. */
export function validateSignUp(input: SignUpInput): AuthValidation<SignUpInput> {
  const username = input.username.trim().toUpperCase();
  const email = input.email.trim();
  const { password } = input;
  if (!USERNAME.test(username)) {
    return {
      status: "invalid",
      field: "username",
      message: `Usa de ${AUTH_LIMITS.usernameMin} a ${AUTH_LIMITS.usernameMax} letras sin acentos, números o guiones bajos.`,
    };
  }
  if (username === RESERVED_USERNAME) return USERNAME_TAKEN;
  if (!isEmail(email)) return EMAIL_INVALID;
  if (password.length < AUTH_LIMITS.passwordMin) return PASSWORD_WEAK;
  if (new TextEncoder().encode(password).length > AUTH_LIMITS.passwordMax) {
    return { status: "invalid", field: "password", message: "Usa una contraseña más corta." };
  }
  return { status: "ok", data: { username, email, password } };
}
/** Al entrar no se exige el largo de la contraseña: solo que no esté vacía. */
export function validateSignIn(input: SignInInput): AuthValidation<SignInInput> {
  const email = input.email.trim();
  const { password } = input;
  if (!isEmail(email)) return EMAIL_INVALID;
  if (!password) return { status: "invalid", field: "password", message: "Escribe tu contraseña." };
  return { status: "ok", data: { email, password } };
}
/** Traduce el `code` de un error de Supabase. Sin un código conocido, es una falla de conexión. */
export function authFailure(code: string | undefined): AuthResult {
  switch (code) {
    case "invalid_credentials":
      return { status: "error", message: "Correo o contraseña incorrectos." };
    case "user_already_exists":
    case "email_exists":
      return EMAIL_TAKEN;
    // `validation_failed` también cubre la contraseña demasiado larga, que ya descartó la validación.
    case "validation_failed":
    case "email_address_invalid":
    case "email_address_not_authorized":
      return EMAIL_INVALID;
    case "weak_password":
      return PASSWORD_WEAK;
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return TOO_MANY_ATTEMPTS;
    default:
      return { status: "error", message: AUTH_CONNECTION_ERROR };
  }
}
function isEmail(value: string) {
  return value.length <= EMAIL_MAX && EMAIL.test(value);
}
