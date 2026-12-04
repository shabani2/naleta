"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <html lang="fr">
      <body>
        <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 text-center">
          <h1 className="font-display text-3xl font-bold">Un problème est survenu</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            La page n’a pas pu s’afficher. Réessayez ou retournez à l’accueil.
          </p>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => reset()}>Réessayer</Button>
            <Button variant="outline" asChild>
              <Link href="/">Accueil</Link>
            </Button>
          </div>
          {error.digest && (
            <p className="mt-4 text-xs text-muted-foreground">Référence : {error.digest}</p>
          )}
        </div>
      </body>
    </html>
  );
}
