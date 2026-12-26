"use client";

import { useLayoutEffect, useState, type FormEvent } from "react";
import { sendContactMessage } from "@/app/acerca-de/actions";
import { CONTACT_SEND_ERROR, validateContact, type ContactField } from "@/lib/contact";

type FormError = { message: string; field?: ContactField };

export function ContactForm() {
  const [visit, setVisit] = useState(0);

  // Next oculta la pantalla sin desmontarla: al salir se cambia la clave, y React
  // crea un formulario nuevo. Una respuesta pendiente queda en el anterior y se descarta.
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);

  return <ContactFormView key={visit} />;
}

function ContactFormView() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [shaking, setShaking] = useState(false);
  const [sentName, setSentName] = useState<string | null>(null);

  const reject = (form: HTMLFormElement, field: ContactField, message: string) => {
    setError({ message, field });
    setShaking(true);
    form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;

    const form = e.currentTarget;
    const formData = new FormData(form);
    const input = validateContact({
      name: formData.get("name"),
      email: formData.get("email"),
      msg: formData.get("msg"),
    });
    if (!input.ok) return reject(form, input.field, input.message);

    setError(null);
    setSending(true);
    try {
      const result = await sendContactMessage(formData);
      if (result.status === "sent") setSentName(input.data.name);
      else if (result.status === "invalid") reject(form, result.field, result.message);
      else setError({ message: result.message });
    } catch {
      // No se pudo llegar al servidor del sitio.
      setError({ message: CONTACT_SEND_ERROR });
    } finally {
      setSending(false);
    }
  };

  const fieldProps = (field: ContactField) => {
    const invalid = error?.field === field;
    return {
      id: `contact-${field}`,
      name: field,
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? "contact-error" : undefined,
    };
  };

  return (
    // `method` evita que los datos terminen en la URL si se envía antes de que cargue React.
    <form
      className={"contact-form" + (shaking ? " shake" : "")}
      method="post"
      noValidate
      onSubmit={submit}
      onAnimationEnd={() => setShaking(false)}
    >
      {sentName === null && (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input {...fieldProps("name")} placeholder="px_kai" />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input {...fieldProps("email")} type="email" placeholder="jugador@vault.gg" />
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea {...fieldProps("msg")} rows={5} placeholder="Cuéntanos qué tienes en mente…" />
          </div>
          {/* Campo trampa: las personas no lo ven; los bots lo completan. */}
          <div className="contact-extra" aria-hidden="true">
            <input name="av_extra" tabIndex={-1} autoComplete="off" />
          </div>
          {error && (
            <p id="contact-error" className="contact-error" role="alert">
              {error.message}
            </p>
          )}
          <button className="btn xl press" type="submit" disabled={sending} style={{ width: "100%" }}>
            {sending ? "ENVIANDO…" : "▶ ENVIAR MENSAJE"}
          </button>
        </>
      )}
      {/* Existe desde el principio para que los lectores de pantalla anuncien la terminal. */}
      <div role="status">
        {sentName !== null && <SentTerminal name={sentName} onReset={() => setSentName(null)} />}
      </div>
    </form>
  );
}

function SentTerminal({ name, onReset }: { name: string; onReset: () => void }) {
  return (
    <div className="terminal-success">
      <div className="term-bar">
        <span className="dot r" />
        <span className="dot y" />
        <span className="dot g" />
        <span className="term-title">VAULT-OS // TERMINAL</span>
      </div>
      <div className="term-body">
        <div className="line">
          <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
        </div>
        <div className="line dim">[OK] Conectando con servidor…</div>
        <div className="line dim">[OK] Validando contenido…</div>
        <div className="line dim">[OK] Transmitiendo paquete…</div>
        <div className="line success">
          &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {name.toUpperCase()}.
          <span className="caret">_</span>
        </div>
        <div style={{ marginTop: 18 }}>
          <button className="btn ghost" type="button" onClick={onReset}>
            ENVIAR OTRO MENSAJE
          </button>
        </div>
      </div>
    </div>
  );
}
