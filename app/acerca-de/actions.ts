"use server";

import { Resend } from "resend";
import { validateContact, type ContactResult } from "@/lib/contact";
import { buildContactEmail } from "@/lib/contact-email";

const SEND_ERROR: ContactResult = {
  status: "error",
  message: "No pudimos enviar tu mensaje. Inténtalo de nuevo en unos minutos.",
};

/** Envía al equipo un mensaje del formulario de contacto. */
export async function sendContactMessage(formData: FormData): Promise<ContactResult> {
  // Campo trampa: solo lo completan los bots, y un error les avisaría.
  if (formData.get("av_extra")) return { status: "sent" };

  // Cualquiera puede llamar a la acción sin pasar por el formulario.
  const result = validateContact({
    name: formData.get("name"),
    email: formData.get("email"),
    msg: formData.get("msg"),
  });
  if (!result.ok) return { status: "invalid", field: result.field, message: result.message };

  const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) {
    const missing = Object.entries({ RESEND_API_KEY, CONTACT_FROM, CONTACT_TO })
      .filter(([, value]) => !value)
      .map(([key]) => key);
    console.error(`[contacto] Faltan variables de entorno: ${missing.join(", ")}`);
    return SEND_ERROR;
  }

  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: CONTACT_FROM,
      to: CONTACT_TO,
      replyTo: result.data.email,
      ...buildContactEmail(result.data),
    });
    if (!error) return { status: "sent" };
    console.error(`[contacto] Resend rechazó el envío: ${error.name}: ${error.message}`);
  } catch (error) {
    console.error("[contacto] No se pudo contactar a Resend:", error);
  }
  return SEND_ERROR;
}
