"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { GameOverModal } from "@/components/game-over-modal";
import type { Game } from "@/lib/games";
import { useSession } from "@/lib/session";
const LIVES = 3; // fijas: todavía no hay un juego que las quite
type PlayerStatus = "ready" | "playing" | "paused" | "over";
export function GamePlayer({ game }: { game: Game }) {
  const user = useSession();
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>("playing");
  const [typedName, setTypedName] = useState<string | null>(null);
  const paused = status === "paused";
  const name = typedName ?? user?.name ?? "INVITADO";
  const level = 1 + Math.floor(score / 2500);
  useEffect(() => {
    if (status !== "playing") return;
    const timer = setInterval(() => setScore((s) => s + Math.floor(10 + Math.random() * 90)), 220);
    return () => clearInterval(timer);
  }, [status]);
  const restart = () => {
    setScore(0);
    setStatus("playing");
  };
  // Next oculta la pantalla sin desmontarla: al salir se descarta la partida.
  useLayoutEffect(
    () => () => {
      restart();
      setTypedName(null);
    },
    [],
  );
  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">
              <span role="img" aria-label={`${LIVES} vidas`}>
                {"♥ ".repeat(LIVES).trim()}
              </span>
            </div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={() => setStatus(paused ? "playing" : "paused")}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button type="button" className="btn magenta" onClick={() => setStatus("over")}>
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>
      <div className="crt">
        <div className="crt-screen">
          <div className="game-arena" aria-hidden="true">
            <div className="grid-floor" />
            <div className="enemy e1" />
            <div className="enemy e2" />
            <div className="enemy e3" />
            <div className="player-ship" />
          </div>
          {paused && (
            <div
              role="status"
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>
      {status === "over" && (
        <GameOverModal score={score} name={name} onNameChange={setTypedName} onRestart={restart} />
      )}
    </div>
  );
}
