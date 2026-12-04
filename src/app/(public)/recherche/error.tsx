"use client";
import { Button } from "@/components/ui/button";
export default function SearchError({ reset }: { reset: () => void }): React.JSX.Element {
  return <section role="alert" className="mx-auto w-full max-w-[1280px] space-y-4 px-4 py-12 md:px-6"><h1 className="font-display text-3xl font-bold">Recherche indisponible</h1><p>Les résultats ne peuvent pas être chargés. Réessayez dans quelques instants.</p><Button onClick={reset}>Relancer la recherche</Button></section>;
}
