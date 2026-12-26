"use client";
import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import {
  AUTH_CONNECTION_ERROR,
  authFailure,
  USERNAME_TAKEN,
  validateSignIn,
  validateSignUp,
  type AuthResult,
  type SignInInput,
  type SignUpInput,
} from "@/lib/auth";
import { getSupabase } from "@/lib/supabase/client";
export type SessionUser = { id: string; name: string };
const CONNECTION_FAILURE: AuthResult = { status: "error", message: AUTH_CONNECTION_ERROR };
const listeners = new Set<() => void>();
let started = false;
// `getSnapshot` debe devolver la misma referencia mientras los datos no cambien.
let currentUser: SessionUser | null = null;
// Se ejecuta una sola vez, con el primer componente que usa la sesión.
function start() {
  if (started) return;
  started = true;
  try {
    // Clave de la sesión simulada, que ya no se usa.
    localStorage.removeItem("av_user");
  } catch {
    // Con el almacenamiento bloqueado no hay nada que borrar.
  }
  getSupabase()?.auth.onAuthStateChange((_event, session) => update(session));
}
function update(session: Session | null) {
  // Su dueño puede editar este dato: solo sirve para mostrarlo.
  const username: unknown = session?.user.user_metadata.username;
  const next =
    session && typeof username === "string" && username !== ""
      ? { id: session.user.id, name: username }
      : null;
  if (next?.id === currentUser?.id && next?.name === currentUser?.name) return;
  currentUser = next;
  listeners.forEach((listener) => listener());
}
function getSnapshot(): SessionUser | null {
  return currentUser;
}
function getServerSnapshot(): SessionUser | null {
  return null;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}
export function useSession(): SessionUser | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const valid = validateSignUp(input);
  if (valid.status !== "ok") return valid;
  const { username, email, password } = valid.data;
  try {
    const supabase = getSupabase();
    if (!supabase) return CONNECTION_FAILURE;
    const isTaken = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    };
    if (await isTaken()) return USERNAME_TAKEN;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) {
      const failure = authFailure(error.code);
      // Causa desconocida: quizás otra persona tomó el nombre en ese instante.
      if (
        failure.status === "error" &&
        failure.message === AUTH_CONNECTION_ERROR &&
        (await isTaken())
      ) {
        return USERNAME_TAKEN;
      }
      return failure;
    }
    // Sin sesión, la cuenta quedó pendiente de confirmar el correo: el panel está mal configurado.
    return data.session ? { status: "ok" } : CONNECTION_FAILURE;
  } catch {
    return CONNECTION_FAILURE;
  }
}
export async function signIn(input: SignInInput): Promise<AuthResult> {
  const valid = validateSignIn(input);
  if (valid.status !== "ok") return valid;
  try {
    const supabase = getSupabase();
    if (!supabase) return CONNECTION_FAILURE;
    const { error } = await supabase.auth.signInWithPassword(valid.data);
    return error ? authFailure(error.code) : { status: "ok" };
  } catch {
    return CONNECTION_FAILURE;
  }
}
/** Cierra solo la sesión de este navegador. */
export function signOut() {
  // La sesión local se borra antes de avisar al servidor: funciona también sin conexión.
  getSupabase()
    ?.auth.signOut({ scope: "local" })
    .catch(() => {});
}
