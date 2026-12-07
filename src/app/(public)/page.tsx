import Link from "next/link";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { BrandBanner } from "@/components/layout/brand-banner";
import { BRAND_BANNER } from "@/lib/brand";
import {
  ArticleCard,
  EmptyState,
  FeaturedArticle,
} from "@/components/editorial/article-card";
import { getSiteIdentity } from "@/lib/site";
import { listPublic } from "@/features/articles/service";
import { PortraitCard } from "@/components/editorial/portrait-card";
import { listPublicPortraits } from "@/features/portraits/service";
import { VideoCard } from "@/components/editorial/video-card";
import { listPublicVideos } from "@/features/videos/service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return {
    title: `${site.name} — ${site.tagline}`,
    description: site.mission,
    openGraph: {
      title: site.name,
      description: site.mission,
      type: "website",
      images: [BRAND_BANNER],
    },
  };
}

export default async function HomePage(): Promise<React.JSX.Element> {
  const site = await getSiteIdentity();
  const [{ items }, featuredResult, portraitsResult, featuredPortraits, videosResult, featuredVideos] = await Promise.all([
    listPublic({ page: 1, pageSize: 7 }),
    listPublic({ page: 1, pageSize: 1, featuredOnly: true }),
    listPublicPortraits({ page: 1, pageSize: 3 }).catch(() => ({ items: [] as never[] })),
    listPublicPortraits({ page: 1, pageSize: 3, featuredOnly: true }).catch(() => ({ items: [] as never[] })),
    listPublicVideos({ page: 1, pageSize: 3 }).catch(() => ({ items: [] as never[] })),
    listPublicVideos({ page: 1, pageSize: 3, featuredOnly: true }).catch(() => ({ items: [] as never[] })),
  ]);
  const portraits = [...featuredPortraits.items, ...portraitsResult.items]
    .filter((portrait, index, all) => all.findIndex((item) => item.id === portrait.id) === index)
    .slice(0, 3) as Parameters<typeof PortraitCard>[0]["portrait"][];
  const videos = [...featuredVideos.items, ...videosResult.items]
    .filter((video, index, all) => all.findIndex((item) => item.id === video.id) === index)
    .slice(0, 3) as Parameters<typeof VideoCard>[0]["video"][];
  const hero = featuredResult.items[0] ?? items[0];
  const rest = items.filter((article) => article.id !== hero?.id).slice(0, 6);
  const secondary = rest.slice(0, 2);
  const latest = rest.slice(2);

  return (
    <div>
      <section aria-label="À la une" className="mx-auto w-full max-w-[1280px] px-4 pt-8 md:px-6">
        {hero ? (
          <FeaturedArticle article={hero} />
        ) : (
          <div className="overflow-hidden rounded-xl bg-night text-night-foreground">
            <BrandBanner eager className="rounded-none" />
            <div className="p-8 md:p-14">
              <h1 className="font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
                {site.tagline}
              </h1>
              <p className="mt-4 max-w-2xl leading-relaxed text-night-foreground/80">
                {site.mission}
              </p>
              <p className="mt-6 text-sm text-night-foreground/70">
                Les premières histoires sont en cours de rédaction. Revenez bientôt.
              </p>
            </div>
          </div>
        )}
      </section>

      {secondary.length > 0 && (
        <section aria-label="Histoires secondaires" className="mx-auto w-full max-w-[1280px] px-4 pt-8 md:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            {secondary.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      <section aria-label="Dernières histoires" className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              Dernières histoires
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Récits vérifiés, racontés par celles et ceux qui les vivent.
            </p>
          </div>
          {latest.length > 0 && (
            <Button variant="outline" asChild>
              <Link href="/histoires">Toutes les histoires</Link>
            </Button>
          )}
        </div>
        {latest.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="Aucune histoire pour le moment"
            hint="L'équipe de rédaction prépare les premiers récits. Revenez bientôt découvrir le Congo autrement."
          />
        ) : (
          <div className="flex justify-center">
            <Button asChild>
              <Link href="/histoires">Toutes les histoires</Link>
            </Button>
          </div>
        )}
      </section>

      {portraits.length > 0 && (
        <section aria-label="Portraits" className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
                Portraits
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Celles et ceux qui font bouger la RDC.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/portraits">Tous les portraits</Link>
            </Button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {portraits.map((portrait) => (
              <PortraitCard key={portrait.id} portrait={portrait} />
            ))}
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section aria-label="Vidéos" className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
                Vidéos
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Interviews et reportages : la RDC en images.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/videos">Toutes les vidéos</Link>
            </Button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </section>
      )}

      <section aria-label="Apporter votre histoire" className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
        <div className="rounded-xl bg-night p-8 text-night-foreground md:p-14">
          <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
            Apportez votre histoire
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-night-foreground/80">
            Vous faites bouger la RDC, ou vous connaissez quelqu’un dont le parcours
            mérite d’être raconté ? Proposez une histoire à l’équipe de rédaction.
          </p>
          <Button variant="accent" asChild className="mt-6">
            <Link href="/apporter-mon-histoire">Apporter mon histoire</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Mission" className="border-t bg-card">
        <div className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
          {hero && <BrandBanner className="mb-8" />}
          <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
            Notre mission
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{site.mission}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {site.values.slice(0, 3).map((value) => (
              <div key={value.title} className="rounded-xl border bg-background p-5">
                <p className="font-display text-lg font-semibold">{value.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{value.text}</p>
              </div>
            ))}
          </div>
          <Button variant="outline" asChild className="mt-8">
            <Link href="/a-propos">Découvrir Naleta Story</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
