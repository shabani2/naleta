type SitemapSource = { id: string; slug: string; updatedAt: Date };
const BATCH_SIZE = 500;

/** Parcourt tout le catalogue sans OFFSET ni chargement des corps éditoriaux. */
export async function collectSitemapEntries<T extends SitemapSource>(
  read: (afterId: string | undefined, take: number) => Promise<T[]>,
): Promise<T[]> {
  const entries: T[] = [];
  let afterId: string | undefined;
  while (true) {
    const batch = await read(afterId, BATCH_SIZE);
    entries.push(...batch);
    if (batch.length < BATCH_SIZE) return entries;
    afterId = batch.at(-1)!.id;
  }
}
