import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameDetail } from "@/components/game-detail";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map(({ id }) => ({ id }));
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
  const game = getGame(id);
  if (!game) notFound();

  return <GameDetail game={game} />;
}
