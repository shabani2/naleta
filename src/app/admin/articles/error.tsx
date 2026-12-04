"use client";

import { useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function AdminArticlesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="space-y-4 rounded-xl border bg-card p-8 text-center" role="alert">
      <h1 className="font-display text-2xl font-bold">Liste indisponible</h1>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
        Les articles n’ont pas pu se charger. Vérifiez la connexion à la base puis réessayez.
      </p>
      <div className="flex justify-center gap-3">
        <Button onClick={() => reset()}>Réessayer</Button>
        <Button variant="outline" asChild>
          <Link href="/admin">Tableau de bord</Link>
        </Button>
      </div>
    </div>
  );
}
