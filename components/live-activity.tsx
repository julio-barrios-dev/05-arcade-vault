"use client";
import Link from "next/link";
import { RankingNotice } from "@/components/ranking-notice";
import { formatAgo, getRecentScores, getTopPlayers } from "@/lib/scores";
import { useRemote } from "@/lib/use-remote";
const RECENT_ROWS = 7;
const TOP_ROWS = 5;
/** Las dos listas de «Actividad en vivo», en el Inicio. */
export function LiveActivity() {
  return (
    <div className="activity-grid">
      <RecentScores />
      <TopPlayers />
    </div>
  );
}
function RecentScores() {
  const { remote, retry } = useRemote("recent", async () => ({
    scores: await getRecentScores(RECENT_ROWS),
    loadedAt: Date.now(),
  }));
  const { scores, loadedAt } =
    remote.status === "ready" ? remote.data : { scores: [], loadedAt: 0 };
  return (
    <div className="activity-card">
      <div className="ac-head">
        <h3 className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</h3>
      </div>
      {scores.length === 0 && (
        <RankingNotice
          state={remote.status === "ready" ? "no-activity" : remote.status}
          onRetry={retry}
        />
      )}
      <ul className="ticker">
        {scores.map((r, i) => (
          <li key={r.id} className="tick-row" style={{ animationDelay: `${i * 60}ms` }}>
            <span className={`tk-p neon-${r.color}`}>{r.name}</span>
            <span className="tk-mid">▸ {r.game}</span>
            <span className="tk-s">+{r.score.toLocaleString("es-ES")}</span>
            <span className="tk-t">{formatAgo(r.date, loadedAt)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
function TopPlayers() {
  const { remote, retry } = useRemote("top", () => getTopPlayers(TOP_ROWS));
  const players = remote.status === "ready" ? remote.data : [];
  return (
    <div className="activity-card">
      <div className="ac-head">
        <h3 className="ac-title pixel neon-magenta">▸ TOP JUGADORES</h3>
        <Link href="/salon" className="lb-link">
          VER SALÓN →
        </Link>
      </div>
      {players.length === 0 && (
        <RankingNotice
          state={remote.status === "ready" ? "no-activity" : remote.status}
          onRetry={retry}
        />
      )}
      <ol className="top-list">
        {players.map((p) => (
          <li key={p.name} className={"top-row" + (p.rank <= 3 ? ` top${p.rank}` : "")}>
            <span className="tp-rk">#{String(p.rank).padStart(2, "0")}</span>
            <span className="tp-p">{p.name}</span>
            <span className="tp-s">{p.score.toLocaleString("es-ES")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
