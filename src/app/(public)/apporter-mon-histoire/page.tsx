import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, LockKeyhole } from "lucide-react";

import styles from "@/components/layout/participation-editorial.module.css";
import { ContributionForm } from "./contribution-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apporter mon histoire",
  description:
    "Proposez une histoire à Naleta Story : racontez votre parcours ou celui d'une personne qui fait avancer la RDC.",
};

export default function ApporterMonHistoirePage(): React.JSX.Element {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={`${styles.hero} rounded-2xl px-6 py-9 sm:p-10 lg:p-12`}>
          <p className={styles.kicker}>À vous la parole</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Apporter mon histoire
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#f6e9d5] sm:text-lg">
            Une initiative dans votre quartier, un métier que vous transmettez, un parcours qui mérite d’être connu : commencez par nous raconter ce qui s’est passé.
          </p>
        </header>
        <div className={styles.formLayout}>
          <aside aria-labelledby="avant-envoi" className={`${styles.panel} ${styles.formAside} rounded-xl p-5 sm:p-6`}>
            <h2 id="avant-envoi" className={`${styles.rule} text-2xl font-bold`}>Avant d’envoyer</h2>
            <div className="mt-5 flex items-start gap-3">
              <BookOpen className="mt-1 size-5 shrink-0 text-[#a74a09]" aria-hidden="true" />
              <p className="text-sm leading-relaxed">Situez le récit : un lieu, une période et un détail concret aident la rédaction à comprendre votre proposition.</p>
            </div>
            <div className="mt-4 flex items-start gap-3">
              <LockKeyhole className="mt-1 size-5 shrink-0 text-[#a74a09]" aria-hidden="true" />
              <div className="space-y-3 text-sm leading-relaxed">
                <p>Vos coordonnées restent privées. L’équipe examine chaque proposition avant toute publication.</p>
                <Link className="inline-block py-1 font-semibold underline underline-offset-4" href="/confidentialite">Lire la politique de confidentialité</Link>
              </div>
            </div>
          </aside>
          <div className={styles.formMain}>
            <ContributionForm idempotencyKey={randomUUID()} />
          </div>
        </div>
      </div>
    </div>
  );
}
