"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { signOut, useSession } from "@/lib/session";

export function Nav() {
  // `usePathname` suspende el prerender en las rutas con un id desconocido.
  return (
    <Suspense fallback={<NavView pathname="" />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  return <NavView pathname={usePathname()} />;
}

function NavView({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const user = useSession();

  const inHome = pathname === "/";
  const inLibrary = pathname === "/juegos" || pathname.startsWith("/juegos/");
  const inHall = pathname === "/salon";
  const inAbout = pathname === "/acerca-de";
  const inAuth = pathname === "/acceso";

  const linkProps = (href: string, active: boolean) => ({
    href,
    className: active ? "active" : undefined,
    "aria-current": active ? (pathname === href ? "page" : "true") : undefined,
  }) as const;
  const close = () => setOpen(false);

  return (
    <>
      <nav className="av-nav" aria-label="Principal">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark" />
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link {...linkProps("/", inHome)}>Inicio</Link>
          <Link {...linkProps("/juegos", inLibrary)}>Biblioteca</Link>
          <Link {...linkProps("/salon", inHall)}>Salón de la Fama</Link>
          <Link {...linkProps("/acerca-de", inAbout)}>Acerca de</Link>
        </div>
        <div className="spacer" />
        <div className="coin-counter">
          <span className="coin" />
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button type="button" className="btn ghost auth-btn" onClick={signOut} title="Cerrar sesión">
            {user.name} ▾
          </button>
        ) : (
          <Link href="/acceso" className="btn auth-btn" onClick={close}>
            Iniciar Sesión
          </Link>
        )}
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Menú"
          aria-expanded={open}
          aria-controls="av-mobile-menu"
        >
          ≡
        </button>
      </nav>

      <div className={"av-mobile-backdrop" + (open ? " open" : "")} onClick={close} aria-hidden="true" />
      <aside
        id="av-mobile-menu"
        className={"av-mobile-panel" + (open ? " open" : "")}
        aria-label="Menú"
        inert={!open}
      >
        <div className="pixel neon-cyan" style={{ fontSize: 11, marginBottom: 16 }}>
          MENÚ
        </div>
        <Link {...linkProps("/", inHome)} onClick={close}>
          Inicio
        </Link>
        <Link {...linkProps("/juegos", inLibrary)} onClick={close}>
          Biblioteca
        </Link>
        <Link {...linkProps("/salon", inHall)} onClick={close}>
          Salón de la Fama
        </Link>
        <Link {...linkProps("/acerca-de", inAbout)} onClick={close}>
          Acerca de
        </Link>
        {user ? (
          <button
            type="button"
            onClick={() => {
              signOut();
              close();
            }}
          >
            Cerrar sesión
          </button>
        ) : (
          <Link {...linkProps("/acceso", inAuth)} onClick={close}>
            Iniciar Sesión
          </Link>
        )}
        <div style={{ flex: 1 }} />
        <div className="pixel" style={{ fontSize: 9, color: "var(--ink-faint)", letterSpacing: "0.16em" }}>
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
