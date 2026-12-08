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
import { ShareButton } from "@/components/editorial/share-button";
import { VideoEmbed } from "@/components/editorial/video-embed";
import type { TipTapDoc } from "@/features/articles/tiptap";
import {
  formatDuration,
  getPublicVideoBySlug,
} from "@/features/videos/service";
import { getSiteIdentity } from "@/lib/site";
import { normalizeVideoUrl } from "@/features/videos/provider";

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
  const video = await getPublicVideoBySlug(slug);
  if (!video) notFound();
  return {
    title: video.seoTitle || video.title,
    description: video.seoDescription || video.excerpt,
    openGraph: {
      title: video.title,
      description: video.excerpt,
      type: "video.other",
      ...(video.thumbnailMediaId
        ? { images: [{ url: `/api/media/${video.thumbnailMediaId}` }] }
        : { images: [BRAND_BANNER] }),
    },
  };
}

export default async function VideoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.JSX.Element> {
  const { slug } = await params;
  const source = await getPublicVideoBySlug(slug);
  if (!source) notFound();
  const language = await readingLanguage();
  const copy = publicCopy[language];
  const local = await translatePublishedContent(source, language, { title: source.title, excerpt: source.excerpt, transcript: source.transcript }, source.descriptionJson);
  const video = { ...source, ...local.fields, descriptionJson: local.document ?? source.descriptionJson };
  const site = await getSiteIdentity();
  const date = video.publishedAt ?? video.createdAt;
  const normalized = normalizeVideoUrl(video.sourceUrl);
  const duration = formatDuration(video.durationSeconds);
  const providerLabel = video.provider === "YOUTUBE" ? "YouTube" : "Vimeo";

  return (
    <article className="mx-auto w-full max-w-[1280px] px-4 py-8 md:px-6">
      <Breadcrumb lang={language}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">{copy.home}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/videos">{copy.videos}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage><span lang={local.language}>{video.title}</span></BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {local.state !== "original" && <p lang={language} className="mx-auto mt-4 max-w-[44rem] rounded-md border px-3 py-2 text-sm text-muted-foreground">
        {local.state === "translated" ? copy.auto : copy.fallback}
      </p>}

      <div className="mx-auto mt-8 max-w-4xl">
        <div className="flex flex-wrap items-center gap-2">
          {video.category && <Badge>{video.category.name}</Badge>}
          <Badge variant="secondary">{providerLabel}</Badge>
          {duration && <Badge variant="outline">{duration}</Badge>}
        </div>
        <h1 lang={local.language} className="font-display mt-4 text-3xl font-bold leading-tight tracking-tight md:text-5xl">
          {video.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground md:text-xl">
          <span lang={local.language}>{video.excerpt}</span>
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y py-3">
          <p className="text-sm text-muted-foreground">
            {video.author.displayName} ·{" "}
            <time dateTime={date.toISOString()}>
              {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(date)}
            </time>
          </p>
          <ShareButton title={video.title} />
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-4xl">
        {normalized ? (
          <VideoEmbed
            embedUrl={normalized.embedUrl}
            sourceUrl={normalized.sourceUrl}
            title={video.title}
            providerLabel={providerLabel}
            thumbnail={video.thumbnailMediaId ? { url: `/api/media/${video.thumbnailMediaId}`, alt: video.thumbnailMedia?.altText ?? "" } : undefined}
          />
        ) : (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground" role="alert">
            Lien vidéo indisponible. Revenez à la liste des vidéos.
          </p>
        )}
        {video.thumbnailMediaId && (
          <div className="mt-2"><PhotoCommentsLink mediaId={video.thumbnailMediaId} /></div>
        )}
        {video.thumbnailMedia?.credit && (
          <p className="mt-2 text-right text-sm text-muted-foreground">
            Miniature : {video.thumbnailMedia.credit}
          </p>
        )}
      </div>

      <div className="mx-auto mt-8 max-w-[44rem]">
        <div lang={local.language}><ArticleBody doc={video.descriptionJson as unknown as TipTapDoc} /></div>

        {video.transcript && (
          <section aria-label={copy.transcript} className="mt-10">
            <h2 className="font-display text-2xl font-bold tracking-tight">{copy.transcript}</h2>
            <div className="mt-4 whitespace-pre-line rounded-xl border bg-card p-6 text-sm leading-relaxed">
              <span lang={local.language}>{video.transcript}</span>
            </div>
          </section>
        )}

        <div className="mt-10 flex items-center justify-between border-t pt-6">
          <ShareButton title={video.title} />
          <Link href="/videos" className="text-sm font-medium text-primary hover:underline">
            Toutes les vidéos
          </Link>
        </div>
      </div>




      <CommentSection target={{ kind: "video", id: video.id }} />
      <RelatedContent type="video" id={video.id} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            name: video.title,
            description: video.excerpt,
            uploadDate: video.publishedAt?.toISOString(),
            ...(video.thumbnailMediaId ? { thumbnailUrl: new URL(`/api/media/${video.thumbnailMediaId}`, site.url).toString() } : {}),
            ...(normalized ? { contentUrl: normalized.sourceUrl } : {}),
            ...(video.durationSeconds ? { duration: `PT${video.durationSeconds}S` } : {}),
            ...(normalized ? { embedUrl: normalized.embedUrl } : {}),
            publisher: { "@type": "Organization", name: site.name },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </article>
  );
}
