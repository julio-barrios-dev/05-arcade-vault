import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { getGame, getGames } from "@/lib/catalog";

export async function generateStaticParams() {
  const games = await getGames();
  return games.map(({ id }) => ({ id }));
}

export default function PlayPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  // Igual que en el Detalle: `params` se lee dentro de <Suspense>.
  return (
    <Suspense>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
