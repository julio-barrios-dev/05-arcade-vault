"use client";

import Link from "next/link";
import { useSession } from "@/lib/session";

const SIGNUP_HREF = "/acceso?modo=registro";

/** CREAR CUENTA, en la portada: con sesión no se muestra. */
export function CreateAccountButton() {
  const user = useSession();
  if (user) return null;

  return (
    <Link href={SIGNUP_HREF} className="btn xl magenta">
      ✦ CREAR CUENTA
    </Link>
  );
}

/** EMPEZAR GRATIS, en los precios: con sesión lleva directo a los juegos. */
export function StartFreeButton() {
  const user = useSession();

  return (
    <Link href={user ? "/juegos" : SIGNUP_HREF} className="btn xl pulse" style={{ width: "100%" }}>
      EMPEZAR GRATIS →
    </Link>
  );
}
