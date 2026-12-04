import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-24 text-center md:px-6">
      <p className="font-display text-6xl font-bold text-muted-foreground" aria-hidden>
        404
      </p>
      <h1 className="font-display mt-4 text-3xl font-bold tracking-tight">
        Page introuvable
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground md:text-base">
        Cette histoire n’existe pas ou a été retirée. Retournez à l’accueil ou explorez les
        récits publiés.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href="/">Retour à l’accueil</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/histoires">Toutes les histoires</Link>
        </Button>
      </div>
    </div>
  );
}
