import styles from "../../_editorial/editorial-workspace.module.css";
import { EditorBack, WorkspaceHeading } from "../../_editorial/editorial-workspace";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { listActiveCategories } from "@/features/categories/service";
import { listRecentUploads } from "@/features/media/service";
import { listAdmin } from "@/features/articles/service";
import { listLinkedArticles } from "@/features/portraits/service";
import { readPortraitContact } from "@/features/portraits/contact";
import { requireStaff } from "@/lib/session";
import { EditorPortrait, PortraitEditor } from "./editor-client";
import { PortraitContactForm } from "./contact-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Éditer le portrait",
  robots: { index: false, follow: false },
};

export default async function EditPortraitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  const user = await requireStaff();
  const { id } = await params;
  const portrait = await db.portrait
    .findUnique({
      where: { id },
      include: { conversion: { select: { contributionId: true } }, coverMedia: { select: { id: true, altText: true, credit: true } } },
    });
  if (!portrait) notFound();
  const [categories, articlesResult] = await Promise.all([
    listActiveCategories().catch(() => []),
    listAdmin(user, { page: 1, pageSize: 20 }).catch(() => ({
      ok: false as const,
      error: { message: "" },
    })),
  ]);
  const linked = await listLinkedArticles(user, id)
    .then((result) => (result.ok ? result.data : []))
    .catch(() => []);
  const mediaLibrary = await listRecentUploads(user, 30)
    .then((result) => (result.ok ? result.data : []))
    .catch(() => []);

  const dto: EditorPortrait = {
    id: portrait.id,
    fullName: portrait.fullName,
    slug: portrait.slug,
    profession: portrait.profession,
    locationLabel: portrait.locationLabel,
    province: portrait.province,
    bioExcerpt: portrait.bioExcerpt,
    skills: portrait.skills,
    bodyJson: portrait.bodyJson,
    achievements: Array.isArray(portrait.achievements)
      ? (portrait.achievements as unknown[]).filter(
          (item): item is string => typeof item === "string",
        )
      : [],
    categoryId: portrait.categoryId,
    coverMediaId: portrait.coverMediaId,
    status: portrait.status,
    version: portrait.version,
    featured: portrait.featured,
    authorizationConfirmed: portrait.authorizationConfirmed,
    firstPublishedAt: portrait.firstPublishedAt,
    reviewReason: portrait.reviewReason,
    seoTitle: portrait.seoTitle,
    seoDescription: portrait.seoDescription,
  };

  return (
    <div className={`${styles.editorSurface} space-y-6`}>
      <EditorBack kind="portraits" />
      <WorkspaceHeading title={portrait.fullName} kicker="Édition • Portraits">
      {portrait.conversion && <Link className="text-sm text-primary underline" href={`/admin/contributions/${portrait.conversion.contributionId}`}>Examiner la proposition d’origine</Link>}
      </WorkspaceHeading>
      {user.role === "ADMIN" && (
        <PortraitContactForm
          id={portrait.id}
          version={portrait.version}
          initial={readPortraitContact(portrait.publicContact)}
          published={portrait.status === "PUBLISHED"}
        />
      )}
      <PortraitEditor
        portrait={dto}
        categories={categories}
        cover={portrait.coverMedia}
        isAdmin={user.role === "ADMIN"}
        mediaLibrary={mediaLibrary}
        linkedArticles={linked}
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
      />
    </div>
  );
}
