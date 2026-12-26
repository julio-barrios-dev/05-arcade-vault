import { notFound } from "next/navigation";
import { GameDetail } from "@/components/game-detail";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map(({ id }) => ({ id }));
}

export default async function GamePage({ params }: PageProps<"/juegos/[id]">) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  return <GameDetail game={game} />;
}
