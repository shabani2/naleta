import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

import { landingImages } from "@/components/editorial/landing-copy";
import styles from "@/components/trust/site-utility.module.css";
import { Button } from "@/components/ui/button";

export default function NotFound(): React.JSX.Element {
  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <section className={styles.missing} aria-labelledby="not-found">
          <div className={styles.missingCopy}>
            <p className={styles.kicker}>404 · Naleta Story</p>
            <h1 id="not-found" className={styles.title}>Page introuvable</h1>
            <p className={styles.lede}>Le lien a peut-être changé ou le contenu n’est plus disponible. Reprenez votre lecture sur Naleta.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button variant="accent" asChild>
                <Link href="/"><ArrowLeft className="size-4" aria-hidden="true" />Retour à l’accueil</Link>
              </Button>
              <Button variant="outline" asChild className="border-white/55 bg-transparent text-white hover:bg-white hover:text-night">
                <Link href="/histoires"><BookOpen className="size-4" aria-hidden="true" />Toutes les histoires</Link>
              </Button>
            </div>
          </div>
          <div className={styles.authVisual}>
            <Image src={landingImages.invitation} alt="" fill sizes="(min-width: 750px) 45vw, 100vw" className="object-cover" />
          </div>
        </section>
      </div>
    </div>
  );
}
