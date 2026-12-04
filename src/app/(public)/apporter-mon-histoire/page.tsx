import { randomUUID } from "node:crypto";
import type { Metadata } from "next";

import { ContributionForm } from "./contribution-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apporter mon histoire",
  description:
    "Proposez une histoire à Naleta Story : racontez votre parcours ou celui d'une personne qui fait avancer la RDC.",
};

export default function ApporterMonHistoirePage(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
        Apporter mon histoire
      </h1>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground md:text-base">
        <p>Racontez votre parcours ou proposez celui d’une personne qui fait avancer la RDC.</p>
        <p>L’équipe vérifie les faits, les droits et les autorisations avant toute publication.</p>
        <p>Vos coordonnées restent privées. Les champs marqués d’un astérisque sont obligatoires.</p>
      </div>

      <div className="mt-8">
        <ContributionForm idempotencyKey={randomUUID()} />
      </div>
    </div>
  );
}
