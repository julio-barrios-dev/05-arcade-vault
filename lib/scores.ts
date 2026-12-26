import { getSupabase } from "@/lib/supabase/client";

export type SaveResult =
  | { status: "saved" }
  | { status: "rejected" } // el puntaje no es válido para ese juego
  | { status: "too-many" } // demasiados puntajes en un minuto
  | { status: "error" };

const SAVE_TIMEOUT = 15_000;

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
      .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT));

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
  rank: number;
  name: string;
  score: number;
  date: string; // "DD/MM/2026"
};

const PLAYERS = [
  "PX_KAI", "NEONFOX", "Z3R0COOL", "M00NRYU", "VAULT_07", "GLITCHA",
  "ATARI_KID", "CYBER_LU", "MAGENTA88", "SCANLINE", "BIT_LORD", "ARKADYA",
  "DROID_X", "RGB_QUEEN", "PIXEL_DAD", "RETROVIRA", "VECTORX", "JOY_STK",
];

export function seededScores(seed: number, count = 12): ScoreRow[] {
  let s = seed;
  const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const used = new Set<string>();
  const rows: ScoreRow[] = [];
  for (let i = 0; i < count; i++) {
    let name: string;
    do {
      name = PLAYERS[Math.floor(rand() * PLAYERS.length)];
    } while (used.has(name) && used.size < PLAYERS.length);
    used.add(name);
    const base = Math.floor(50000 + rand() * 250000);
    const score = base - i * Math.floor(2000 + rand() * 4000);
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
    const mon = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    rows.push({ rank: i + 1, name, score: Math.max(score, 1000), date: `${day}/${mon}/2026` });
  }
  return rows.sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i + 1 }));
}
