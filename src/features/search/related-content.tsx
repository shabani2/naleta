import { relatedPublished } from "./service";
import { SearchResultCard } from "./result-card";
import type { ContentType } from "./schemas";

export async function RelatedContent({ type, id }: { type: ContentType; id: string }): Promise<React.JSX.Element | null> {
  const items = await relatedPublished(type, id);
  if (!items.length) return null;
  return <aside aria-label="Poursuivre la lecture" className="mx-auto mt-14 max-w-[1280px] border-t pt-8"><h2 className="font-display text-2xl font-bold tracking-tight">Poursuivre la lecture</h2><ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{items.map((item) => <SearchResultCard key={`${item.type}-${item.id}`} item={item} />)}</ul></aside>;
}
