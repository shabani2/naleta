"use client";

import { useRouter } from "next/navigation";

export function CategorySelect({
  categories,
  value,
  base,
}: {
  categories: { id: string; name: string }[];
  value: string;
  base: string;
}): React.JSX.Element {
  const router = useRouter();
  return (
    <label className="ml-2 inline-flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Rubrique</span>
      <select
        className="min-h-10 rounded-md border border-input bg-background px-2 text-sm"
        defaultValue={value}
        onChange={(event) => {
          const url = new URL(base, window.location.origin);
          const statut = new URLSearchParams(window.location.search).get("statut");
          if (statut) url.searchParams.set("statut", statut);
          if (event.target.value) url.searchParams.set("categorie", event.target.value);
          router.push(`${url.pathname}${url.search}`);
        }}
        aria-label="Filtrer par rubrique"
      >
        <option value="">Toutes</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </label>
  );
}
