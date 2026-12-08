import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/session";
import { LoginForm } from "./login-form";
import { AuthFrame } from "@/components/trust/auth-frame";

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
    <AuthFrame category="Espace équipe" title="Connexion" intro="Accédez à l’espace de rédaction de Naleta Story avec votre compte interne.">
      {params.erreur && (
        <p className="mb-4 rounded-md border p-3 text-sm" role="alert">
          Accès refusé : connectez-vous avec un compte autorisé.
        </p>
      )}
      <LoginForm next={next} />
    </AuthFrame>
  );
}
