import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Users } from "lucide-react";
import { InstitutionalIntro } from "@/components/layout/institutional-intro";
import { Button } from "@/components/ui/button";
import { getPublicEditorialTeam } from "@/lib/editorial-team";

export function generateMetadata(): Metadata {
  return {
    title: "Notre équipe",
    description: "Découvrez les personnes qui font vivre la rédaction de Naleta Story.",
    ...(getPublicEditorialTeam().length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function EquipePage() {
  const members = getPublicEditorialTeam();
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-10 px-4 py-8 md:px-6 md:py-12">
      <InstitutionalIntro current="/equipe" title="Notre équipe" intro="Derrière les récits, il y a le travail de celles et ceux qui recueillent, vérifient et mettent en forme les histoires de Naleta." />
      <section aria-labelledby="redaction">
        <h2 id="redaction" className="font-display text-2xl font-bold sm:text-3xl">Les personnes derrière Naleta</h2>
        {members.length > 0
          ? <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{members.map((member) => (
              <li key={member.id} className="overflow-hidden rounded-xl border bg-card">
                {member.photo ? <div className="relative aspect-[4/3] bg-muted">
                  <Image src={member.photo} alt="" fill sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </div> : null}
                <div className="p-6">
                  <h3 className="font-display text-xl font-bold">{member.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-primary">{member.role}</p>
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
    </div>
  );
}
