import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "./login-form";
import { BrandLogo } from "@/components/layout/brand-logo";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connexion à l'espace de rédaction de Naleta Story.",
  robots: { index: false, follow: false },
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erreur?: string }>;
}): Promise<React.JSX.Element> {
  const user = await getSessionUser().catch(() => null);
  if (user) redirect("/admin");
  const params = await searchParams;
  const next = params.next && params.next.startsWith("/") ? params.next : "/admin";

  return (
    <main id="contenu" className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader>
          <Link href="/" className="mb-4 w-fit" aria-label="Naleta Story — accueil">
            <BrandLogo decorative />
          </Link>
          <CardTitle className="font-display text-2xl">Espace de rédaction</CardTitle>
          <CardDescription>
            Connectez-vous avec votre compte d’équipe pour écrire et valider les histoires.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {params.erreur && (
            <p className="mb-4 rounded-md border p-3 text-sm" role="alert">
              Accès refusé : connectez-vous avec un compte autorisé.
            </p>
          )}
          <LoginForm next={next} />
          <p className="mt-6 text-center text-sm">
            <Link href="/" className="text-primary hover:underline">
              Retour au site public
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
