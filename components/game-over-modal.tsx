"use client";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { SaveResult } from "@/lib/scores";
// Qué pasó con el puntaje al terminar la partida.
export type SaveState = "simulated" | "guest" | "no-points" | "saving" | SaveResult["status"];
type Props = {
  score: number;
  saveState: SaveState;
  onRetry: () => void;
  onRestart: () => void;
};
export function GameOverModal({ score, saveState, onRetry, onRestart }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // `showModal` atrapa el foco y deja inerte el resto de la página. El foco va al título:
  // en un botón, quien sigue apretando el espacio para disparar lo pulsaría sin querer.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    titleRef.current?.focus();
    return () => dialog?.close();
  }, []);
  const retry = () => {
    titleRef.current?.focus(); // REINTENTAR desaparece mientras se guarda
    onRetry();
  };
  const restart = () => {
    dialogRef.current?.close(); // devuelve el foco a donde estaba
    onRestart();
  };
  return (
    <dialog
      ref={dialogRef}
      className="modal-bd"
      aria-labelledby="game-over-title"
      // Como en la plantilla, solo se sale con los botones: Escape no lo cierra.
      onKeyDown={(e) => {
        if (e.key === "Escape") e.preventDefault();
      }}
      onCancel={(e) => e.preventDefault()}
    >
      <div className="modal">
        <h2 id="game-over-title" ref={titleRef} tabIndex={-1}>
          FIN DEL JUEGO
        </h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        <div role="status">
          <SaveMessage state={saveState} />
        </div>
        {(saveState === "error" || saveState === "too-many") && (
          <div className="actions">
            <button type="button" className="btn yellow" onClick={retry}>
              REINTENTAR
            </button>
          </div>
        )}
        {saveState === "guest" && (
          <div className="actions">
            <Link href="/acceso?modo=registro" className="btn yellow">
              CREAR CUENTA
            </Link>
            <Link href="/acceso" className="btn ghost">
              INICIAR SESIÓN
            </Link>
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={restart}>
            JUGAR DE NUEVO
          </button>
          <Link href="/juegos" className="btn magenta">
            VOLVER AL VAULT
          </Link>
        </div>
      </div>
    </dialog>
  );
}
function SaveMessage({ state }: { state: SaveState }) {
  switch (state) {
    case "saved":
      return <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>;
    case "saving":
      return <p className="save-msg">GUARDANDO…</p>;
    case "no-points":
      return <p className="save-msg">SIN PUNTOS NO HAY MARCA QUE GUARDAR.</p>;
    case "guest":
      return <p className="save-msg">ENTRA PARA GUARDAR TUS PRÓXIMAS PUNTUACIONES.</p>;
    case "simulated":
      return <p className="save-msg">ESTE JUEGO TODAVÍA NO GUARDA PUNTUACIONES.</p>;
    case "rejected":
      return <p className="save-msg failed">ESTA PUNTUACIÓN NO ES VÁLIDA.</p>;
    case "too-many":
      return <p className="save-msg failed">DEMASIADAS PARTIDAS SEGUIDAS. ESPERA UN MINUTO.</p>;
    case "error":
      return <p className="save-msg failed">NO PUDIMOS GUARDAR TU PUNTUACIÓN.</p>;
  }
}
