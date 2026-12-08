import Link from "next/link";
import { FileText, ShieldCheck } from "lucide-react";

import styles from "./site-utility.module.css";

const documents = {
  legal: {
    title: "Mentions légales", href: "/mentions-legales", Icon: FileText,
    intro: "Les informations relatives à l’édition et à l’utilisation du site Naleta Story.",
    pending: "Les mentions légales attendent la validation du responsable du site.",
  },
  privacy: {
    title: "Politique de confidentialité", href: "/confidentialite", Icon: ShieldCheck,
    intro: "Les informations relatives aux données personnelles et à vos échanges avec Naleta Story.",
    pending: "La politique de confidentialité attend la validation du responsable du site.",
  },
} as const;

export function TrustDocument({ kind, approved, text }: {
  kind: keyof typeof documents; approved: boolean; text: string;
}) {
  const doc = documents[kind];
  const Icon = doc.Icon;
  return (
    <div className={styles.page} lang="fr">
      <div className={styles.inner}>
        <header className={styles.documentHeading}>
          <p className={styles.kicker}>Informations du site</p>
          <h1 className={styles.title}>{doc.title}</h1>
          <p className={styles.lede}>{doc.intro}</p>
        </header>
        <div className={styles.document}>
          <nav className={styles.trustNav} aria-label="Informations légales et contact">
            <p className={styles.trustNavName}>Lisibilité et transparence</p>
            <ul>
              <li><Link aria-current={kind === "legal" ? "page" : undefined} href={documents.legal.href}>Mentions légales</Link></li>
              <li><Link aria-current={kind === "privacy" ? "page" : undefined} href={documents.privacy.href}>Confidentialité</Link></li>
              <li><Link href="/contact">Contacter la rédaction</Link></li>
            </ul>
          </nav>
          <article className={styles.documentBody} aria-labelledby="trust-body-heading">
            <Icon className="mb-3 size-7" aria-hidden="true" />
            <h2 id="trust-body-heading">{kind === "privacy" ? "Vos données" : "Le site Naleta Story"}</h2>
            {approved && text.trim() ? <p className={styles.documentText}>{text}</p> : <p className={styles.pending}>{doc.pending}</p>}
          </article>
        </div>
      </div>
    </div>
  );
}
