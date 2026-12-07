import Link from "next/link";
import { getPublicComments } from "./service";
import { commentTargetSchema, type CommentTarget } from "./validation";
import { CommentForm } from "./comment-form";

export function PhotoCommentsLink({ mediaId }: { mediaId: string }) {
  return (
    <Link href={`/photos/${encodeURIComponent(mediaId)}#commentaires`} className="text-sm font-medium text-primary underline underline-offset-2">
      Commenter cette image
    </Link>
  );
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
export async function CommentSection({ target }: { target: CommentTarget }) {
  if (!commentTargetSchema.safeParse(target).success) return null;
  const comments = await getPublicComments(target);
  if (!comments) return null;
  return (
    <section id="commentaires" aria-labelledby="comments-heading" className="mx-auto my-10 max-w-[44rem] scroll-mt-20 rounded-xl border bg-card p-5 md:p-7">
      <h2 id="comments-heading" className="font-display text-2xl font-bold tracking-tight">Commentaires</h2>
      {comments.length ? (
        <ul aria-label="Derniers commentaires publiés" className="mt-4 divide-y">
          {comments.map((comment) => (
            <li key={comment.id} className="min-w-0 py-3">
              <p className="break-words text-sm"><span className="font-semibold">{comment.displayName}</span>{" · "}
                <time className="text-muted-foreground" dateTime={comment.createdAt.toISOString()}>{dateFormat.format(comment.createdAt)}</time>
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words leading-relaxed">{comment.body}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted-foreground">Aucun commentaire publié pour le moment.</p>}
      <CommentForm target={target} />
    </section>
  );
}
