"use client";
import { useEffect, useEffectEvent, useState } from "react";
export type Remote<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };
const LOADING = { status: "loading" } as const;
/**
 * Carga datos en el navegador. `key` identifica lo que se pide, y con `null` no se pide nada.
 * Next vuelve a ejecutar los efectos cuando la pantalla reaparece: así los datos se
 * actualizan al entrar, y mientras tanto se ven los anteriores.
 */
export function useRemote<T>(key: string | null, load: () => Promise<T>) {
  const [result, setResult] = useState<{ key: string; remote: Remote<T> } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const start = useEffectEvent(load);
  useEffect(() => {
    if (key === null) return;
    // Una respuesta atrasada no reemplaza a la de un pedido posterior.
    let current = true;
    const finish = (remote: Remote<T>) => {
      if (current) setResult({ key, remote });
    };
    start().then(
      (data) => finish({ status: "ready", data }),
      () => finish({ status: "error" }),
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);
  const remote: Remote<T> = result !== null && result.key === key ? result.remote : LOADING;
  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };
  return { remote, retry };
}
