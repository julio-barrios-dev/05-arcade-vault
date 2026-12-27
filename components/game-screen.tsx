"use client";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import type { PlayerStatus } from "@/components/game-player";
import type { GameDefinition, GameEngine, RoundStats } from "@/lib/game-engine";
const MAX_PIXEL_RATIO = 2;
// Teclas que desplazan la página si no se cancela su acción.
const SCROLL_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);
type Props = {
  definition: GameDefinition;
  title: string;
  gameRef: RefObject<GameEngine | null>;
  status: PlayerStatus;
  running: boolean; // en juego, o mostrando el final antes del modal
  onStatusChange: (status: PlayerStatus) => void;
  onStats: (stats: RoundStats) => void; // solo cuando cambia algún valor
  onEnd: (stats: RoundStats) => void; // una sola vez, con las estadísticas finales
};
// Cada montaje es una partida: para reiniciar, se cambia la `key`.
export function GameScreen({
  definition,
  title,
  gameRef,
  status,
  running,
  onStatusChange,
  onStats,
  onEnd,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const changeStatus = useEffectEvent(onStatusChange);
  const report = useEffectEvent(onStats);
  const end = useEffectEvent(onEnd);
  // La partida usa el azar: se crea en el navegador, y no al prerenderizar la página.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const game = definition.create();
    gameRef.current = game;
    // También se ejecuta al empezar a observar, y así dibuja el primer cuadro.
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(
        canvas.width / definition.width,
        0,
        0,
        canvas.height / definition.height,
        0,
        0,
      );
      game.draw(ctx);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      gameRef.current = null;
    };
  }, [definition, gameRef]);
  useEffect(() => {
    const game = gameRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!running || !game || !ctx) return;
    let reported = game.stats;
    let ended = game.over;
    let last: number | null = null; // el primer cuadro no cuenta el tiempo en pausa
    let frame = requestAnimationFrame(function tick(now) {
      game.update(last === null ? 0 : (now - last) / 1000);
      last = now;
      game.draw(ctx);
      if (game.stats !== reported) {
        reported = game.stats;
        report(reported);
      }
      if (game.over && !ended) {
        ended = true;
        end(game.stats);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [gameRef, running]);
  // Si el foco quedara en PAUSA o en REANUDAR, el espacio pulsaría ese botón.
  useEffect(() => {
    if (status === "playing") canvasRef.current?.focus({ preventScroll: true });
  }, [status]);
  useEffect(() => {
    const game = gameRef.current;
    if (!game || (status === "over" && !running)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key.toLowerCase() === "p" && (status === "playing" || status === "paused")) {
        if (!e.repeat) changeStatus(status === "paused" ? "playing" : "paused");
        return;
      }
      if (status === "paused") return;
      if (e.code === "Space" && e.target instanceof Element) {
        // El espacio acciona el botón o el enlace con foco. En los enlaces hay que hacerlo a mano.
        const control = e.target.closest<HTMLElement>("a, button");
        if (control instanceof HTMLAnchorElement) {
          e.preventDefault();
          if (!e.repeat) control.click();
        }
        if (control) return;
      }
      if (status === "ready") {
        if (e.code !== "Space") return;
        e.preventDefault();
        if (!e.repeat) changeStatus("playing");
        return;
      }
      if (SCROLL_KEYS.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      const control = definition.keys[e.code];
      if (control) game.press(control);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const control = definition.keys[e.code];
      if (control) game.release(control);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      for (const control of Object.values(definition.keys)) game.release(control);
    };
  }, [definition, gameRef, status, running]);
  // Al cambiar de ventana o de pestaña se pausa. Al volver, la partida sigue en pausa.
  useEffect(() => {
    if (status !== "playing") return;
    const pause = () => changeStatus("paused");
    const onVisibilityChange = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [status]);
  return (
    <>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        tabIndex={-1}
        role="img"
        aria-label={`Partida de ${title}`}
      />
      {status === "ready" && (
        <button
          type="button"
          className="crt-content game-start"
          onClick={() => onStatusChange("playing")}
        >
          <span className="game-start-title neon-yellow">
            <span className="for-keyboard">PULSA ESPACIO PARA EMPEZAR</span>
            <span className="for-touch">TOCA PARA EMPEZAR</span>
          </span>
          <span className="game-controls for-keyboard">{definition.help}</span>
        </button>
      )}
    </>
  );
}
// Solo se ven en pantallas táctiles. Al pausar, GameScreen suelta los que estén apretados.
export function GameTouchControls({
  definition,
  gameRef,
  status,
}: Pick<Props, "definition" | "gameRef" | "status">) {
  return (
    <div className="game-touch" onContextMenu={(e) => e.preventDefault()}>
      {definition.touch.map(({ control, symbol, label, wide, split }) => (
        <button
          key={control}
          type="button"
          className={`btn ${wide ? "magenta wide" : ""} ${split ? "split" : ""}`}
          tabIndex={-1}
          aria-label={label}
          onPointerDown={(e) => {
            e.preventDefault(); // el foco se queda en el juego
            if (e.button !== 0 || status !== "playing") return;
            // Con la captura, soltar el dedo fuera del botón también lo suelta.
            e.currentTarget.setPointerCapture(e.pointerId);
            gameRef.current?.press(control);
          }}
          onLostPointerCapture={() => gameRef.current?.release(control)}
        >
          {symbol}
        </button>
      ))}
    </div>
  );
}
