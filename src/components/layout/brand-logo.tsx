import Image from "next/image";
import { cn } from "@/lib/utils";

/** Icône vectorielle fournie et nom de marque lisible à petite taille. */
export function BrandLogo({ className, decorative = false }: { className?: string; decorative?: boolean }): React.JSX.Element {
  return (
    <span className={cn("inline-flex w-40 shrink-0 items-center gap-2", className)} aria-hidden={decorative || undefined}>
      <Image src="/icon.svg" alt="" width={48} height={48} className="size-10 shrink-0 rounded-md" />
      <span className="font-display text-lg font-bold leading-tight tracking-tight">
        Naleta{" "}<span className="block text-sm font-medium tracking-wide">Story</span>
      </span>
    </span>
  );
}
