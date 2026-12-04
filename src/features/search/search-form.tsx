"use client";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { PROVINCES } from "@/features/portraits/schemas";
import { type SearchFilters } from "./schemas";

interface Category { slug: string; name: string }
function Filters({ filters, categories, prefix }: { filters: SearchFilters; categories: Category[]; prefix: string }): React.JSX.Element {
  const [type, setType] = useState(filters.type ?? "all");
  const [category, setCategory] = useState(filters.categorie ?? "all");
  const [province, setProvince] = useState(filters.province ?? "all");
  const [sort, setSort] = useState(filters.tri);
  const fields = [
    { name: "type", label: "Type de contenu", value: type, change: setType, options: [{ value: "all", label: "Tous les contenus" }, { value: "article", label: "Histoires" }, { value: "portrait", label: "Portraits" }, { value: "video", label: "Vidéos" }] },
    { name: "categorie", label: "Rubrique", value: category, change: setCategory, options: [{ value: "all", label: "Toutes les rubriques" }, ...categories.map((item) => ({ value: item.slug, label: item.name }))] },
    { name: "province", label: "Province des portraits", value: province, change: setProvince, options: [{ value: "all", label: "Toutes les provinces" }, ...PROVINCES.map((value) => ({ value, label: value }))] },
    { name: "tri", label: "Trier les résultats", value: sort, change: (value: string) => setSort(value as SearchFilters["tri"]), options: [{ value: "pertinence", label: "Par pertinence" }, { value: "recent", label: "Les plus récents" }] },
  ];
  return <>
    {fields.map((field) => <div key={field.name} className="min-w-0 space-y-2">
      <Label htmlFor={`${prefix}-${field.name}`}>{field.label}</Label>
      <input type="hidden" name={field.name} value={field.value === "all" ? "" : field.value} />
      <Select value={field.value} onValueChange={field.change}>
        <SelectTrigger id={`${prefix}-${field.name}`} aria-describedby={field.name === "province" ? `${prefix}-province-hint` : undefined}><SelectValue /></SelectTrigger>
        <SelectContent>{field.options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
      </Select>
      {field.name === "province" && <p id={`${prefix}-province-hint`} className="text-sm text-muted-foreground">Une province limite les résultats aux portraits localisés.</p>}
    </div>)}
  </>;
}
export function SearchForm({ filters, categories, error }: { filters: SearchFilters; categories: Category[]; error?: boolean }): React.JSX.Element {
  return <div className="mt-8">
    <form action="/recherche" method="get" aria-label="Rechercher dans les récits" className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="search-query">Que recherchez-vous ?</Label>
        <div className="flex gap-2"><Input id="search-query" name="q" type="search" defaultValue={filters.q} maxLength={100} placeholder="Un talent, une initiative, un sujet…" aria-invalid={error || undefined} aria-describedby="search-query-hint" className="min-w-0 bg-card" /><Button type="submit" className="shrink-0"><Search aria-hidden="true" className="h-4 w-4" /><span className="sr-only sm:not-sr-only">Rechercher</span></Button></div>
        <p id="search-query-hint" className="text-sm text-muted-foreground">De 2 à 100 caractères. Laissez le champ vide pour parcourir les publications.</p>
      </div>
      <div className="hidden grid-cols-4 gap-4 lg:grid"><Filters filters={filters} categories={categories} prefix="desktop" /></div>
      <div className="hidden lg:block"><Button type="submit" variant="outline">Appliquer les filtres</Button></div>
    </form>
    <div className="mt-4 lg:hidden">
      <Sheet><SheetTrigger asChild><Button variant="outline"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Filtrer les résultats</Button></SheetTrigger>
        <SheetContent className="overflow-y-auto" side="right"><SheetHeader><SheetTitle>Filtrer les résultats</SheetTitle><SheetDescription>Combinez le type, la rubrique et la province.</SheetDescription></SheetHeader>
          <form action="/recherche" method="get" className="mt-6 space-y-5" aria-label="Filtrer la recherche">
            <input type="hidden" name="q" value={filters.q} /><Filters filters={filters} categories={categories} prefix="mobile" /><Button type="submit" className="w-full">Appliquer les filtres</Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  </div>;
}
