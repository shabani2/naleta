import styles from "@/components/editorial/reading.module.css";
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
import { ShareButton } from "@/components/editorial/share-button";
import { getPublicBySlug } from "@/features/articles/service";
import type { TipTapDoc } from "@/features/articles/tiptap";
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
  const article = await getPublicBySlug(slug).catch(() => null);
  if (!article) notFound();
  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      publishedTime: article.publishedAt?.toISOString(),
      authors: [article.author.displayName],
      ...(article.coverMediaId
        ? { images: [{ url: `/api/media/${article.coverMediaId}` }] }
        : { images: [BRAND_BANNER] }),
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.JSX.Element> {
  const { slug } = await params;
  const source = await getPublicBySlug(slug).catch(() => null);
  if (!source) notFound();
  const language = await readingLanguage();
  const copy = publicCopy[language];
  const local = await translatePublishedContent(source, language, { title: source.title, excerpt: source.excerpt }, source.bodyJson);
  const article = { ...source, ...local.fields, bodyJson: local.document ?? source.bodyJson };
  const site = await getSiteIdentity();
  const date = article.publishedAt ?? article.createdAt;

  return (
    <article className={styles.page}>
      <Breadcrumb lang={language}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">{copy.home}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/histoires">{copy.stories}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage><span lang={local.language}>{article.title}</span></BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {local.state !== "original" && <p lang={language} className={styles.translation}>
        {local.state === "translated" ? copy.auto : copy.fallback}
      </p>}

      <header className={styles.hero} data-media={Boolean(article.coverMediaId)}>
        <div className={styles.copy}>
        <Badge className={styles.kicker}>{article.category.name}</Badge>
        <h1 lang={local.language} className={styles.title}>
          {article.title}
        </h1>
        <p lang={local.language} className={styles.intro}>
          {article.excerpt}
        </p>
        <div className={styles.meta}>
          <p className="text-sm text-muted-foreground">
            {article.author.displayName} ·{" "}
            <time dateTime={date.toISOString()}>{formatDate(date)}</time>
          </p>
          <ShareButton title={article.title} />
        </div>
        </div>

      {article.coverMediaId && (
        <figure className={styles.artwork}>
          <span className={styles.storyMedia}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${article.coverMediaId}`}
              alt={article.coverMedia?.altText ?? ""}
              className="h-full w-full object-cover"
              fetchPriority="high"
            />
          </span>
          <figcaption className={styles.caption}>
            <PhotoCommentsLink mediaId={article.coverMediaId} />
            {article.coverMedia?.credit && <span>{article.coverMedia.credit}</span>}
          </figcaption>
        </figure>
      )}
      </header>

      <div className={styles.body}>
        <div lang={local.language}><ArticleBody doc={article.bodyJson as unknown as TipTapDoc} allowPhotoComments /></div>
        <div className={styles.bodyNav}>
          <ShareButton title={article.title} />
          <Link href="/histoires" className="text-sm font-medium text-primary hover:underline">
            {copy.allStories}
          </Link>
        </div>
      </div>

      <CommentSection target={{ kind: "article", id: article.id }} />
      <RelatedContent type="article" id={article.id} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: article.title,
            description: article.excerpt,
            datePublished: article.publishedAt?.toISOString(),
            author: { "@type": "Person", name: article.author.displayName },
            publisher: { "@type": "Organization", name: site.name },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </article>
  );
}
