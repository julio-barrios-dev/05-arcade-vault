"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";

type Props = {
  score: number;
  name: string;
  onNameChange: (name: string) => void;
  onRestart: () => void;
};

export function GameOverModal({ score, name, onNameChange, onRestart }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState(false);

  // `showModal` atrapa el foco y deja inerte el resto de la página.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // El campo desaparece al guardar: el foco pasa al siguiente botón.
  useLayoutEffect(() => {
    if (saved) restartRef.current?.focus();
  }, [saved]);

  // Los puntajes todavía no se guardan: solo se muestra la confirmación.
  const save = (e: FormEvent) => {
    e.preventDefault();
    setSaved(true);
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
        <h2 id="game-over-title">FIN DEL JUEGO</h2>
        <div className="final-label">PUNTUACIÓN FINAL</div>
        <div className="final">{score.toLocaleString("es-ES")}</div>
        {saved ? (
          <div role="status" className="toast-saved">
            ▸ PUNTUACIÓN GUARDADA_
          </div>
        ) : (
          <form className="input-row" onSubmit={save}>
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value.toUpperCase().slice(0, 10))}
              placeholder="TUS INICIALES"
              aria-label="Tus iniciales"
            />
            <button type="submit" className="btn yellow">
              GUARDAR PUNTUACIÓN
            </button>
          </form>
        )}
        <div className="actions">
          <button ref={restartRef} type="button" className="btn" onClick={restart}>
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
