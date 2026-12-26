"use client";

import Link from "next/link";
import { useRef, type MouseEvent } from "react";
import type { Game } from "@/lib/games";

type Props = {
  game: Game;
  best: number | null | undefined; // sin valor: no hay puntajes, o todavía no se conocen
};

export function GameCard({ game, best }: Props) {
  const tiltRef = useRef<HTMLAnchorElement>(null);

  const onMouseMove = (e: MouseEvent) => {
    const el = tiltRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `translateY(-6px) rotateX(${-py * 6}deg) rotateY(${px * 8}deg)`;
  };
  const resetTilt = () => {
    if (tiltRef.current) tiltRef.current.style.transform = "";
  };

  const titleId = `game-${game.id}-title`;
  const descId = `game-${game.id}-desc`;
  const btnColor = game.color === "magenta" || game.color === "yellow" ? ` ${game.color}` : "";

  // Toda la tarjeta es un único enlace, así que JUGAR es solo su apariencia de botón.
  return (
    <Link
      ref={tiltRef}
      href={`/juegos/${game.id}`}
      className="card"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onMouseMove={onMouseMove}
      onMouseLeave={resetTilt}
      // La Biblioteca se oculta sin desmontarse: sin esto volvería inclinada.
      onClick={resetTilt}
    >
      <div className="cover">
        <div className={`cover-bg ${game.cover}`} />
        <div className="label">{game.cat}</div>
      </div>
      <div className="meta">
        <h2 className="title" id={titleId}>
          {game.title}
        </h2>
        <div className="desc" id={descId}>
          {game.short}
        </div>
        <div className="row">
          <div className="score-badge">
            <span>MEJOR PUNTUACIÓN</span>
            <b>{best?.toLocaleString("es-ES") ?? "—"}</b>
          </div>
          <span className={`btn${btnColor}`}>JUGAR</span>
        </div>
      </div>
    </Link>
  );
}
