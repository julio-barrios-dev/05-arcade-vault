import { Home } from "@/components/home";
import { getGames } from "@/lib/catalog";

export default async function HomePage() {
  return <Home games={await getGames()} />;
}
