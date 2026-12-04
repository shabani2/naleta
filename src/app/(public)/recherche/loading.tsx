import { Skeleton } from "@/components/ui/skeleton";
export default function Loading(): React.JSX.Element {
  return <div role="status" aria-label="Recherche en cours" className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-10 md:px-6"><Skeleton className="h-12 w-3/4" /><Skeleton className="h-12 w-full" /><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((key) => <Skeleton key={key} className="h-64 w-full" />)}</div><span className="sr-only">Recherche en cours…</span></div>;
}
