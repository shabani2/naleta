import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Users } from "lucide-react";
import { InstitutionalIntro } from "@/components/layout/institutional-intro";
import { Button } from "@/components/ui/button";
import { getEditorialTeamPresentation, getPublicEditorialTeam } from "@/lib/editorial-team";
import { getEnv } from "@/lib/env";
import styles from "@/components/layout/participation-editorial.module.css";

export function generateMetadata(): Metadata {
  return {
    title: "Notre équipe",
    description: "Découvrez les personnes qui font vivre la rédaction de Naleta Story.",
    ...(getPublicEditorialTeam().length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function EquipePage() {
  const { members, isPreview } = getEditorialTeamPresentation(getEnv().APP_ENV);
  return (
    <div className={styles.page}><div className={`${styles.shell} space-y-12 md:space-y-16`}>
      <InstitutionalIntro current="/equipe" title="Notre équipe" intro="À Goma et au-delà, Naleta met en relation les voix du terrain, les métiers de la rédaction et un public congolais et international." illustration={{ src: "/institutionnel/redaction.webp", alt: "Illustration d’une réunion éditoriale dans une rédaction à Goma" }} />
      <section aria-labelledby="redaction">
        <h2 id="redaction" className={`${styles.rule} text-3xl font-bold sm:text-4xl`}>Les personnes derrière Naleta</h2>
        {isPreview && <p className={`${styles.note} mt-4 max-w-2xl bg-white/65 px-4 py-3 text-sm text-muted-foreground`}><strong>Aperçu de l’équipe :</strong> ces profils et portraits illustrent la présentation. Ils ne représentent pas les membres réels de Naleta.</p>}
        {members.length > 0
          ? <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{members.map((member) => (
              <li key={member.id} className={`overflow-hidden rounded-xl ${styles.panel} ${styles.card}`}>
                {member.photo ? <div className="relative aspect-[4/3] bg-muted">
                  <Image src={member.photo} alt="" fill sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </div> : null}
                <div className="p-6">
                  <h3 className="font-display text-xl font-bold">{member.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-primary">{member.role}</p>
                  {member.location && <p className="mt-2 text-sm text-muted-foreground">{member.location}</p>}
                  {member.bio && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{member.bio}</p>}
                </div>
              </li>
            ))}</ul>
          : <div className="mt-5 flex items-start gap-4 rounded-xl border bg-card p-6">
              <Users className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
              <p className="max-w-xl leading-relaxed text-muted-foreground">Les présentations des membres sont en préparation. Pour une question ou une idée de collaboration, passez par la page de contact.</p>
            </div>}
      </section>
      <Button asChild><Link href="/contact">Contactez-nous</Link></Button>
    </div></div>
  );
}
