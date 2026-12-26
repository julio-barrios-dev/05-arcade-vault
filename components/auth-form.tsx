"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { AuthField } from "@/lib/auth";
import { signIn, signOut, signUp } from "@/lib/session";

type Tab = "in" | "up";
type FormError = { tab: Tab; message: string; field?: AuthField };

export function AuthForm() {
  const [visit, setVisit] = useState(0);

  // Next oculta la pantalla sin desmontarla: al salir se cambia la clave, y React
  // crea un formulario nuevo y vacío.
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);

  // `useSearchParams` suspende el prerender: mientras tanto se ve INICIAR SESIÓN.
  return (
    <Suspense fallback={<AuthFormView urlTab="in" />}>
      <CurrentAuthForm key={visit} />
    </Suspense>
  );
}

function CurrentAuthForm() {
  const signingUp = useSearchParams().get("modo") === "registro";
  return <AuthFormView urlTab={signingUp ? "up" : "in"} />;
}

function AuthFormView({ urlTab }: { urlTab: Tab }) {
  const router = useRouter();
  // La pestaña elegida a mano tiene prioridad sobre la de la URL.
  const [chosenTab, setChosenTab] = useState<Tab | null>(null);
  const tab = chosenTab ?? urlTab;
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [sending, setSending] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [lastError, setError] = useState<FormError | null>(null);
  // La pestaña también puede cambiar por la URL: un error solo se ve en la suya.
  const error = lastError?.tab === tab ? lastError : null;

  // Una respuesta que llega después de salir de la pantalla no debe navegar.
  const visible = useRef(false);
  useLayoutEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
    };
  }, []);

  const chooseTab = (next: Tab) => {
    setChosenTab(next);
    setError(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;

    const form = e.currentTarget;
    setError(null);
    setSending(true);
    const result = await (tab === "in" ? signIn({ email, password }) : signUp({ username, email, password }));
    if (!visible.current) return;
    if (result.status === "ok") return router.push("/");

    const field = result.status === "invalid" ? result.field : undefined;
    setSending(false);
    setError({ tab, message: result.message, field });
    setShaking(true);
    if (field) form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  };

  const fieldProps = (field: AuthField) => {
    const invalid = error?.field === field;
    return {
      id: `auth-${field}`,
      name: field,
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? "auth-error" : undefined,
    };
  };

  const playAsGuest = () => {
    signOut();
    router.push("/");
  };

  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark" />
          <h1 className="neon-cyan">ARCADE VAULT</h1>
          <div
            className="mono"
            style={{ fontSize: 11, color: "var(--ink-faint)", letterSpacing: "0.16em", marginTop: 6 }}
          >
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>

        <div className="auth-tabs" role="group" aria-label="Tipo de acceso">
          <button type="button" className={tab === "in" ? "on" : ""} aria-pressed={tab === "in"} onClick={() => chooseTab("in")}>
            INICIAR SESIÓN
          </button>
          <button type="button" className={tab === "up" ? "on" : ""} aria-pressed={tab === "up"} onClick={() => chooseTab("up")}>
            CREAR CUENTA
          </button>
        </div>

        {/* `method` evita que la contraseña termine en la URL si se envía antes de que cargue React. */}
        <form
          className={shaking && error ? "shake" : undefined}
          method="post"
          noValidate
          onSubmit={submit}
          onAnimationEnd={() => setShaking(false)}
        >
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor="auth-username">Usuario</label>
              <input
                {...fieldProps("username")}
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="px_kai"
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-email">Correo electrónico</label>
            <input
              {...fieldProps("email")}
              autoComplete="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Contraseña</label>
            <input
              {...fieldProps("password")}
              autoComplete={tab === "in" ? "current-password" : "new-password"}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p id="auth-error" className="auth-error" role="alert">
              {error.message}
            </p>
          )}
          <button type="submit" className="btn lg" disabled={sending} style={{ width: "100%", marginTop: 8 }}>
            {sending ? "CONECTANDO…" : tab === "in" ? "ENTRAR AL VAULT" : "CREAR Y JUGAR"}
          </button>
        </form>

        <button type="button" className="btn ghost" disabled={sending} style={{ width: "100%", marginTop: 10 }} onClick={playAsGuest}>
          JUGAR COMO INVITADO
        </button>

        <div className="auth-divider">O CONTINÚA CON</div>
        <div className="social">
          {/* Decorativos: el acceso con terceros queda fuera de este spec. */}
          <button type="button" className="btn ghost">◆ GOOGLE</button>
          <button type="button" className="btn ghost">▣ GITHUB</button>
        </div>

        <div
          style={{ marginTop: 18, textAlign: "center", fontSize: 11, color: "var(--ink-faint)", letterSpacing: "0.1em" }}
        >
          AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
        </div>
      </div>
    </div>
  );
}
