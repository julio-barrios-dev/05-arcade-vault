import type { GameColor } from "@/lib/games";
import { getSupabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type SaveResult =
  | { status: "saved" }
  | { status: "rejected" } // el puntaje no es válido para ese juego
  | { status: "too-many" } // demasiados puntajes en un minuto
  | { status: "error" };

const TIMEOUT = 15_000; // de cada pedido, en milisegundos

/** Identifica una partida terminada: reintentar con el mismo id no duplica el puntaje. */
export function newScoreId(): string {
  // `crypto.randomUUID` no existe al abrir el sitio por HTTP desde un teléfono.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // versión 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variante
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** Guarda el puntaje a nombre de la cuenta con sesión iniciada. */
export async function saveScore(input: { id: string; gameId: string; score: number }): Promise<SaveResult> {
  try {
    const supabase = getSupabase();
    if (!supabase) return { status: "error" };

    const { error } = await supabase
      .from("scores")
      .insert({ id: input.id, game_id: input.gameId, score: input.score })
      .abortSignal(AbortSignal.timeout(TIMEOUT));

    if (!error) return { status: "saved" };
    switch (error.code) {
      case "23505": // el id ya existe: un envío anterior llegó, pero se perdió su respuesta
        return { status: "saved" };
      case "AV001":
        return { status: "rejected" };
      case "AV002":
        return { status: "too-many" };
      default:
        return { status: "error" };
    }
  } catch {
    return { status: "error" };
  }
}

export type ScoreRow = {
  id: string;
  rank: number;
  name: string;
  score: number;
  date: string; // ISO 8601
};

export type GameStats = { best: number | null; plays: number };

export type RecentScore = {
  id: string;
  name: string;
  game: string; // título del juego
  color: GameColor;
  score: number;
  date: string; // ISO 8601
};

export type TopPlayer = { rank: number; name: string; score: number };

const RANKED_COLUMNS = "id, rank, username, score, created_at";

// Las lecturas lanzan un error si fallan: `useRemote` lo convierte en un estado.
function connect() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Puntajes: falta configurar Supabase.");
  return { supabase, signal: AbortSignal.timeout(TIMEOUT) };
}

// En una vista, los tipos generados marcan todas las columnas como opcionales.
type RankedRow = Database["public"]["Views"]["ranked_scores"]["Row"];

function toScoreRow(row: Pick<RankedRow, "id" | "rank" | "username" | "score" | "created_at">): ScoreRow {
  return {
    id: row.id!,
    rank: row.rank!,
    name: row.username!,
    score: row.score!,
    date: row.created_at!,
  };
}

/** Los primeros puestos de un juego. */
export async function getRanking(gameId: string, limit: number): Promise<ScoreRow[]> {
  const { supabase, signal } = connect();
  const { data, error } = await supabase
    .from("ranked_scores")
    .select(RANKED_COLUMNS)
    .eq("game_id", gameId)
    .order("rank")
    .limit(limit)
    .abortSignal(signal);
  if (error) throw error;
  return data.map(toScoreRow);
}

/** La mejor marca de un jugador en un juego, con su puesto real. */
export async function getPlayerBest(gameId: string, playerId: string): Promise<ScoreRow | null> {
  const { supabase, signal } = connect();
  const { data, error } = await supabase
    .from("ranked_scores")
    .select(RANKED_COLUMNS)
    .eq("game_id", gameId)
    .eq("player_id", playerId)
    .order("rank")
    .limit(1)
    .abortSignal(signal);
  if (error) throw error;
  return data.length > 0 ? toScoreRow(data[0]) : null;
}

/** Récord y partidas de todos los juegos, por id. */
export async function getGameStats(): Promise<Map<string, GameStats>> {
  const { supabase, signal } = connect();
  const { data, error } = await supabase
    .from("game_stats")
    .select("game_id, best, plays")
    .abortSignal(signal);
  if (error) throw error;
  return new Map(data.map((row) => [row.game_id!, { best: row.best, plays: row.plays! }]));
}

/** Las últimas puntuaciones guardadas, de cualquier juego. */
export async function getRecentScores(limit: number): Promise<RecentScore[]> {
  const { supabase, signal } = connect();
  const { data, error } = await supabase
    .from("scores")
    .select("id, score, created_at, games (title, color), profiles (username)")
    .order("created_at", { ascending: false })
    .limit(limit)
    .abortSignal(signal);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    name: row.profiles.username,
    game: row.games.title,
    color: row.games.color as GameColor, // la tabla lo valida con un check
    score: row.score,
    date: row.created_at,
  }));
}

/** Los jugadores con mayor suma de sus mejores marcas en cada juego. */
export async function getTopPlayers(limit: number): Promise<TopPlayer[]> {
  const { supabase, signal } = connect();
  const { data, error } = await supabase
    .from("top_players")
    .select("rank, username, score")
    .order("rank")
    .limit(limit)
    .abortSignal(signal);
  if (error) throw error;
  return data.map((row) => ({ rank: row.rank!, name: row.username!, score: row.score! }));
}

/** Tiempo transcurrido, p. ej. "hace 2 min", "hace 3 h" o "hace 5 d". */
export function formatAgo(iso: string, now: number): string {
  // El reloj de quien mira puede estar atrasado respecto del servidor.
  const minutes = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `hace ${hours} h` : `hace ${Math.floor(hours / 24)} d`;
}

/** Fecha corta en la zona horaria de quien mira, p. ej. "26/12/2026". */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}
