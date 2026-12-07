import { Fragment } from "react";
import Link from "next/link";
import type { TipTapDoc, TipTapNode } from "@/features/articles/tiptap";
import { isSafeHref } from "@/features/articles/tiptap";
import { cn } from "@/lib/utils";

function renderMark(
  key: string,
  node: TipTapNode,
  children: React.ReactNode,
): React.ReactNode {
  if (node.marks) {
    return node.marks.reduce<React.ReactNode>((acc, mark, index) => {
      const markKey = `${key}-m${index}`;
      if (mark.type === "bold") return <strong key={markKey}>{acc}</strong>;
      if (mark.type === "italic") return <em key={markKey}>{acc}</em>;
      if (mark.type === "strike") return <s key={markKey}>{acc}</s>;
      if (mark.type === "link") {
        const href = (mark.attrs as { href?: unknown } | undefined)?.href;
        if (typeof href === "string" && isSafeHref(href)) {
          const external = href.startsWith("http");
          return (
            <a
              key={markKey}
              href={href}
              className="text-primary underline underline-offset-2 hover:text-primary/80"
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {acc}
            </a>
          );
        }
      }
      return acc;
    }, children);
  }
  return children;
}

function renderNode(node: TipTapNode, key: string, allowPhotoComments: boolean): React.ReactNode {
  const children = node.content?.map((child, index) => renderNode(child, `${key}-${index}`, allowPhotoComments));
  switch (node.type) {
    case "text":
      return <Fragment key={key}>{renderMark(key, node, node.text ?? "")}</Fragment>;
    case "paragraph":
      return (
        <p key={key} className="mb-5 leading-relaxed">
          {children}
        </p>
      );
    case "heading": {
      const level = (node.attrs as { level?: number } | undefined)?.level;
      if (level === 2) {
        return (
          <h2 key={key} className="font-display mb-4 mt-10 text-2xl font-bold tracking-tight md:text-[28px]">
            {children}
          </h2>
        );
      }
      return (
        <h3 key={key} className="font-display mb-3 mt-8 text-xl font-semibold md:text-2xl">
          {children}
        </h3>
      );
    }
    case "bulletList":
      return (
        <ul key={key} className="mb-5 list-disc space-y-2 pl-6 marker:text-muted-foreground">
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="mb-5 list-decimal space-y-2 pl-6 marker:text-muted-foreground">
          {children}
        </ol>
      );
    case "listItem":
      return (
        <li key={key} className="leading-relaxed">
          {children}
        </li>
      );
    case "blockquote":
      return (
        <blockquote key={key} className="mb-5 border-l-4 border-accent pl-5 italic text-foreground/90">
          {children}
        </blockquote>
      );
    case "horizontalRule":
      return <hr key={key} className="my-8 border-border" />;
    case "hardBreak":
      return <br key={key} />;
    case "image":
      return renderInlineImage(node, key, allowPhotoComments);
    default:
      return null;
  }
}

function renderInlineImage(node: TipTapNode, key: string, allowPhotoComments: boolean): React.ReactNode {
  const assetId = (node.attrs as { assetId?: unknown } | undefined)?.assetId;
  const alt = (node.attrs as { alt?: unknown } | undefined)?.alt;
  if (typeof assetId !== "string" || assetId.length === 0 || typeof alt !== "string") {
    return null;
  }
  return (
    <figure key={key} className="my-6">
      <span className="block w-full overflow-hidden rounded-lg bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/media/${assetId}`}
          alt={alt}
          loading="lazy"
          className="h-auto w-full object-cover"
        />
      </span>
      {allowPhotoComments && (
        <figcaption className="mt-2">
          <Link href={`/photos/${encodeURIComponent(assetId)}#commentaires`} className="text-sm font-medium text-primary underline underline-offset-2">
            Commenter cette image
          </Link>
        </figcaption>
      )}
    </figure>
  );
}

/** Rendu sûr du corps TipTap : aucun HTML injecté ne s'exécute. */
export function ArticleBody({ doc, className, allowPhotoComments = false }: { doc: TipTapDoc; className?: string; allowPhotoComments?: boolean }): React.JSX.Element {
  return (
    <div className={cn("prose-reading", className)}>
      {doc.content?.map((node, index) => renderNode(node, `n${index}`, allowPhotoComments)) ?? null}
    </div>
  );
}
