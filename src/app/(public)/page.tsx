import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Archive, ArrowRight, Sprout, UsersRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LatestPublications } from "@/components/editorial/latest-publications";
import { listHomeVideos } from "@/features/videos/service";
import { HomeEditorialTeam } from "@/components/editorial/home-editorial-team";
import { landingCopy, landingImages } from "@/components/editorial/landing-copy";
import { LandingStories, type LandingStory } from "@/components/editorial/landing-stories";
import styles from "@/components/editorial/landing.module.css";
import { readingLanguage } from "@/features/i18n/preference";
import { BRAND_BANNER } from "@/lib/brand";
import { getSiteIdentity } from "@/lib/site";
import { listHomeArticles, type ArticleCardItem } from "@/features/articles/service";
import { listHomePortraits } from "@/features/portraits/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [site, language] = await Promise.all([getSiteIdentity(), readingLanguage()]);
  const title = language === "fr" ? site.tagline : landingCopy[language].headline;
  const description = landingCopy[language].intro;
  return {
    title: `${site.name} — ${title}`,
    description,
    openGraph: { title: site.name, description, type: "website", images: [BRAND_BANNER] },
  };
}

const valueIcons = [UsersRound, Sprout, Archive] as const;

function media(id: string | null): string | null {
  return id ? `/api/media/${id}` : null;
}
function story(item: ArticleCardItem, theme: string): LandingStory {
  return { href: `/histoires/${item.slug}`, image: media(item.coverMediaId), title: item.title, theme };
}

export default async function HomePage(): Promise<React.JSX.Element> {
  const [site, language, articles, featuredArticles, portraits, featuredPortraits, videos] = await Promise.all([
    getSiteIdentity(), readingLanguage(), listHomeArticles(), listHomeArticles(true), listHomePortraits(), listHomePortraits(true), listHomeVideos(),
  ]);
  const copy = landingCopy[language];
  const first = featuredArticles[0] ?? articles[0];
  const second = articles.find((item) => item.id !== first?.id);
  const portrait = featuredPortraits[0] ?? portraits[0];
  const items: LandingStory[] = [];
  if (first) items.push(story(first, copy.themes[0]));
  if (portrait) items.push({ href: `/portraits/${portrait.slug}`, image: media(portrait.coverMediaId), title: portrait.fullName, theme: copy.themes[1] });
  if (second) items.push(story(second, copy.themes[2]));
  const third = articles.find((item) => item.id !== first?.id && item.id !== second?.id);
  if (third && items.length < 3) items.push(story(third, copy.themes[1]));

  return (
    <div className={styles.landing} lang={language}>
      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={styles.heroImage}>
          <Image src={landingImages.hero} alt="" fill sizes="(min-width: 900px) 56vw, 100vw" preload className="object-cover" />
        </div>
        <div className={`${styles.container} ${styles.heroInner}`}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>{copy.eyebrow}</p>
            <h1 id="landing-title">{language === "fr" ? site.tagline : copy.headline}</h1>
            <p className={styles.heroIntro}>{copy.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button variant="accent" asChild><Link href="#mission-naleta">{copy.discover}</Link></Button>
              <Button asChild variant="outline" className="border-white/55 bg-transparent text-white hover:bg-white hover:text-night">
                <Link href={first ? `/histoires/${first.slug}` : "/histoires"}>{copy.read}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="mission-naleta" aria-labelledby="mission-title" className={styles.mission}>
        <div className={`${styles.container} ${styles.section}`}>
          <h2 id="mission-title" className={`${styles.sectionTitle} ${styles.reveal}`}>{copy.why}</h2>
          <ul className={styles.values}>
            {copy.values.map(([title, body], index) => {
              const Icon = valueIcons[index];
              return <li className={styles.reveal} key={title}>
                <Icon aria-hidden="true" />
                <h3>{title}</h3>
                <p>{body}</p>
              </li>;
            })}
          </ul>
        </div>
      </section>

      <section className={styles.chapters} aria-labelledby="chapters-title">
        <div className={`${styles.container} ${styles.section}`}>
          <h2 id="chapters-title" className={styles.sectionTitle}>{copy.selection}</h2>
          <p className={styles.sectionIntro}>{copy.selectionIntro}</p>
          {items.length > 0 && <LandingStories items={items} labels={copy} />}
          <div className="mt-6 flex justify-center">
            <Link href="/histoires" className="inline-flex items-center gap-2 rounded-sm px-2 py-2 font-semibold text-[#ffba55] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
              {copy.all}<ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <LatestPublications language={language} articles={articles} portraits={portraits} videos={videos} />

      <div className={styles.team}><HomeEditorialTeam language={language} /></div>

      <section className={styles.invitation} aria-labelledby="invitation-title">
        <div className={`${styles.container} ${styles.invitationInner}`}>
          <div className={styles.invitationImage}><Image src={landingImages.invitation} alt="" fill sizes="(min-width: 768px) 47vw, 100vw" className="object-cover" /></div>
          <div className={`${styles.invitationCopy} ${styles.reveal}`}>
            <h2 id="invitation-title">{copy.invitation}</h2>
            <p>{copy.invitationBody}</p>
            <Button asChild className="mt-6 bg-night text-night-foreground hover:bg-night/90">
              <Link href="/apporter-mon-histoire">{copy.contribute}<ArrowRight className="size-4" aria-hidden="true" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
