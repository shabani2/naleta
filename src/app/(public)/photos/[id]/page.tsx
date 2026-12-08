import styles from "@/components/editorial/reading.module.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isMediaPublic } from "@/features/media/service";
import { CommentSection } from "@/features/comments/comment-section";
import { commentTargetSchema } from "@/features/comments/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Commentaires sur l’image",
  robots: { index: false, follow: true },
};

export default async function PhotoDiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const target = commentTargetSchema.safeParse({ kind: "photo", id });
  if (!target.success) notFound();

  const media = await db.$transaction(async (tx) => {
    if (!await isMediaPublic(id, tx)) return null;
    return tx.mediaAsset.findUnique({
      where: { id },
      select: { altText: true, credit: true, width: true, height: true },
    });
  }, { isolationLevel: "RepeatableRead" });
  if (!media) notFound();

  return (
    <article className={styles.page}>
      <header className={styles.photoHeader}>
        <p className={styles.kicker}>En images</p>
        <h1 className={styles.title}>Commentaires sur l’image</h1>
      </header>
      <div className={styles.discussion}>
      <figure className={styles.artwork}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/media/${id}`} alt={media.altText ?? ""} width={media.width ?? undefined} height={media.height ?? undefined} className={styles.discussionImage} />
        {media.credit && <figcaption className={styles.credit}>{media.credit}</figcaption>}
      </figure>
      <CommentSection target={target.data} />
      </div>
    </article>
  );
}
