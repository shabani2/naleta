import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import styles from "@/components/layout/institutional-intro.module.css";
import { publicCopy, type Language } from "@/features/i18n/language";
import { getEditorialTeamPresentation } from "@/lib/editorial-team";
import { getEnv } from "@/lib/env";

const teamCopy = {
  fr: { intro: "Rencontrez les personnes qui font vivre la rédaction de Naleta Story.", more: "Voir toute l’équipe", preview: "Aperçu : ces profils et portraits ne représentent pas les membres réels de Naleta.", empty: "Les présentations de l’équipe sont en préparation." },
  en: { intro: "Meet the people behind the stories at Naleta Story.", more: "Meet the whole team", preview: "Preview: these profiles and portraits do not depict Naleta’s actual team members.", empty: "Team profiles are being prepared." },
  sw: { intro: "Kutana na watu wanaoandaa hadithi za Naleta Story.", more: "Tazama timu nzima", preview: "Huu ni mfano: wasifu na picha hizi si za wanachama halisi wa Naleta.", empty: "Wasifu wa timu unaandaliwa." },
} as const;

export function HomeEditorialTeam({ language }: { language: Language }) {
  const { members, isPreview } = getEditorialTeamPresentation(getEnv().APP_ENV);
  const copy = teamCopy[language];

  return (
    <section aria-labelledby="home-editorial-team" className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 id="home-editorial-team" className="font-display text-2xl font-bold tracking-tight md:text-3xl">{publicCopy[language].team}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{copy.intro}</p>
        </div>
        <Button variant="outline" asChild><Link href="/equipe">{copy.more}</Link></Button>
      </div>
      {isPreview && <p className="mt-4 text-sm text-muted-foreground">{copy.preview}</p>}
      {members.length > 0 ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-3">
          {members.slice(0, 3).map((member) => (
            <li key={member.id} className={`overflow-hidden rounded-xl border bg-card ${styles.card}`}>
              {member.photo && (
                <div className="relative aspect-[16/10] bg-muted">
                  <Image src={member.photo} alt="" fill sizes="(min-width: 1280px) 400px, (min-width: 640px) 33vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="p-5">
                <h3 className="font-display text-xl font-bold">{member.name}</h3>
                <p className="mt-1 text-sm font-semibold text-primary">{member.role}</p>
                {member.location && <p className="mt-2 text-sm text-muted-foreground">{member.location}</p>}
                {member.bio && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{member.bio}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-5 rounded-xl border bg-card p-5 text-muted-foreground">{copy.empty}</p>}
    </section>
  );
}
