import { Skeleton } from "@/components/ui/skeleton";

export default function HistoiresLoading(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6" aria-label="Chargement des histoires">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-2 h-5 w-96" />
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-7 w-20" />
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
