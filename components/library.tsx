"use client";

import { useState } from "react";
import { GameCard } from "@/components/game-card";
import { CATS, type Game } from "@/lib/games";
import { getGameStats } from "@/lib/scores";
import { useRemote } from "@/lib/use-remote";

export function Library({ games }: { games: Game[] }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<(typeof CATS)[number]>("TODOS");
  // Una sola consulta para todas las tarjetas.
  const { remote: stats } = useRemote("stats", getGameStats);

  const filtered = games.filter(
    (game) =>
      (cat === "TODOS" || game.cat === cat) &&
      game.title.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>

      <div className="av-filters">
        <label className="av-search">
          <span className="ico" aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar un juego por nombre…"
            aria-label="Buscar un juego por nombre"
          />
        </label>
        <div className="av-chips" role="group" aria-label="Categoría">
          {CATS.map((c) => (
            <button
              type="button"
              key={c}
              className={"chip" + (cat === c ? " active" : "")}
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="av-grid">
        {filtered.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            best={stats.status === "ready" ? stats.data.get(game.id)?.best : null}
          />
        ))}
        {filtered.length === 0 && (
          <div
            role="status"
            style={{ gridColumn: "1 / -1", textAlign: "center", padding: 80, color: "var(--ink-faint)" }}
          >
            <div className="pixel" style={{ fontSize: 14, color: "var(--magenta)", marginBottom: 12 }}>
              NO HAY RESULTADOS
            </div>
            <div>Intenta otra búsqueda o categoría.</div>
          </div>
        )}
      </div>
    </div>
  );
}
