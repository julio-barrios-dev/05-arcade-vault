"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useState, type FormEvent } from "react";
import { signIn, signOut } from "@/lib/session";

type Tab = "in" | "up";

export function AuthForm() {
  // `useSearchParams` suspende el prerender: mientras tanto se ve INICIAR SESIÓN.
  return (
    <Suspense fallback={<AuthFormView urlTab="in" />}>
      <CurrentAuthForm />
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
  const [user, setUser] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Next oculta la pantalla sin desmontarla: al salir se vacía el formulario.
  useLayoutEffect(
    () => () => {
      setChosenTab(null);
      setUser("");
      setEmail("");
      setPassword("");
    },
    [],
  );

  // Sesión simulada: solo se guarda el nombre.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    signIn(user);
    router.push("/");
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
          <button type="button" className={tab === "in" ? "on" : ""} aria-pressed={tab === "in"} onClick={() => setChosenTab("in")}>
            INICIAR SESIÓN
          </button>
          <button type="button" className={tab === "up" ? "on" : ""} aria-pressed={tab === "up"} onClick={() => setChosenTab("up")}>
            CREAR CUENTA
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="auth-user">Usuario</label>
            <input id="auth-user" value={user} onChange={(e) => setUser(e.target.value)} placeholder="px_kai" />
          </div>
          {tab === "up" && (
            <div className="field slide-in">
              <label htmlFor="auth-email">Correo electrónico</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jugador@vault.gg"
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="auth-password">Contraseña</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn lg" style={{ width: "100%", marginTop: 8 }}>
            {tab === "in" ? "ENTRAR AL VAULT" : "CREAR Y JUGAR"}
          </button>
        </form>

        <button type="button" className="btn ghost" style={{ width: "100%", marginTop: 10 }} onClick={playAsGuest}>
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
