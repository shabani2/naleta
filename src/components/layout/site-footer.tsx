import Link from "next/link";
import { ArrowUpRight, Globe2, MapPin } from "lucide-react";

import { changeReadingLanguage } from "@/features/i18n/actions";
import { languageNames, languages, publicCopy, type Language } from "@/features/i18n/language";
import { readingLanguage } from "@/features/i18n/preference";
import { getSiteIdentity } from "@/lib/site";
import { getSocialNetworkLinks, SOCIAL_NETWORKS } from "@/lib/social-networks";
import { BrandLogo } from "./brand-logo";

const copy = {
  fr: {
    navigation: "Navigation de pied de page",
    location: "Goma, République démocratique du Congo",
    mission: "Média participatif né à Goma. Nous racontons les parcours et les initiatives des Congolaises et Congolais, en RDC et dans la diaspora.",
    newsroom: "La rédaction", ourMission: "Notre mission", method: "Comment nous travaillons",
    participation: "Participer", contribute: "Apporter mon histoire", guide: "Comment proposer un récit ?", correction: "Signaler une erreur",
    contact: "Nous joindre", contactNewsroom: "Contacter la rédaction", collaborate: "Collaborer avec Naleta", staff: "Espace de rédaction",
    social: "Réseaux sociaux", unavailable: "lien pas encore disponible",
    legal: "Mentions légales", privacy: "Confidentialité",
  },
  en: {
    navigation: "Footer navigation",
    location: "Goma, Democratic Republic of the Congo",
    mission: "A participatory publication founded in Goma. We tell the stories of Congolese people and their initiatives, at home and across the diaspora.",
    newsroom: "The newsroom", ourMission: "Our mission", method: "How we work",
    participation: "Take part", contribute: "Share my story", guide: "How to submit a story", correction: "Report an error",
    contact: "Get in touch", contactNewsroom: "Contact the newsroom", collaborate: "Work with Naleta", staff: "Newsroom sign-in",
    social: "Social media", unavailable: "link not available yet",
    legal: "Legal notice", privacy: "Privacy",
  },
  sw: {
    navigation: "Urambazaji wa kijachini",
    location: "Goma, Jamhuri ya Kidemokrasia ya Kongo",
    mission: "Chombo cha habari shirikishi kilichoanzishwa Goma. Tunasimulia safari na mipango ya Wakongo, nchini na ughaibuni.",
    newsroom: "Uhariri", ourMission: "Dhamira yetu", method: "Jinsi tunavyofanya kazi",
    participation: "Shiriki", contribute: "Wasilisha hadithi yangu", guide: "Jinsi ya kuwasilisha hadithi", correction: "Ripoti kosa",
    contact: "Wasiliana nasi", contactNewsroom: "Wasiliana na wahariri", collaborate: "Shirikiana na Naleta", staff: "Ingia katika eneo la uhariri",
    social: "Mitandao ya kijamii", unavailable: "kiungo bado hakipatikani",
    legal: "Taarifa za kisheria", privacy: "Faragha",
  },
} satisfies Record<Language, Record<string, string>>;

type Network = (typeof SOCIAL_NETWORKS)[number]["key"];
const networkGlyphs = {
  facebook: <path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.8a21 21 0 0 0-2.4-.1c-2.5 0-4.2 1.5-4.2 4.3v2H8v3h2.7v8z" fill="currentColor" />,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="17" cy="7" r="1" fill="currentColor" /></>,
  youtube: <><rect x="2" y="5.5" width="20" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></>,
  tiktok: <path d="M14.3 3h2.8a5 5 0 0 0 4.4 4.4v2.8a7.8 7.8 0 0 1-4.4-1.5V16a5.2 5.2 0 1 1-5.2-5.2c.4 0 .8 0 1.2.1v2.9a2.5 2.5 0 1 0 1.2 2.2z" fill="currentColor" />,
  linkedin: <path d="M5.6 3.4a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM4 9h3.2v11H4zm6 0h3v1.5a3.8 3.8 0 0 1 3.4-1.9c2.6 0 3.9 1.7 3.9 4.8V20H17v-5.9c0-1.6-.4-2.5-1.7-2.5-1.5 0-2.1 1-2.1 2.5V20H10z" fill="currentColor" />,
  x: <path d="M4 4h4.5l4.2 5.6L17.5 4h2l-5.9 6.9L20 20h-4.5l-4.6-6.3L5.5 20h-2L10 12.4zm2.4 1.2 9.8 13.6h1.4L7.8 5.2z" fill="currentColor" />,
} satisfies Record<Network, React.JSX.Element>;

const linkClass = "inline-flex min-h-9 max-w-full items-center rounded text-night-foreground/80 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const socialClass = "inline-flex size-11 items-center justify-center rounded-md border";

export async function SiteFooter(): Promise<React.JSX.Element> {
  const [site, language] = await Promise.all([getSiteIdentity(), readingLanguage()]);
  const text = copy[language];
  const profiles = getSocialNetworkLinks(site.socialLinks);

  return (
    <footer className="bg-night text-night-foreground" lang={language}>
      <div className="mx-auto grid w-full max-w-[1280px] gap-x-10 gap-y-8 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)] md:px-6">
        <div>
          <BrandLogo className="w-auto" />
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />{text.location}
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-night-foreground/80">
            {text.mission}
          </p>
        </div>

        <nav aria-label={text.navigation} className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <h2 className="font-display text-base font-semibold">{text.newsroom}</h2>
            <ul className="mt-2 text-sm">
              <li><Link className={linkClass} href="/a-propos#mission">{text.ourMission}</Link></li>
              <li><Link className={linkClass} href="/equipe">{publicCopy[language].team}</Link></li>
              <li><Link className={linkClass} href="/a-propos#methode">{text.method}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold">{text.participation}</h2>
            <ul className="mt-2 text-sm">
              <li><Link className={`${linkClass} gap-1 font-semibold text-[#ffd180] hover:text-[#ffe6b4]`} href="/apporter-mon-histoire">
                {text.contribute}<ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
              </Link></li>
              <li><Link className={linkClass} href="/contact#proposer-un-recit">{text.guide}</Link></li>
              <li><Link className={linkClass} href="/contact#signaler-une-erreur">{text.correction}</Link></li>
            </ul>
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <h2 className="font-display text-base font-semibold">{text.contact}</h2>
            <ul className="mt-2 text-sm">
              <li><Link className={linkClass} href="/contact#contact-direct">{text.contactNewsroom}</Link></li>
              <li><Link className={linkClass} href="/contact#collaborer-avec-naleta">{text.collaborate}</Link></li>
            </ul>
            {site.contactEmail && (
              <a className={`${linkClass} [overflow-wrap:anywhere] text-sm`} href={`mailto:${site.contactEmail}`}>
                {site.contactEmail}
              </a>
            )}
            <ul aria-label={text.social} role="list" className="mt-3 flex flex-wrap gap-2">
              {SOCIAL_NETWORKS.map(({ key, label }) => {
                const url = profiles[key];
                const glyph = <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24">{networkGlyphs[key]}</svg>;
                return <li key={key}>
                  {url ? (
                    <a aria-label={label} title={label} href={url} rel="noopener noreferrer" target="_blank"
                      className={`${socialClass} border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
                      {glyph}
                    </a>
                  ) : (
                    <span title={`${label} : ${text.unavailable}`} className={`${socialClass} border-white/15 text-night-foreground/70`}>
                      {glyph}<span className="sr-only">{label} : {text.unavailable}</span>
                    </span>
                  )}
                </li>;
              })}
            </ul>
          </div>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-4 text-xs text-night-foreground/80 md:px-6">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <ul className="flex flex-wrap gap-x-4">
            <li><Link className={linkClass} href="/mentions-legales">{text.legal}</Link></li>
            <li><Link className={linkClass} href="/confidentialite">{text.privacy}</Link></li>
            <li><Link className={linkClass} href="/connexion">{text.staff}</Link></li>
          </ul>
          <form action={changeReadingLanguage} aria-label={publicCopy[language].language} className="flex items-center gap-1">
            <Globe2 className="mr-1 size-4" aria-hidden="true" />
            {languages.map((value) => (
              <button key={value} type="submit" name="language" value={value} lang={value}
                aria-label={languageNames[value]} aria-pressed={value === language}
                className="size-11 rounded-md border border-transparent font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-pressed:border-white/30 aria-pressed:bg-white/10">
                {value.toUpperCase()}
              </button>
            ))}
          </form>
        </div>
      </div>
    </footer>
  );
}
