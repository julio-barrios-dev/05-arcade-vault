type Props = {
  state: "loading" | "error" | "empty" | "no-activity" | "simulated";
  onRetry: () => void;
};
const MESSAGES = {
  loading: "CARGANDO…",
  error: "NO PUDIMOS CARGAR LAS PUNTUACIONES.",
  empty: "TODAVÍA NO HAY PUNTUACIONES. ESTRENA LA TABLA.",
  "no-activity": "TODAVÍA NO HAY PUNTUACIONES.",
  simulated: "ESTE JUEGO TODAVÍA NO GUARDA PUNTUACIONES.",
};
/** Lo que se ve en lugar de un ranking cuando no hay puntajes para mostrar. */
export function RankingNotice({ state, onRetry }: Props) {
  return (
    <div role="status" className={"rank-notice" + (state === "error" ? " failed" : "")}>
      <p>{MESSAGES[state]}</p>
      {state === "error" && (
        <button type="button" className="btn" onClick={onRetry}>
          REINTENTAR
        </button>
      )}
    </div>
  );
}
