import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife } from "next/cache";
import type { Category, Game, GameColor } from "@/lib/games";
import type { Database } from "@/lib/supabase/database.types";
// `best` y `plays` no están en la tabla: salen de `Game` cuando las páginas usen este catálogo.
type CatalogGame = Omit<Game, "best" | "plays"> & { playable: boolean };
/** Catálogo completo, ordenado por `sort_order`. Si no se puede leer, lanza un error. */
export async function getGames(): Promise<CatalogGame[]> {
  "use cache";
  cacheLife("hours");
  // Next reemplaza estas expresiones al compilar: hay que escribirlas completas.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !key && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ].filter(Boolean);
    throw new Error(`Catálogo: falta configurar ${missing.join(" y ")}.`);
  }
  // El catálogo es público: se lee sin cookies ni sesión.
  const supabase = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await supabase
    .from("games")
    .select("id, title, short, long, cat, cover, color, playable")
    .order("sort_order");
  // Los errores no se guardan en la caché: el próximo pedido vuelve a intentar.
  if (error) throw new Error(`Catálogo: Supabase no respondió bien. ${error.message}`);
  if (data.length === 0) throw new Error("Catálogo: la tabla games está vacía.");
  // La tabla valida `cat` y `color` con un check, pero los tipos generados solo dicen `string`.
  return data.map((game) => ({
    ...game,
    cat: game.cat as Category,
    color: game.color as GameColor,
  }));
}
export async function getGame(id: string): Promise<CatalogGame | undefined> {
  const games = await getGames();
  return games.find((game) => game.id === id);
}
