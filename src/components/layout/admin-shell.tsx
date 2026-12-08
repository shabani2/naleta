"use client";

import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./admin-workspace.module.css";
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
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
  const path = usePathname();
  const visible = (href: string) => href === "/admin" ? path === href : path === href || path.startsWith(href + "/");
  const groups = [
    { title: "Vue d’ensemble", items: NAV.slice(0, 1) },
    { title: "Rédaction", items: NAV.slice(1, 4) },
    { title: "Participation", items: NAV.slice(4, 7) },
    { title: "Gestion", items: NAV.slice(7) },
  ];
  const initials = user.displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const nav = (
    <nav aria-label="Administration">
      {groups.map(({ title, items }) => {
        const links = items.filter((item) => !item.adminOnly || user.role === "ADMIN");
        if (!links.length) return null;
        return <div key={title}>
          <span className={styles.navGroupLabel}>{title}</span>
          <ul className="space-y-0.5">
            {links.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={styles.navLink} onClick={() => setOpen(false)}
                  aria-current={visible(item.href) ? (path === item.href ? "page" : "location") : undefined}>
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>;
      })}
      <div className="mt-4 border-t border-white/20 pt-3">
        <Link href="/" target="_blank" rel="noopener" className={styles.navLink} onClick={() => setOpen(false)}>
          <Newspaper className="size-4 shrink-0" aria-hidden="true" />
          Voir le site <span className="sr-only">(nouvel onglet)</span>
        </Link>
      </div>
    </nav>
  );

  return (
    <div className={`${styles.shell} flex min-h-screen flex-col lg:flex-row`}>
      <aside className={`${styles.sidebar} hidden w-64 shrink-0 flex-col gap-4 border-r border-white/15 px-4 py-5 lg:flex`} aria-label="Panneau latéral">
        <Link href="/admin" aria-label="Naleta Story — administration"><BrandLogo className="w-48" decorative /><span className={`${styles.sidebarLabel} mt-1 block text-sm font-medium`}>Administration</span></Link>
        {nav}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`${styles.topbar} flex h-16 items-center justify-between gap-3 border-b px-4 md:px-6`}>
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" className="lg:hidden" aria-label="Ouvrir la navigation d'administration">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" aria-label="Navigation d'administration" className={styles.drawer}>
                <SheetHeader>
                  <SheetTitle>Administration</SheetTitle>
                  <SheetDescription className="sr-only">Navigation des espaces de travail de Naleta.</SheetDescription>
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
        <main id="contenu" className="mx-auto w-full max-w-[1480px] min-w-0 flex-1 p-4 md:p-6 xl:p-8">{children}</main>
      </div>
    </div>
  );
}
