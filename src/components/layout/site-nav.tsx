"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Search, BookOpen, LayoutDashboard } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

interface NavCategory {
  slug: string;
  name: string;
}

const STATIC_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/histoires", label: "Histoires" },
  { href: "/portraits", label: "Portraits" },
  { href: "/videos", label: "Vidéos" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export function SiteNav({
  categories,
  isStaff,
}: {
  categories: NavCategory[];
  isStaff: boolean;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const links = [
    ...STATIC_LINKS.slice(0, 2),
    ...categories.slice(0, 4).map((c) => ({ href: `/histoires?categorie=${c.slug}`, label: c.name })),
    ...STATIC_LINKS.slice(2),
  ];
  const cta = { href: "/apporter-mon-histoire", label: "Apporter mon histoire" };
  return (
    <>
      <nav aria-label="Navigation principale" className="hidden items-center gap-1 xl:flex">
        {STATIC_LINKS.filter((link) => ["/histoires", "/portraits", "/videos"].includes(link.href)).map((link) => (
          <Button key={link.href + link.label} variant="ghost" asChild className="px-3 text-night-foreground hover:bg-white/10 hover:text-white">
            <Link href={link.href}>{link.label}</Link>
          </Button>
        ))}
        {categories.length > 0 && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-night-foreground hover:bg-white/10 hover:text-white" aria-label="Parcourir les rubriques"><BookOpen className="h-4 w-4" aria-hidden="true" /></Button></DropdownMenuTrigger><DropdownMenuContent>{categories.map((category) => <DropdownMenuItem key={category.slug} asChild><Link href={`/histoires?categorie=${category.slug}`}>{category.name}</Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}
        <form action="/recherche" method="get" role="search" className="flex w-48 shrink-0 items-center gap-1">
          <Label htmlFor="header-search" className="sr-only">Rechercher dans la bibliothèque</Label>
          <Input id="header-search" name="q" type="search" maxLength={100} placeholder="Rechercher…" className="min-w-0 border-white/30 bg-night text-white placeholder:text-white/70" />
          <Button type="submit" variant="ghost" size="icon" aria-label="Lancer la recherche" className="shrink-0 text-white hover:bg-white/10 hover:text-white"><Search className="h-4 w-4" aria-hidden="true" /></Button>
        </form>
        <Button variant="accent" asChild>
          <Link href={cta.href}>{cta.label}</Link>
        </Button>
        {isStaff && (
          <Button variant="ghost" size="icon" asChild className="text-white hover:bg-white/10 hover:text-white">
            <Link href="/admin" aria-label="Ouvrir l’administration"><LayoutDashboard className="h-5 w-5" aria-hidden="true" /></Link>
          </Button>
        )}
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" className="text-night-foreground hover:bg-white/10 xl:hidden" aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" aria-label="Menu de navigation">
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <form action="/recherche" method="get" role="search" className="my-5 flex items-end gap-2">
            <div className="min-w-0 flex-1 space-y-2"><Label htmlFor="mobile-search">Rechercher un récit</Label><Input id="mobile-search" name="q" type="search" maxLength={100} placeholder="Un sujet, un talent…" /></div>
            <Button type="submit" size="icon" aria-label="Lancer la recherche"><Search className="h-4 w-4" aria-hidden="true" /></Button>
          </form>
          <nav aria-label="Navigation mobile" className="flex flex-col gap-1">
            {links.map((link) => (
              <Button key={link.href + link.label} variant="ghost" asChild className="justify-start" onClick={() => setOpen(false)}>
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
            <Button variant="accent" asChild className="justify-start" onClick={() => setOpen(false)}>
              <Link href={cta.href}>{cta.label}</Link>
            </Button>
            {isStaff && (
              <Button variant="accent" asChild onClick={() => setOpen(false)}>
                <Link href="/admin">Administration</Link>
              </Button>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
