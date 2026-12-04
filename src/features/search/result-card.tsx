import Link from "next/link";
import { FileText, UserRound, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TYPE_LABELS } from "./schemas";
import { contentHref, type SearchItem } from "./service";

const icons = { article: FileText, portrait: UserRound, video: Play };
export function SearchResultCard({ item }: { item: SearchItem }): React.JSX.Element {
  const Icon = icons[item.type];
  return <li className="min-w-0 border-b pb-6">
    <Link href={contentHref(item)} className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
      <div className="relative mb-4 flex aspect-video items-center justify-center overflow-hidden rounded-md bg-muted">
        {item.mediaId ? <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/media/${encodeURIComponent(item.mediaId)}`} alt={item.alt ?? ""} loading="lazy" className="h-full w-full object-cover" />
        </> : <Icon className="h-9 w-9 text-muted-foreground" aria-hidden="true" />}
        <Badge variant="secondary" className="absolute bottom-3 left-3">{TYPE_LABELS[item.type]}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{item.categoryName ?? "Récit"}{item.province ? ` · ${item.province}` : ""}</p>
      <h2 className="mt-2 break-words font-display text-xl font-semibold leading-snug group-hover:underline">{item.title}</h2>
      <p className="mt-3 line-clamp-3 break-words text-sm leading-relaxed text-muted-foreground">{item.excerpt}</p>
      <time dateTime={item.publishedAt.toISOString()} className="mt-3 block text-sm text-muted-foreground">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Kinshasa" }).format(item.publishedAt)}</time>
    </Link>
  </li>;
}
