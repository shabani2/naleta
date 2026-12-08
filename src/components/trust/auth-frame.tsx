import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { BrandLogo } from "@/components/layout/brand-logo";
import { landingImages } from "@/components/editorial/landing-copy";
import styles from "./site-utility.module.css";

export function AuthFrame({ category, title, intro, children }: {
  category: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <main id="contenu" className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.authShell}>
          <div className={styles.authPanel}>
            <Link href="/" className="mb-7 inline-flex w-fit rounded-sm" aria-label="Naleta Story — accueil"><BrandLogo decorative /></Link>
            <p className={styles.kicker}>{category}</p>
            <h1 className={`${styles.title} ${styles.authTitle}`}>{title}</h1>
            <p className={styles.lede}>{intro}</p>
            <div className="mt-7">{children}</div>
            <Link className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold hover:underline" href="/">
              <ArrowLeft className="size-4" aria-hidden="true" /> Retour au site public
            </Link>
          </div>
          <div className={styles.authVisual}>
            <Image src={landingImages.hero} alt="" fill sizes="(min-width: 750px) 45vw, 100vw" className="object-cover" />
            <div className={styles.authVisualText}>
              <p><strong>Né à Goma</strong></p>
              <p>Des récits, des visages et des initiatives du Congo.</p>
              <p className="text-xs">Illustration générée par IA, inspirée de Goma.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
