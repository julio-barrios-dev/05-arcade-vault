"use client";

import { useSyncExternalStore } from "react";

export type SessionUser = { name: string };

const KEY = "av_user";
const listeners = new Set<() => void>();

// Respaldo en memoria para cuando `localStorage` falla (bloqueado o sin cuota).
let memory: string | null = null;
let useMemory = false;

// `getSnapshot` debe devolver la misma referencia mientras el valor no cambie.
let cachedRaw: string | null = null;
let cachedUser: SessionUser | null = null;

function read(): string | null {
  if (useMemory) return memory;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

function write(raw: string | null) {
  memory = raw;
  try {
    if (raw === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, raw);
    useMemory = false;
  } catch {
    useMemory = true;
  }
  listeners.forEach((listener) => listener());
}

function parse(raw: string | null): SessionUser | null {
  if (raw === null) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data === "object" && data !== null && "name" in data) {
      const { name } = data;
      if (typeof name === "string" && name !== "") return { name };
    }
  } catch {
    // Un valor corrupto equivale a no tener sesión.
  }
  return null;
}

function getSnapshot(): SessionUser | null {
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedUser = parse(raw);
  }
  return cachedUser;
}

function getServerSnapshot(): SessionUser | null {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): SessionUser | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function signIn(name: string) {
  const clean = name.trim().toUpperCase().slice(0, 10) || "PLAYER1";
  write(JSON.stringify({ name: clean }));
}

export function signOut() {
  write(null);
}
