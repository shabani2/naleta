import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicArticleListItem } from "@/features/articles/service";

export function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(value);
}

export function ArticleMeta({ article }: { article: PublicArticleListItem }): React.JSX.Element {
  const date = article.publishedAt ?? article.createdAt;
  return (
    <p className="text-sm text-muted-foreground">
      {article.category.name} · {article.author.displayName} ·{" "}
      <time dateTime={date.toISOString()}>{formatDate(date)}</time>
    </p>
  );
}

/** Carte éditoriale : lien unique, catégorie, titre, résumé, auteur et date. */
export function ArticleCard({ article }: { article: PublicArticleListItem }): React.JSX.Element {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <Link
        href={`/histoires/${article.slug}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Lire : ${article.title}`}
      >
        {article.coverMediaId ? (
          <span className="relative block aspect-video w-full overflow-hidden bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${article.coverMediaId}`}
              alt={article.coverMedia?.altText ?? ""}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </span>
        ) : null}
        <CardContent className="space-y-2 p-5">
          <Badge variant="secondary">{article.category.name}</Badge>
          <span className="font-display block text-xl font-semibold leading-snug tracking-tight">
            {article.title}
          </span>
          <span className="block overflow-hidden text-sm leading-relaxed text-muted-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">
            {article.excerpt}
          </span>
          <ArticleMeta article={article} />
        </CardContent>
      </Link>
    </Card>
  );
}

/** Grande une éditoriale avec photo dominante. */
export function FeaturedArticle({ article }: { article: PublicArticleListItem }): React.JSX.Element {
  return (
    <Link
      href={`/histoires/${article.slug}`}
      className="group grid gap-6 rounded-xl bg-night p-6 text-night-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-2 md:p-10"
      aria-label={`Lire l'article en une : ${article.title}`}
    >
      <div className="flex flex-col justify-center gap-4">
        <Badge variant="accent">{article.category.name}</Badge>
        <h1 className="font-display block text-3xl font-bold leading-tight tracking-tight md:text-5xl">
          {article.title}
        </h1>
        <span className="block max-w-prose overflow-hidden text-base leading-relaxed text-night-foreground/80 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">
          {article.excerpt}
        </span>
        <span className="text-sm text-night-foreground/70">
          {article.author.displayName} ·{" "}
          <time dateTime={(article.publishedAt ?? article.createdAt).toISOString()}>
            {formatDate(article.publishedAt ?? article.createdAt)}
          </time>
        </span>
      </div>
      <span className="relative block aspect-video w-full overflow-hidden rounded-lg bg-white/10">
        {article.coverMediaId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${article.coverMediaId}`}
            alt={article.coverMedia?.altText ?? ""}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : null}
      </span>
    </Link>
  );
}

export function EmptyState({ title, hint }: { title: string; hint: string }): React.JSX.Element {
  return (
    <div className="rounded-xl border bg-card px-6 py-16 text-center">
      <p className="font-display text-2xl font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
