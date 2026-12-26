"use client";

import Link from "next/link";
import { useState } from "react";
import type { Game } from "@/lib/games";
import { seededScores, type ScoreRow } from "@/lib/scores";
import { useSession } from "@/lib/session";

const youColor = { color: "var(--yellow)" };

export function HallOfFame({ games }: { games: Game[] }) {
  const user = useSession();
  const [game, setGame] = useState(games[0]);
  const rows = seededScores(game.id.length * 23 + 7, 12);

  // Marca propia inventada, como en la plantilla: todavía no hay puntajes reales.
  const youRank = 8 + (game.id.length % 4);
  const youScore = rows[5].score - 2400 || 9999;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs" role="group" aria-label="Juego">
        {games.map((g) => (
          <button
            type="button"
            key={g.id}
            className={"chip" + (game.id === g.id ? " active" : "")}
            aria-pressed={game.id === g.id}
            onClick={() => setGame(g)}
          >
            {g.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <PodiumSlot row={rows[1]} metal="silver" />
        <PodiumSlot row={rows[0]} metal="gold" />
        <PodiumSlot row={rows[2]} metal="bronze" />
      </div>

      <div className="hall-table" role="table" aria-label={`Puntajes de ${game.title}`}>
        <div className="th" role="row">
          <div role="columnheader">RANGO</div>
          <div role="columnheader">JUGADOR</div>
          <div role="columnheader">PUNTUACIÓN</div>
          <div role="columnheader">FECHA</div>
        </div>
        {rows.map((r, i) => (
          <div
            key={r.name + i}
            role="row"
            className={"tr" + (i < 3 ? ` top${i + 1}` : "")}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div role="cell" className="rk">#{String(r.rank).padStart(2, "0")}</div>
            <div role="cell" className="pl">{r.name}</div>
            <div role="cell" className="sc">{r.score.toLocaleString("es-ES")}</div>
            <div role="cell" className="dt">{r.date}</div>
          </div>
        ))}
        {user && (
          <>
            <div className="tr you-label" role="row">
              <div role="cell">▸ TU MEJOR MARCA EN {game.title}</div>
            </div>
            <div className="tr you" role="row" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
              <div role="cell" className="rk" style={youColor}>#{String(youRank).padStart(2, "0")}</div>
              <div role="cell" className="pl" style={youColor}>{user.name}</div>
              <div
                role="cell"
                className="sc"
                style={{ ...youColor, textShadow: "0 0 6px rgba(245,255,0,0.5)" }}
              >
                {youScore.toLocaleString("es-ES")}
              </div>
              <div role="cell" className="dt">11/05/2026</div>
            </div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/juegos" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}

const PLACES = { gold: "01", silver: "02", bronze: "03" } as const;

function PodiumSlot({ row, metal }: { row: ScoreRow; metal: keyof typeof PLACES }) {
  const champion = metal === "gold";

  return (
    <div className={`podium-slot ${metal}`}>
      {champion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>
          CAMPEÓN
        </div>
      )}
      <div className="rank-num" style={champion ? { fontSize: 36, marginTop: 4 } : undefined}>
        {PLACES[metal]}
      </div>
      <div className="name">{row.name}</div>
      <div className="score" style={champion ? { fontSize: 20 } : undefined}>
        {row.score.toLocaleString("es-ES")}
      </div>
      <div className="date">{row.date}</div>
    </div>
  );
}
