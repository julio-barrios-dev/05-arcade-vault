import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
// `undefined`: todavía no se intentó crear. `null`: falta configuración.
let client: SupabaseClient<Database> | null | undefined;
// Solo se llama en el navegador. Devuelve `null` si falta alguna variable.
export function getSupabase(): SupabaseClient<Database> | null {
  if (client !== undefined) return client;
  // Next reemplaza estas expresiones al compilar: hay que escribirlas completas.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !key && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ].filter(Boolean);
    console.error(`Supabase: falta configurar ${missing.join(" y ")}.`);
    client = null;
    return client;
  }
  client = createBrowserClient<Database>(url, key);
  return client;
}
