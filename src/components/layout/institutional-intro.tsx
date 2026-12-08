import Image from "next/image";
import Link from "next/link";
import styles from "./institutional-intro.module.css";

const sections = [
  { href: "/a-propos", label: "À propos" },
  { href: "/equipe", label: "Notre équipe" },
  { href: "/contact", label: "Contactez-nous" },
] as const;

export function InstitutionalIntro({ current, title, intro, illustration, children }: {
  current: typeof sections[number]["href"];
  title: string;
  intro: string;
  illustration?: { src: string; alt: string };
  children?: React.ReactNode;
}) {
  return (
    <>
      <nav aria-label="Découvrir Naleta" className="mb-4 flex flex-wrap gap-2">
        {sections.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
            className="rounded-full border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary">
            {label}
          </Link>
        ))}
      </nav>
      <div className={`overflow-hidden rounded-2xl bg-night text-night-foreground ${styles.enter} ${illustration ? "grid lg:grid-cols-2" : ""}`}>
        <div className="px-6 py-9 sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-night-foreground/80">Naleta Story</p>
          <h1 className="mt-3 max-w-4xl font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-night-foreground/90 sm:text-lg">{intro}</p>
          {children}
        </div>
        {illustration && <div className="relative aspect-[2/1] lg:aspect-auto lg:min-h-[300px]">
          <Image src={illustration.src} alt={illustration.alt} fill sizes="(min-width: 1280px) 640px, (min-width: 1024px) 50vw, 100vw" preload className="object-cover" />
        </div>}
      </div>
    </>
  );
}
