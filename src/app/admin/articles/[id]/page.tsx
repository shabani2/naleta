import styles from "../../_editorial/editorial-workspace.module.css";
import { EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { listActiveCategories } from "@/features/categories/service";
import { listRecentUploads } from "@/features/media/service";
import { requireStaff } from "@/lib/session";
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
  const article = await db.article
    .findUnique({
      where: { id },
      include: { conversion: { select: { contributionId: true } }, coverMedia: { select: { id: true, altText: true, credit: true } } },
    });
  if (!article) notFound();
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
    <div className={`${styles.editorSurface} space-y-6`}>
      <EditorBack kind="articles" />
      <WorkspaceHeading title={article.title} kicker="Édition • Articles">
      {article.conversion && <Link className="text-sm text-primary underline" href={`/admin/contributions/${article.conversion.contributionId}`}>Examiner la proposition d’origine</Link>}
      </WorkspaceHeading>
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
