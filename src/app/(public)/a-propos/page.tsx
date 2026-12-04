import type { Metadata } from "next";

import { getSiteIdentity } from "@/lib/site";
import { BrandBanner } from "@/components/layout/brand-banner";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return {
    title: "À propos",
    description: `${site.name} : ${site.tagline}. ${site.mission}`,
  };
}

export default async function AProposPage(): Promise<React.JSX.Element> {
  const site = await getSiteIdentity();
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
      <BrandBanner eager className="mb-10" />
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">À propos</p>
      <h1 className="font-display mt-2 max-w-3xl text-3xl font-bold leading-tight tracking-tight md:text-5xl">
        {site.tagline}
      </h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">
        {site.mission}
      </p>

      <section aria-label="Nos valeurs" className="mt-12">
        <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">Nos valeurs</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {site.values.map((value) => (
            <div key={value.title} className="rounded-xl border bg-card p-6">
              <p className="font-display text-lg font-semibold">{value.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{value.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Ce que nous faisons" className="mt-12 max-w-3xl">
        <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          Une bibliothèque vivante d’histoires
        </h2>
        <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
          <p>
            Naleta Story rassemble des portraits, des récits d’innovation et des histoires du
            quotidien en République démocratique du Congo. Chaque contenu publié est vérifié par
            l’équipe de rédaction avant diffusion.
          </p>
          <p>
            Lisez les récits, partagez-les et proposez votre histoire depuis le formulaire de contribution.
          </p>
        </div>
      </section>
    </div>
  );
}
