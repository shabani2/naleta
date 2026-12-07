"use client";

import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { useState } from "react";
import { LayoutDashboard, FileText, Clapperboard, Images, Inbox, FolderOpen, LogOut, Menu, Newspaper, Users, Settings, ShieldCheck, KeyRound, MessageSquare } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { logoutAction } from "@/app/(auth)/connexion/actions";

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/articles", label: "Articles", icon: FileText, adminOnly: false },
  { href: "/admin/portraits", label: "Portraits", icon: Users, adminOnly: false },
  { href: "/admin/videos", label: "Vidéos", icon: Clapperboard, adminOnly: false },
  { href: "/admin/medias", label: "Médias", icon: Images, adminOnly: false },
  { href: "/admin/contributions", label: "Contributions", icon: Inbox, adminOnly: false },
  { href: "/admin/commentaires", label: "Commentaires", icon: MessageSquare, adminOnly: false },
  { href: "/admin/categories", label: "Catégories", icon: FolderOpen, adminOnly: true },
  { href: "/admin/utilisateurs", label: "Comptes internes", icon: KeyRound, adminOnly: true },
  { href: "/admin/audit", label: "Journal d’audit", icon: ShieldCheck, adminOnly: true },
  { href: "/admin/parametres", label: "Paramètres", icon: Settings, adminOnly: true },
];

export function AdminShell({
  user,
  children,
}: {
  user: { displayName: string; email: string; role: string };
  children: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const links = NAV.filter((item) => !item.adminOnly || user.role === "ADMIN");
  const initials = user.displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const nav = (
    <nav aria-label="Administration" className="flex flex-col gap-1">
      {links.map((item) => (
        <Button key={item.href} variant="ghost" asChild className="justify-start" onClick={() => setOpen(false)}>
          <Link href={item.href}>
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </Link>
        </Button>
      ))}
      <Button variant="ghost" asChild className="justify-start" onClick={() => setOpen(false)}>
        <Link href="/" target="_blank" rel="noopener">
          <Newspaper className="h-4 w-4" aria-hidden />
          Voir le site
        </Link>
      </Button>
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r bg-card p-6 lg:flex" aria-label="Panneau latéral">
        <Link href="/admin" aria-label="Naleta Story — administration"><BrandLogo className="w-48" decorative /><span className="mt-2 block text-sm font-medium">Administration</span></Link>
        {nav}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b bg-card px-4 md:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" className="lg:hidden" aria-label="Ouvrir la navigation d'administration">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" aria-label="Navigation d'administration">
                <SheetHeader>
                  <SheetTitle>Administration</SheetTitle>
                </SheetHeader>
                {nav}
              </SheetContent>
            </Sheet>
            <Link href="/admin" className="lg:hidden" aria-label="Naleta Story — administration"><BrandLogo className="w-32" decorative /></Link>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2" aria-label={`Compte de ${user.displayName}`}>
                <Avatar>
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-40 truncate text-sm sm:inline">{user.displayName}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <span className="block truncate">{user.displayName}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {user.role === "ADMIN" ? "Administrateur" : "Rédacteur"}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link href="/compte/mot-de-passe">Changer le mot de passe</Link></DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  void logoutAction();
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden />
                Se déconnecter
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main id="contenu" className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
