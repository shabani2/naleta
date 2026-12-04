"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }): React.JSX.Element {
  return <div role="alert" className="space-y-4"><h1 className="font-display text-2xl font-bold">Chargement indisponible</h1><p>Les propositions ne peuvent pas être chargées. Réessayez dans quelques instants.</p><Button onClick={reset}>Réessayer</Button></div>;
}
