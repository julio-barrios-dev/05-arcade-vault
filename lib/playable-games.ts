import { CAIDA } from "@/lib/caida";
import type { GameDefinition } from "@/lib/game-engine";
import { ROCAS } from "@/lib/rocas";
// Juegos que se pueden jugar, por `id` del catálogo. Los que no están aquí son simulados.
export const PLAYABLE_GAMES: Partial<Record<string, GameDefinition>> = {
  rocas: ROCAS,
  caida: CAIDA,
};
