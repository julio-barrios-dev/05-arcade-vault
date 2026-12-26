import { HallOfFame } from "@/components/hall-of-fame";
import { getGames } from "@/lib/catalog";

export default async function HallPage() {
  return <HallOfFame games={await getGames()} />;
}
