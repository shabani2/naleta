import Image from "next/image";
import { cn } from "@/lib/utils";

/** Le fichier fourni reste intact ; le cadre masque seulement ses grandes marges. */
export function BrandLogo({ className, decorative = false }: { className?: string; decorative?: boolean }): React.JSX.Element {
  return (
    <span className={cn("relative block aspect-[20/7] w-40 shrink-0 overflow-hidden rounded-md bg-night", className)}>
      <Image
        src="/brand/naleta-story.jpg"
        alt={decorative ? "" : "Naleta Story"}
        width={1200}
        height={400}
        sizes="(max-width: 640px) 400px, 600px"
        className="absolute left-[-70%] top-[-64%] h-auto w-[240%] max-w-none"
      />
    </span>
  );
}