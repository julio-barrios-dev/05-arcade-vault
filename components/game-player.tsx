"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { GameOverModal, type SaveState } from "@/components/game-over-modal";
import { GameScreen, GameTouchControls } from "@/components/game-screen";
import type { GameEngine, RoundStats } from "@/lib/game-engine";
import type { Game } from "@/lib/games";
import { PLAYABLE_GAMES } from "@/lib/playable-games";
import { newScoreId, saveScore } from "@/lib/scores";
import { useSession } from "@/lib/session";
const SIMULATED_STATS: RoundStats = { score: 0, lives: 3, level: 1 };
const MODAL_DELAY = 1000; // deja ver el final y soltar el espacio antes del modal
export type PlayerStatus = "ready" | "playing" | "paused" | "over";
export function GamePlayer({ game }: { game: Game }) {
  const user = useSession();
  const definition = PLAYABLE_GAMES[game.id]; // sin definición, el juego es simulado
  const initialStats = definition?.initialStats ?? SIMULATED_STATS;
  const initialStatus = definition ? "ready" : "playing";
  const ratio = definition && definition.width / definition.height;
  const portrait = ratio !== undefined && ratio < 1;
  const [stats, setStats] = useState(initialStats);
  const [status, setStatus] = useState<PlayerStatus>(initialStatus);
  const [modalOpen, setModalOpen] = useState(false);
  const [round, setRound] = useState(0);
  const gameRef = useRef<GameEngine>(null); // la crea GameScreen y la usan también los botones táctiles
  const [saveState, setSaveState] = useState<SaveState>("saving");
  const scoreIdRef = useRef<string>(null); // la partida terminada que muestra el modal
  const paused = status === "paused";
  const ending = status === "over" && !modalOpen; // terminó la partida y falta el modal
  const name = user?.name ?? "INVITADO";
  const { score, lives, lines, level } = stats;
  useEffect(() => {
    if (definition || status !== "playing") return;
    const timer = setInterval(() => {
      setStats((s) => {
        const score = s.score + Math.floor(10 + Math.random() * 90);
        return { ...s, score, level: 1 + Math.floor(score / 2500) };
      });
    }, 220);
    return () => clearInterval(timer);
  }, [definition, status]);
  useEffect(() => {
    if (!ending) return;
    const timer = setTimeout(() => setModalOpen(true), MODAL_DELAY);
    return () => clearTimeout(timer);
  }, [ending]);
  const save = async (id: string, finalScore: number) => {
    setSaveState("saving");
    const result = await saveScore({ id, gameId: game.id, score: finalScore });
    // Si ya empezó otra partida o se cambió de pantalla, el resultado no se muestra.
    if (scoreIdRef.current === id) setSaveState(result.status);
  };
  // Se llama una sola vez por partida, desde un evento: un efecto podría repetirse.
  const endGame = (finalScore: number) => {
    if (scoreIdRef.current) return;
    setStatus("over");
    if (!definition || !game.playable) return setSaveState("simulated");
    if (!user) return setSaveState("guest");
    if (finalScore === 0) return setSaveState("no-points");
    const id = newScoreId();
    scoreIdRef.current = id;
    void save(id, finalScore);
  };
  const retrySave = () => {
    if (scoreIdRef.current) void save(scoreIdRef.current, score);
  };
  const finish = () => {
    // El motor puede tener puntos que React todavía no mostró.
    const final = gameRef.current?.stats ?? stats;
    setStats(final);
    endGame(final.score);
    setModalOpen(true);
  };
  const restart = () => {
    scoreIdRef.current = null;
    setStats(initialStats);
    setStatus("playing");
    setModalOpen(false);
    setRound((r) => r + 1);
  };
  // Next oculta la pantalla sin desmontarla: al salir se descarta la partida.
  useLayoutEffect(
    () => () => {
      setStats(initialStats);
      setStatus(initialStatus);
      setModalOpen(false);
      scoreIdRef.current = null;
    },
    [initialStats, initialStatus],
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
          {lives !== undefined && (
            <div className="hud-stat lives">
              <div className="l">Vidas</div>
              <div className="v">
                <span role="img" aria-label={`${lives} ${lives === 1 ? "vida" : "vidas"}`}>
                  {"♥ ".repeat(lives)}
                  <span className="lost">{"♥ ".repeat((initialStats.lives ?? lives) - lives)}</span>
                </span>
              </div>
            </div>
          )}
          {lines !== undefined && (
            <div className="hud-stat">
              <div className="l">Líneas</div>
              <div className="v">{lines}</div>
            </div>
          )}
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            disabled={status === "ready" || ending}
            onClick={() => setStatus(paused ? "playing" : "paused")}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            type="button"
            className="btn magenta"
            disabled={status === "ready" || ending}
            onClick={finish}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>
      <div
        className={`crt ${definition ? "game-crt" : ""} ${portrait ? "portrait" : ""}`}
        style={{ "--ratio": ratio } as CSSProperties}
      >
        <div className="crt-screen">
          {definition ? (
            <GameScreen
              key={round}
              definition={definition}
              title={game.title}
              gameRef={gameRef}
              status={status}
              running={status === "playing" || ending}
              onStatusChange={setStatus}
              onStats={setStats}
              onEnd={(final) => endGame(final.score)}
            />
          ) : (
            <div className="game-arena" aria-hidden="true">
              <div className="grid-floor" />
              <div className="enemy e1" />
              <div className="enemy e2" />
              <div className="enemy e3" />
              <div className="player-ship" />
            </div>
          )}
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
          {!portrait && <span className="led">SEÑAL OK</span>}
          <span>{game.title} · CRT-83 · 60 HZ</span>
          {!portrait && <span>CARGA · 1MB</span>}
        </div>
      </div>
      {definition && (
        <GameTouchControls definition={definition} gameRef={gameRef} status={status} />
      )}
      {modalOpen && (
        <GameOverModal
          score={score}
          saveState={saveState}
          onRetry={retrySave}
          onRestart={restart}
        />
      )}
    </div>
  );
}
