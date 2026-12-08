import styles from "../../_editorial/editorial-workspace.module.css";
import { EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { listActiveCategories } from "@/features/categories/service";
import { listAdmin } from "@/features/articles/service";
import { listAdminPortraits } from "@/features/portraits/service";
import { listLinkedArticles, listLinkedPortraits } from "@/features/videos/service";
import { requireStaff } from "@/lib/session";
import { EditorVideo, VideoEditor } from "./editor-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Éditer la vidéo",
  robots: { index: false, follow: false },
};

export default async function EditVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const { id } = await params;
  const video = await db.video
    .findUnique({
      where: { id },
      include: { thumbnailMedia: { select: { id: true, altText: true, credit: true } } },
    });
  if (!video) notFound();
  const [categories, articlesResult, portraitsResult] = await Promise.all([
    listActiveCategories().catch(() => []),
    listAdmin(user, { page: 1, pageSize: 20 }).catch(() => ({
      ok: false as const,
      error: { message: "" },
    })),
    listAdminPortraits(user, { page: 1, pageSize: 20 }).catch(() => ({
      ok: false as const,
      error: { message: "" },
    })),
  ]);
  const [linkedArticles, linkedPortraits] = await Promise.all([
    listLinkedArticles(user, id)
      .then((result) => (result.ok ? result.data : []))
      .catch(() => []),
    listLinkedPortraits(user, id)
      .then((result) => (result.ok ? result.data : []))
      .catch(() => []),
  ]);

  const dto: EditorVideo = {
    id: video.id,
    title: video.title,
    slug: video.slug,
    excerpt: video.excerpt,
    descriptionJson: video.descriptionJson,
    provider: video.provider,
    providerVideoId: video.providerVideoId,
    sourceUrl: video.sourceUrl,
    durationSeconds: video.durationSeconds,
    transcript: video.transcript,
    thumbnailMediaId: video.thumbnailMediaId,
    categoryId: video.categoryId,
    status: video.status,
    version: video.version,
    featured: video.featured,
    firstPublishedAt: video.firstPublishedAt,
    reviewReason: video.reviewReason,
    seoTitle: video.seoTitle,
    seoDescription: video.seoDescription,
  };

  return (
    <div className={`${styles.editorSurface} space-y-6`}>
      <EditorBack kind="videos" />
      <WorkspaceHeading title={video.title} kicker="Édition • Vidéos">
      </WorkspaceHeading>
      <VideoEditor
        video={dto}
        categories={categories}
        cover={video.thumbnailMedia}
        isAdmin={user.role === "ADMIN"}
        linkedArticles={linkedArticles.map((a) => ({ id: a.id, title: a.title, slug: a.slug, status: a.status }))}
        linkedPortraits={linkedPortraits.map((p) => ({
          id: p.id,
          title: p.fullName,
          slug: p.slug,
          status: p.status,
        }))}
        candidateArticles={
          articlesResult && "ok" in articlesResult && articlesResult.ok
            ? articlesResult.data.items.map((article) => ({
                id: article.id,
                title: article.title,
                slug: article.slug,
                status: article.status,
              }))
            : []
        }
        candidatePortraits={
          portraitsResult && "ok" in portraitsResult && portraitsResult.ok
            ? portraitsResult.data.items.map((portrait) => ({
                id: portrait.id,
                title: portrait.fullName,
                slug: portrait.slug,
                status: portrait.status,
              }))
            : []
        }
      />
    </div>
  );
}
