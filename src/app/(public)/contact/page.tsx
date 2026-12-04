import type { Metadata } from "next";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSiteIdentity } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contacter l'équipe de Naleta Story.",
};

export default async function ContactPage(): Promise<React.JSX.Element> {
  const site = await getSiteIdentity();
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Contact</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
        Une question, un signalement, une proposition de partenariat : écrivez à l’équipe.
      </p>
      <div className="mt-8 max-w-2xl">
        {site.contactEmail ? (
          <div className="rounded-xl border bg-card p-6">
            <p className="font-display text-lg font-semibold">Email de la rédaction</p>
            <p className="mt-2">
              <a
                href={`mailto:${site.contactEmail}`}
                className="text-lg font-medium text-primary hover:underline"
              >
                {site.contactEmail}
              </a>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Réponse sous quelques jours ouvrés. Aucun formulaire automatique : votre message
              arrive directement à l’équipe.
            </p>
          </div>
        ) : (
          <Alert>
            <AlertTitle>Coordonnées en cours de validation</AlertTitle>
            <AlertDescription>
              L’adresse de contact officielle n’est pas encore configurée. Revenez bientôt :
              aucun formulaire factice ne remplace un vrai moyen de joindre l’équipe.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
