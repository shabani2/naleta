import { readingLanguage } from "@/features/i18n/preference";
import { publicCopy } from "@/features/i18n/language";
import { translatePublishedContent } from "@/features/i18n/translator";
import { CommentSection, PhotoCommentsLink } from "@/features/comments/comment-section";
import { RelatedContent } from "@/features/search/related-content";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BRAND_BANNER } from "@/lib/brand";

import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ArticleBody } from "@/components/editorial/article-body";
import { formatDate } from "@/components/editorial/article-card";
import { PortraitContact } from "@/components/editorial/portrait-contact";
import { ShareButton } from "@/components/editorial/share-button";
import type { TipTapDoc } from "@/features/articles/tiptap";
import {
  getPublicPortraitBySlug,
} from "@/features/portraits/service";
import { getSiteIdentity } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const portrait = await getPublicPortraitBySlug(slug).catch(() => null);
  if (!portrait) notFound();
  return {
    title: portrait.seoTitle || `${portrait.fullName} — ${portrait.profession}`,
    description: portrait.seoDescription || portrait.bioExcerpt,
    openGraph: {
      title: portrait.fullName,
      description: portrait.bioExcerpt,
      type: "profile",
      ...(portrait.coverMediaId
        ? { images: [{ url: `/api/media/${portrait.coverMediaId}` }] }
        : { images: [BRAND_BANNER] }),
    },
  };
}

export default async function PortraitPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.JSX.Element> {
  const { slug } = await params;
  const source = await getPublicPortraitBySlug(slug).catch(() => null);
  if (!source) notFound();
  const language = await readingLanguage();
  const copy = publicCopy[language];
  const local = await translatePublishedContent(source, language, { profession: source.profession, bioExcerpt: source.bioExcerpt }, source.bodyJson);
  const portrait = { ...source, ...local.fields, bodyJson: local.document ?? source.bodyJson };
  const site = await getSiteIdentity();
  const date = portrait.publishedAt ?? portrait.createdAt;
  const location = [portrait.locationLabel, portrait.province].filter(Boolean).join(" · ");
  const achievements = Array.isArray(portrait.achievements) ? portrait.achievements.filter((item): item is string => typeof item === "string") : [];

  return (
    <article className="mx-auto w-full max-w-[1280px] px-4 py-8 md:px-6">
      <Breadcrumb lang={language}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">{copy.home}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/portraits">{copy.portraits}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{portrait.fullName}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {local.state !== "original" && <p lang={language} className="mx-auto mt-4 max-w-[44rem] rounded-md border px-3 py-2 text-sm text-muted-foreground">
        {local.state === "translated" ? copy.auto : copy.fallback}
      </p>}

      <div className="mx-auto mt-8 grid max-w-5xl gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
        <div>
          {portrait.coverMediaId ? (
            <figure>
              <span className="block aspect-[4/5] w-full overflow-hidden rounded-lg bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${portrait.coverMediaId}`}
                  alt={portrait.coverMedia?.altText ?? ""}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
              </span>
              <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <PhotoCommentsLink mediaId={portrait.coverMediaId} />
                {portrait.coverMedia?.credit && <span>{portrait.coverMedia.credit}</span>}
              </figcaption>
            </figure>
          ) : (
            <div
              className="flex aspect-[4/5] w-full items-center justify-center rounded-lg bg-muted"
              aria-hidden
            >
              <span className="font-display text-7xl font-bold text-muted-foreground">
                {portrait.fullName.slice(0, 1).toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0">
          {portrait.category && <Badge>{portrait.category.name}</Badge>}
          <h1 className="font-display mt-4 text-3xl font-bold leading-tight tracking-tight md:text-5xl">
            {portrait.fullName}
          </h1>
          <p className="mt-2 text-lg font-medium text-primary"><span lang={local.language}>{portrait.profession}</span></p>
          {location && (
            <p className="mt-1 text-sm text-muted-foreground">{location}</p>
          )}
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            <span lang={local.language}>{portrait.bioExcerpt}</span>
          </p>
          {portrait.skills.length > 0 && (
            <section aria-labelledby="portrait-skills" className="mt-5">
              <h2 id="portrait-skills" className="text-sm font-semibold">Compétences</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {portrait.skills.map((skill) => <li key={skill}><Badge variant="secondary" className="whitespace-normal">{skill}</Badge></li>)}
              </ul>
            </section>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y py-3">
            <p className="text-sm text-muted-foreground">
              {portrait.author.displayName} ·{" "}
              <time dateTime={date.toISOString()}>{formatDate(date)}</time>
            </p>
            <ShareButton title={portrait.fullName} />
          </div>
          {portrait.contact && <PortraitContact contact={portrait.contact} />}
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-[44rem]">
        <h2 className="font-display text-2xl font-bold tracking-tight">Son parcours</h2>
        <div className="mt-4">
          <div lang={local.language}><ArticleBody doc={portrait.bodyJson as unknown as TipTapDoc} allowPhotoComments /></div>
        </div>

        {achievements.length > 0 && (
          <section aria-label="Réalisations" className="mt-10">
            <h2 className="font-display text-2xl font-bold tracking-tight">Réalisations</h2>
            <ul className="mt-4 space-y-3">
              {achievements.map((achievement) => (
                <li
                  key={achievement}
                  className="rounded-xl border bg-card p-4 text-sm leading-relaxed"
                >
                  {achievement}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 flex items-center justify-between border-t pt-6">
          <ShareButton title={portrait.fullName} />
          <Link href="/portraits" className="text-sm font-medium text-primary hover:underline">
            Tous les portraits
          </Link>
        </div>
      </div>




      <CommentSection target={{ kind: "portrait", id: portrait.id }} />
      <RelatedContent type="portrait" id={portrait.id} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: portrait.fullName,
            jobTitle: portrait.profession,
            description: portrait.bioExcerpt,
            ...(location ? { homeLocation: location } : {}),
            publisher: { "@type": "Organization", name: site.name },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </article>
  );
}
