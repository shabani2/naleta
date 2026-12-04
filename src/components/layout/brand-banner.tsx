import Image from "next/image";
import { BRAND_BANNER } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandBanner({ className, eager = false }: { className?: string; eager?: boolean }): React.JSX.Element {
  return (
    <Image
      src={BRAND_BANNER.url}
      alt={BRAND_BANNER.alt}
      width={BRAND_BANNER.width}
      height={BRAND_BANNER.height}
      sizes="(max-width: 768px) calc(100vw - 32px), (max-width: 1280px) calc(100vw - 48px), 1232px"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      className={cn("h-auto w-full rounded-xl", className)}
    />
  );
}
