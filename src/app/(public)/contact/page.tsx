import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Handshake, Mail, MessageSquareWarning } from "lucide-react";
import { InstitutionalIntro } from "@/components/layout/institutional-intro";
import { Button } from "@/components/ui/button";
import { getSiteIdentity } from "@/lib/site";
import styles from "@/components/layout/participation-editorial.module.css";

export const metadata: Metadata = { title: "Contactez-nous", description: "Joindre la rédaction de Naleta Story, proposer un récit ou signaler une correction." };

const topics = [
  { id: "proposer-un-recit", title: "Proposer une histoire", description: "Racontez une initiative ou recommandez un parcours. Le formulaire vous donne une référence pour vos échanges avec l’équipe.", icon: BookOpen, href: "/apporter-mon-histoire", cta: "Ouvrir le formulaire" },
  { id: "signaler-une-erreur", title: "Signaler une correction", description: "Indiquez le lien du contenu, le passage concerné et, si possible, une source qui permet de vérifier la correction.", icon: MessageSquareWarning, subject: "Demande de correction — Naleta Story", cta: "Écrire à la rédaction" },
  { id: "collaborer-avec-naleta", title: "Presse et partenariats", description: "Présentez votre organisation, l’objet de la demande et l’échéance si elle est déjà connue.", icon: Handshake, subject: "Presse et partenariats — Naleta Story", cta: "Contacter l’équipe" },
] as const;

export default async function ContactPage() {
  const site = await getSiteIdentity();
  const email = site.contactEmail;
  return (
    <div className={styles.page}><div className={`${styles.shell} space-y-12 md:space-y-16`}>
      <InstitutionalIntro current="/contact" title="Contactez-nous" intro="Une question, une correction ou une idée d’histoire ? Choisissez ci-dessous la voie qui correspond à votre demande." illustration={{ src: "/accueil/goma.webp", alt: "Illustration générée par IA, inspirée de Goma et du lac Kivu" }} />
      <section aria-labelledby="motif">
        <h2 id="motif" className={`${styles.rule} text-3xl font-bold sm:text-4xl`}>Pourquoi nous écrivez-vous ?</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {topics.map((topic) => (
            <article key={topic.id} id={topic.id} className={`scroll-mt-24 flex flex-col gap-3 rounded-xl p-6 ${styles.panel} ${styles.card}`}>
              <topic.icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold">{topic.title}</h3>
              <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{topic.description}</p>
              {"href" in topic ? <Button asChild variant="outline"><Link href={topic.href}>{topic.cta}</Link></Button>
                : email ? <Button asChild variant="outline"><a href={"mailto:" + email + "?subject=" + encodeURIComponent(topic.subject)}>{topic.cta}</a></Button> : <p className="text-sm font-medium text-muted-foreground">Le canal direct sera affiché dès qu’il sera disponible.</p>}
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="contact-direct" className={`${styles.panel} rounded-xl p-6 md:p-8`}>
        <h2 id="contact-direct" className="scroll-mt-24 flex items-center gap-3 font-display text-2xl font-bold">
          <Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> Contact direct
        </h2>
        {email
          ? <a href={"mailto:" + email} className="mt-3 inline-block break-all font-medium text-primary underline underline-offset-4">{email}</a>
          : <p className="mt-3 text-muted-foreground">L’adresse publique de la rédaction n’est pas encore affichée. Vous pouvez toujours proposer un récit via le formulaire.</p>}
        <p className="mt-3 text-sm text-muted-foreground">Évitez de joindre des pièces d’identité ou des coordonnées privées qui ne sont pas nécessaires à votre demande.</p>
        {site.socialLinks.length > 0 && <ul aria-label="Réseaux officiels" className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          {site.socialLinks.map((link) => <li key={link.url}>
            <a href={link.url} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{link.label}<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
          </li>)}
        </ul>}
      </section>
    </div></div>
  );
}
