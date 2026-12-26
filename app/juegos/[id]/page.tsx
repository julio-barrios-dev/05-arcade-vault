import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameDetail } from "@/components/game-detail";
import { getGame, getGames } from "@/lib/catalog";

export async function generateStaticParams() {
  const games = await getGames();
  return games.map(({ id }) => ({ id }));
}

export default function GamePage({ params }: PageProps<"/juegos/[id]">) {
  // `params` es propio de cada URL: se lee dentro de <Suspense> para que la
  // navegación pueda ser instantánea (`partialPrefetching`).
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: Pick<PageProps<"/juegos/[id]">, "params">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return <GameDetail game={game} />;
}
