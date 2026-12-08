import type { Metadata } from "next";
import Link from "next/link";
import { InstitutionalIntro } from "@/components/layout/institutional-intro";
import { Button } from "@/components/ui/button";
import { getSiteIdentity } from "@/lib/site";
import styles from "@/components/layout/participation-editorial.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return { title: "À propos", description: site.description };
}

const method = [
  { title: "Écouter", text: "Les lecteurs peuvent nous signaler une initiative ou proposer leur propre récit. Nous cherchons à comprendre ce qui se passe, où et pour qui." },
  { title: "Vérifier", text: "La rédaction examine les faits et demande des précisions si nécessaire. Une proposition reçue n’est pas une promesse de publication." },
  { title: "Raconter", text: "Nous choisissons le format qui sert le mieux l’histoire : un récit, un portrait ou une vidéo." },
];

export default async function AProposPage() {
  const site = await getSiteIdentity();
  return (
    <div className={styles.page}><div className={`${styles.shell} space-y-12 md:space-y-16`}>
      <InstitutionalIntro current="/a-propos" title={"À propos de " + site.name} intro="À partir de Goma, nous racontons la République démocratique du Congo et faisons voyager ses histoires jusqu’à la diaspora et au-delà." illustration={{ src: "/accueil/goma.webp", alt: "Illustration générée par IA, inspirée de Goma et du lac Kivu" }}>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="accent"><Link href="/histoires">Lire les histoires</Link></Button>
          <Link className="inline-flex min-h-11 items-center rounded-md border border-white/40 px-4 text-sm font-medium hover:bg-white/10" href="/equipe">Découvrir l’équipe</Link>
        </div>
      </InstitutionalIntro>
      <section aria-labelledby="mission" className="grid scroll-mt-24 gap-5 lg:grid-cols-[minmax(200px,1fr)_2fr]">
        <h2 id="mission" className={`${styles.rule} text-3xl font-bold sm:text-4xl`}>Notre mission</h2>
        <div><p className="leading-relaxed text-muted-foreground">{site.mission}</p>
        <p className="mt-3 leading-relaxed text-muted-foreground">Notre point de départ est Goma, pas notre horizon. Nous voulons faire entendre les voix de toutes les provinces et donner aux lecteurs, au Congo comme ailleurs, des récits pour mieux comprendre le pays.</p></div>
      </section>
      <section aria-labelledby="methode" className={`${styles.panel} rounded-2xl p-5 md:p-8`}>
        <h2 id="methode" className={`${styles.rule} scroll-mt-24 text-3xl font-bold sm:text-4xl`}>Comment naît un récit</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {method.map((step, i) => (
            <li key={step.title} className={`rounded-xl p-6 ${styles.panel} ${styles.card}`}>
              <span className="text-sm font-semibold text-primary">0{i + 1}</span>
              <h3 className="mt-2 font-display text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="valeurs">
        <h2 id="valeurs" className={`${styles.rule} text-3xl font-bold sm:text-4xl`}>Nos valeurs</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {site.values.map((item) => <div key={item.title} className="border-t pt-4">
            <dt className="font-semibold">{item.title}</dt><dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
          </div>)}
        </dl>
      </section>
      <section aria-label="Contribuer à Naleta" className={`${styles.callout} flex flex-wrap items-center justify-between gap-4 rounded-xl p-6 md:p-8`}>
        <p className="font-display text-xl font-semibold">Une histoire mérite d’être racontée ?</p>
        <Button asChild><Link href="/apporter-mon-histoire">Apporter mon histoire</Link></Button>
      </section>
    </div></div>
  );
}
