import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { listActiveCategories } from "@/features/categories/service";
import { listRecentUploads } from "@/features/media/service";
import { getSessionUser, requireStaff } from "@/lib/session";
import { EditorArticle, ArticleEditor } from "./editor-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Éditer l'article",
  robots: { index: false, follow: false },
};

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const { id } = await params;
  const session = await getSessionUser();
  const article = await db.article
    .findUnique({
      where: { id },
      include: { conversion: { select: { contributionId: true } }, coverMedia: { select: { id: true, altText: true, credit: true } } },
    })
    .catch(() => null);
  if (!article || !session) notFound();
  const categories = await listActiveCategories().catch(() => []);
  const mediaLibrary = await listRecentUploads(user, 30)
    .then((result) => (result.ok ? result.data : []))
    .catch(() => []);

  const dto: EditorArticle = {
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    bodyJson: article.bodyJson,
    categoryId: article.categoryId,
    coverMediaId: article.coverMediaId,
    status: article.status,
    version: article.version,
    featured: article.featured,
    firstPublishedAt: article.firstPublishedAt,
    reviewReason: article.reviewReason,
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
  };

  return (
    <div className="space-y-6">
      <div>
        {article.conversion && <Link className="text-sm text-primary underline" href={`/admin/contributions/${article.conversion.contributionId}`}>Examiner la proposition d’origine</Link>}
        <h1 className="font-display line-clamp-2 text-2xl font-bold tracking-tight md:text-3xl">
          {article.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {article.status === "DRAFT"
            ? "Brouillon : modifiez, enregistrez, puis soumettez en relecture."
            : article.status === "IN_REVIEW"
              ? "En relecture : seul un administrateur peut modifier ou publier."
              : "Lecture seule : retirez l'article de la publication pour le modifier."}
        </p>
      </div>
      <ArticleEditor
        article={dto}
        categories={categories}
        cover={article.coverMedia}
        isAdmin={user.role === "ADMIN"}
        mediaLibrary={mediaLibrary}
      />
    </div>
  );
}
