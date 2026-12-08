import Link from "next/link";

import { getSiteIdentity } from "@/lib/site";
import { BrandLogo } from "./brand-logo";

export async function SiteFooter(): Promise<React.JSX.Element> {
  const site = await getSiteIdentity();
  return (
    <footer className="bg-night text-night-foreground">
      <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-12 sm:grid-cols-2 md:px-6 lg:grid-cols-3">
        <div>
          <BrandLogo className="w-56" />
          <p className="mt-1 text-sm text-night-foreground/80">{site.tagline}</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-night-foreground/70">
            {site.mission}
          </p>
        </div>
        <nav aria-label="Navigation de pied de page">
          <p className="text-sm font-semibold uppercase tracking-wide text-night-foreground/60">
            Explorer
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:underline" href="/">Accueil</Link></li>
            <li><Link className="hover:underline" href="/recherche">Rechercher un récit</Link></li>
            <li><Link className="hover:underline" href="/histoires">Histoires</Link></li>
            <li><Link className="hover:underline" href="/portraits">Portraits</Link></li>
            <li><Link className="hover:underline" href="/videos">Vidéos</Link></li>
            <li><Link className="hover:underline" href="/apporter-mon-histoire">Apporter mon histoire</Link></li>
            <li><Link className="hover:underline" href="/a-propos">À propos</Link></li>
            <li><Link className="hover:underline" href="/equipe">Notre équipe</Link></li>
            <li><Link className="hover:underline" href="/contact">Contactez-nous</Link></li>
            <li><Link className="hover:underline" href="/mentions-legales">Mentions légales</Link></li>
            <li><Link className="hover:underline" href="/confidentialite">Confidentialité</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-night-foreground/60">
            Contact
          </p>
          {site.contactEmail ? (
            <p className="mt-3 text-sm">
              <a className="hover:underline" href={`mailto:${site.contactEmail}`}>
                {site.contactEmail}
              </a>
            </p>
          ) : (
            <p className="mt-3 text-sm text-night-foreground/70">
              Coordonnées en cours de validation : revenez bientôt.
            </p>
          )}
          <p className="mt-4 text-sm text-night-foreground/60">
            <Link className="hover:underline" href="/connexion">Espace de rédaction</Link>
          </p>
          {site.socialLinks.length > 0 && <ul className="mt-4 space-y-2 text-sm">{site.socialLinks.map((link) => <li key={link.url}><a className="hover:underline" href={link.url} rel="noopener noreferrer" target="_blank">{link.label}</a></li>)}</ul>}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto w-full max-w-[1280px] px-4 py-4 text-xs text-night-foreground/60 md:px-6">
          © {new Date().getFullYear()} {site.name} — {site.tagline}
        </p>
      </div>
    </footer>
  );
}
