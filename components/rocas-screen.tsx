"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import type { PlayerStatus } from "@/components/game-player";
import {
  createRocas,
  ROCAS_HEIGHT,
  ROCAS_WIDTH,
  type RocasGame,
  type RocasInput,
  type RocasStats,
} from "@/lib/rocas";
const MAX_PIXEL_RATIO = 2;
const HELD_KEYS: Record<string, keyof RocasInput> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
};
// Teclas que desplazan la página si no se cancela su acción.
const SCROLL_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);
type Props = {
  status: PlayerStatus;
  running: boolean; // en juego, o mostrando la última explosión
  onStatusChange: (status: PlayerStatus) => void;
  onStats: (stats: RocasStats) => void; // solo cuando cambia algún valor
};
// Cada montaje es una partida: para reiniciar, se cambia la `key`.
export function RocasScreen({ status, running, onStatusChange, onStats }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RocasGame>(null);
  const changeStatus = useEffectEvent(onStatusChange);
  const report = useEffectEvent(onStats);
  // La partida usa el azar: se crea en el navegador, y no al prerenderizar la página.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const game = createRocas();
    gameRef.current = game;
    // También se ejecuta al empezar a observar, y así dibuja el primer cuadro.
    const observer = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(canvas.width / ROCAS_WIDTH, 0, 0, canvas.height / ROCAS_HEIGHT, 0, 0);
      game.draw(ctx);
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      gameRef.current = null;
    };
  }, []);
  useEffect(() => {
    const game = gameRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!running || !game || !ctx) return;
    let reported = game.stats;
    let last: number | null = null; // el primer cuadro no cuenta el tiempo en pausa
    let frame = requestAnimationFrame(function tick(now) {
      game.update(last === null ? 0 : (now - last) / 1000);
      last = now;
      game.draw(ctx);
      if (game.stats !== reported) {
        reported = game.stats;
        report(reported);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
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
      if (e.code === "Space") game.fire();
      const control = HELD_KEYS[e.code];
      if (control) game.input[control] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const control = HELD_KEYS[e.code];
      if (control) game.input[control] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      Object.assign(game.input, { left: false, right: false, thrust: false });
    };
  }, [status, running]);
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
        className="rocas-canvas"
        tabIndex={-1}
        role="img"
        aria-label="Partida de ROCAS"
      />
      {status === "ready" && (
        <button
          type="button"
          className="crt-content rocas-start"
          onClick={() => onStatusChange("playing")}
        >
          <span className="rocas-start-title neon-yellow">
            <span className="for-keyboard">PULSA ESPACIO PARA EMPEZAR</span>
            <span className="for-touch">TOCA PARA EMPEZAR</span>
          </span>
          <span className="rocas-controls for-keyboard">
            ← → GIRAR · ↑ PROPULSAR · ESPACIO DISPARAR · P PAUSA
          </span>
        </button>
      )}
    </>
  );
}
