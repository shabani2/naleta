import { Skeleton } from "@/components/ui/skeleton";

export default function Loading(): React.JSX.Element {
  return <div role="status" aria-label="Chargement des propositions" className="space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-48 w-full" /><span className="sr-only">Chargement des propositions…</span></div>;
}
