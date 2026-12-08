"use client";

import Link from "next/link";
import { publicCopy, type Language } from "@/features/i18n/language";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Menu, Search, BookOpen, LayoutDashboard, ChevronDown, X } from "lucide-react";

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
  { href: "/contact", label: "Contact" },
  { href: "/a-propos", label: "À propos" },
  { href: "/equipe", label: "Notre équipe" },
];

export function SiteNav({
  categories,
  isStaff,
  language = "fr",
  languageControl,
}: {
  categories: NavCategory[];
  isStaff: boolean;
  language?: Language;
  languageControl: ReactNode;
}): React.JSX.Element {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const restoreSearchFocus = useRef(false);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
    else if (restoreSearchFocus.current) {
      restoreSearchFocus.current = false;
      searchTrigger.current?.focus();
    }
  }, [searchOpen]);

  function closeSearch(restoreFocus: boolean): void {
    restoreSearchFocus.current = restoreFocus;
    setSearchError(false);
    setSearchOpen(false);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const term = searchInput.current?.value.trim() ?? "";
    if (term.length < 2) {
      setSearchError(true);
      searchInput.current?.focus();
      return;
    }
    closeSearch(false);
    router.push("/recherche?" + new URLSearchParams({ q: term }).toString());
  }
  const copy = publicCopy[language];
  const labels: Record<string, string> = { "/": copy.home, "/histoires": copy.stories, "/portraits": copy.portraits, "/videos": copy.videos, "/contact": copy.contact, "/a-propos": copy.about, "/equipe": copy.team };
  const links = [
    ...STATIC_LINKS.slice(0, 2),
    ...categories.slice(0, 4).map((c) => ({ href: `/histoires?categorie=${c.slug}`, label: c.name })),
    ...STATIC_LINKS.slice(2),
  ];
  const cta = { href: "/apporter-mon-histoire", label: "Apporter mon histoire" };
  return (
    <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
      {!searchOpen && languageControl}
      <nav aria-label="Navigation principale" hidden={searchOpen} className={searchOpen ? "hidden" : "hidden items-center gap-1 xl:flex"}>
        {STATIC_LINKS.filter((link) => ["/histoires", "/portraits", "/videos"].includes(link.href)).map((link) => (
          <Button key={link.href + link.label} variant="ghost" asChild className="px-3 text-night-foreground hover:bg-white/10 hover:text-white">
            <Link href={link.href}>{labels[link.href] ?? link.label}</Link>
          </Button>
        ))}
        {categories.length > 0 && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-night-foreground hover:bg-white/10 hover:text-white" aria-label="Parcourir les rubriques"><BookOpen className="h-4 w-4" aria-hidden="true" /></Button></DropdownMenuTrigger><DropdownMenuContent>{categories.map((category) => <DropdownMenuItem key={category.slug} asChild><Link href={`/histoires?categorie=${category.slug}`}>{category.name}</Link></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="px-3 text-night-foreground hover:bg-white/10 hover:text-white">
              {copy.contact} <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {STATIC_LINKS.slice(-3).map((link) => (
              <DropdownMenuItem key={link.href} asChild><Link href={link.href}>{labels[link.href] ?? link.label}</Link></DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
      <Button ref={searchTrigger} type="button" variant="ghost" size="icon" hidden={searchOpen}
        className={searchOpen ? "hidden" : "shrink-0 text-night-foreground hover:bg-white/10 hover:text-white"}
        aria-label="Ouvrir la recherche" aria-expanded={searchOpen} onClick={() => setSearchOpen(true)}>
        <Search className="h-5 w-5" aria-hidden="true" />
      </Button>
      {searchOpen && (
        <form role="search" aria-label="Recherche dans la navigation" onSubmit={submitSearch}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              closeSearch(true);
            }
          }}
          className="relative flex min-w-0 w-full max-w-md items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
          <Label htmlFor="header-search" className="sr-only">Rechercher dans la bibliothèque</Label>
          <Input ref={searchInput} id="header-search" name="q" type="search" maxLength={100}
            enterKeyHint="search" autoComplete="off" placeholder="Rechercher…"
            onChange={() => setSearchError(false)} aria-invalid={searchError || undefined}
            aria-describedby={searchError ? "header-search-error" : undefined}
            className="min-w-0 border-white/30 bg-night text-white placeholder:text-white/70" />
          <Button type="button" variant="ghost" size="icon" aria-label="Fermer la recherche"
            onClick={() => closeSearch(true)} className="shrink-0 text-white hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
          {searchError && <p id="header-search-error" role="alert" className="absolute inset-x-0 top-full mt-1 rounded-md bg-night px-3 py-2 text-xs text-white shadow">Saisissez au moins deux caractères.</p>}
        </form>
      )}
      <div className="hidden shrink-0 items-center gap-1 xl:flex">
        <Button variant="accent" asChild>
          <Link href={cta.href}>{cta.label}</Link>
        </Button>
        {isStaff && (
          <Button variant="ghost" size="icon" asChild className="text-white hover:bg-white/10 hover:text-white">
            <Link href="/admin" aria-label="Ouvrir l’administration"><LayoutDashboard className="h-5 w-5" aria-hidden="true" /></Link>
          </Button>
        )}
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button type="button" variant="ghost" hidden={searchOpen} className={searchOpen ? "hidden" : "text-night-foreground hover:bg-white/10 xl:hidden"} aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" aria-label="Menu de navigation">
          <SheetHeader>
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <nav aria-label="Navigation mobile" className="mt-5 flex flex-col gap-1">
            {links.map((link) => (
              <Button key={link.href + link.label} variant="ghost" asChild className="justify-start" onClick={() => setOpen(false)}>
                <Link href={link.href}>{labels[link.href] ?? link.label}</Link>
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
    </div>
  );
}
