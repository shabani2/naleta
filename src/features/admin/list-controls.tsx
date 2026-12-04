import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function FilterField({ name, label, value = "", type = "text" }: { name: string; label: string; value?: string; type?: string }) {
  return <div className="space-y-2"><Label htmlFor={`filter-${name}`}>{label}</Label><Input id={`filter-${name}`} name={name} type={type} defaultValue={value} maxLength={100} /></div>;
}
export function AdminPagination({ base, params, page, pages }: { base: string; params: Record<string, string | undefined>; page: number; pages: number }) {
  const href = (p: number) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(params)) if (v && k !== "page") q.set(k, v); q.set("page", String(p)); return `${base}?${q}`; };
  return <nav aria-label="Pagination" className="flex flex-wrap items-center gap-4"><p className="text-sm">Page {page} sur {pages}</p>{page > 1 && <Button asChild variant="outline"><Link href={href(page - 1)}>Afficher la page précédente</Link></Button>}{page < pages && <Button asChild variant="outline"><Link href={href(page + 1)}>Afficher la page suivante</Link></Button>}</nav>;
}
