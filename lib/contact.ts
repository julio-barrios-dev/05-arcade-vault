export type ContactMessage = {
  name: string;
  email: string;
  msg: string;
};

export type ContactField = keyof ContactMessage;

export const CONTACT_LIMITS = { name: 60, email: 254, msg: 2000 };

export const CONTACT_SEND_ERROR = "No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.";

export type ContactResult =
  | { status: "sent" }
  | { status: "invalid"; field: ContactField; message: string }
  | { status: "error"; message: string };

export type ContactValidation =
  | { ok: true; data: ContactMessage }
  | { ok: false; field: ContactField; message: string };

const FIELDS: ContactField[] = ["name", "email", "msg"];

const INVALID_MESSAGES: Record<ContactField, string> = {
  name: "Escribe tu nombre.",
  email: "Escribe un correo electrónico válido.",
  msg: "Escribe un mensaje.",
};

// Una sola dirección: sin espacios ni los signos que separan o adornan varias.
const EMAIL = /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]+$/;

/** Devuelve los datos sin espacios sobrantes, o el primer campo inválido. */
export function validateContact(input: Record<ContactField, unknown>): ContactValidation {
  const data: ContactMessage = {
    name: clean(input.name),
    email: clean(input.email),
    msg: clean(input.msg),
  };

  for (const field of FIELDS) {
    if (!data[field]) return { ok: false, field, message: INVALID_MESSAGES[field] };
    if (data[field].length > CONTACT_LIMITS[field]) {
      return { ok: false, field, message: `Este campo admite hasta ${CONTACT_LIMITS[field]} caracteres.` };
    }
    if (field === "email" && !EMAIL.test(data.email)) return { ok: false, field, message: INVALID_MESSAGES.email };
  }

  return { ok: true, data };
}

function clean(value: unknown) {
  if (typeof value !== "string") return "";
  // Al enviar un formulario, el navegador convierte cada salto de línea en dos
  // caracteres: sin esto, el servidor contaría un largo mayor que el navegador.
  return value.replace(/\r\n?/g, "\n").trim();
}
