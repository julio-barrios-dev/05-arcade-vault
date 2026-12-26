import type { ContactMessage } from "@/lib/contact";

// Los clientes de correo no leen los estilos del sitio: van en línea, con los
// mismos colores que app/globals.css y una fuente del sistema.
const FONT = "font-family:'Courier New',Courier,monospace";
const LABEL = `${FONT};font-size:11px;letter-spacing:2px;color:#8a8fb5;padding:16px 0 4px`;
const VALUE = `${FONT};font-size:15px;line-height:1.6;color:#e6e9ff;word-break:break-word`;

/** Asunto y cuerpo del correo que recibe el equipo. */
export function buildContactEmail({ name, email, msg }: ContactMessage) {
  return {
    subject: `[Arcade Vault] Mensaje de ${singleLine(name)}`,
    html: buildHtml({ name, email, msg }),
    text: `Nombre: ${name}\nCorreo electrónico: ${email}\n\nMensaje:\n${msg}\n`,
  };
}

function buildHtml({ name, email, msg }: ContactMessage) {
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Mensaje de contacto</title></head>
<body style="margin:0;padding:0;background-color:#0a0a0f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0a0a0f" style="background-color:#0a0a0f">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0f0f18" style="max-width:600px;background-color:#0f0f18;border:1px solid #00f5ff">
<tr><td style="padding:24px 28px 28px">
<h1 style="${FONT};margin:0;font-size:20px;letter-spacing:3px;color:#00f5ff">ARCADE VAULT</h1>
<p style="${FONT};margin:8px 0 0;font-size:13px;color:#f5ff00">&#9656; NUEVO MENSAJE DE CONTACTO</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="${LABEL}">NOMBRE</td></tr>
<tr><td style="${VALUE}">${escapeHtml(name)}</td></tr>
<tr><td style="${LABEL}">CORREO ELECTRÓNICO</td></tr>
<tr><td style="${VALUE}">${escapeHtml(email)}</td></tr>
<tr><td style="${LABEL}">MENSAJE</td></tr>
<tr><td style="${VALUE}">${escapeHtml(msg).replaceAll("\n", "<br>")}</td></tr>
</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function singleLine(value: string) {
  return value.replace(/\s+/g, " ");
}
