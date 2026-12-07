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
    <article className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <h1 className="font-display mb-6 text-3xl font-bold tracking-tight">Commentaires sur l’image</h1>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/media/${id}`} alt={media.altText ?? ""} width={media.width ?? undefined} height={media.height ?? undefined} className="mx-auto h-auto max-h-[65vh] w-auto max-w-full rounded-lg object-contain" />
        {media.credit && <figcaption className="mt-2 text-right text-sm text-muted-foreground">{media.credit}</figcaption>}
      </figure>
      <CommentSection target={target.data} />
    </article>
  );
}
