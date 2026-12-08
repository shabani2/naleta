import { ArrowRight, BookOpen, Clapperboard, UsersRound } from "lucide-react";
import Link from "next/link";

import type { ArticleCardItem } from "@/features/articles/service";
import type { PortraitCardItem } from "@/features/portraits/service";
import type { VideoCardItem } from "@/features/videos/service";
import type { Language } from "@/features/i18n/language";
import styles from "./landing.module.css";

const labels = {
  fr: {
    title: "Dernières publications", intro: "Retrouvez les nouveaux récits, portraits et reportages de la rédaction.",
    kinds: ["Derniers récits", "Derniers portraits", "Dernières vidéos"],
    browse: ["Tous les récits", "Tous les portraits", "Toutes les vidéos"],
    empty: ["Aucun récit publié pour le moment.", "Aucun portrait publié pour le moment.", "Aucune vidéo publiée pour le moment."],
  },
  en: {
    title: "Latest publications", intro: "Explore the newsroom’s newest stories, profiles and videos.",
    kinds: ["Latest stories", "Latest profiles", "Latest videos"],
    browse: ["All stories", "All profiles", "All videos"],
    empty: ["No stories published yet.", "No profiles published yet.", "No videos published yet."],
  },
  sw: {
    title: "Machapisho ya karibuni", intro: "Soma hadithi na wasifu mpya, au tazama video mpya za Naleta.",
    kinds: ["Hadithi za karibuni", "Wasifu wa karibuni", "Video za karibuni"],
    browse: ["Hadithi zote", "Wasifu wote", "Video zote"],
    empty: ["Hakuna hadithi iliyochapishwa bado.", "Hakuna wasifu uliochapishwa bado.", "Hakuna video iliyochapishwa bado."],
  },
} as const;

const groups = [
  { base: "/histoires", Icon: BookOpen },
  { base: "/portraits", Icon: UsersRound },
  { base: "/videos", Icon: Clapperboard },
] as const;

export function LatestPublications({ language, articles, portraits, videos }: {
  language: Language; articles: ArticleCardItem[]; portraits: PortraitCardItem[]; videos: VideoCardItem[];
}) {
  const copy = labels[language];
  const items = [
    articles.slice(0, 3).map((a) => ({ title: a.title, meta: a.category.name, imageId: a.coverMediaId, slug: a.slug })),
    portraits.slice(0, 3).map((p) => ({ title: p.fullName, meta: p.profession, imageId: p.coverMediaId, slug: p.slug })),
    videos.slice(0, 3).map((v) => ({ title: v.title, meta: v.category.name, imageId: v.thumbnailMediaId, slug: v.slug })),
  ];
  return (
    <section className={styles.latest} aria-labelledby="latest-title">
      <div className={`${styles.container} ${styles.section}`}>
        <h2 id="latest-title" className={styles.sectionTitle}>{copy.title}</h2>
        <p className={styles.latestIntro}>{copy.intro}</p>
        <div className={styles.latestColumns}>
          {groups.map(({ base, Icon }, index) => (
            <section key={base} className={styles.latestRail} aria-labelledby={`latest-kind-${index}`}>
              <h3 id={`latest-kind-${index}`}><Icon aria-hidden="true" />{copy.kinds[index]}</h3>
              {items[index].length > 0 ? (
                <ul>
                  {items[index].map((item) => (
                    <li key={item.slug}>
                      <Link href={`${base}/${item.slug}`}>
                        <span className={styles.latestThumb}>
                          {item.imageId ? (
                            // Le média publié est servi par le même point d’accès que le catalogue.
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`/api/media/${item.imageId}`} alt="" loading="lazy" width="176" height="132" />
                          ) : <Icon aria-hidden="true" />}
                        </span>
                        <span className={styles.latestText}><span>{item.meta}</span><strong>{item.title}</strong></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className={styles.latestEmpty}>{copy.empty[index]}</p>}
              <Link className={styles.latestAll} href={base}>{copy.browse[index]}<ArrowRight aria-hidden="true" className="size-4" /></Link>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
