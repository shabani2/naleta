import {
  BriefcaseBusiness, Camera, Code, Music2, ExternalLink, Globe, Link2,
  Mail, MapPin, MessageCircle, Phone, Play, Radio, Send, UsersRound,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CONTACT_CHANNEL_KEYS, CONTACT_CHANNELS, publicEmailHref, publicTelephoneHref,
  type ContactChannel, type PortraitContactFields,
} from "@/features/portraits/contact";

const icons: Record<ContactChannel, LucideIcon> = {
  website: Globe, facebook: UsersRound, linkedin: BriefcaseBusiness, x: Radio,
  instagram: Camera, youtube: Play, tiktok: Music2, whatsapp: MessageCircle,
  telegram: Send, github: Code,
};

export function PortraitContact({ contact }: { contact: PortraitContactFields }): React.JSX.Element {
  return (
    <section aria-labelledby="portrait-contact" className="mt-6 min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <h2 id="portrait-contact" className="font-display text-lg font-semibold">Coordonnées publiques</h2>
      <ul className="mt-3 flex min-w-0 flex-wrap items-start gap-2">
        {CONTACT_CHANNEL_KEYS.map((key) => {
          const url = contact[key];
          const Icon = icons[key];
          return url && (
            <li key={key}>
              <Button asChild variant="outline" size="sm" className="min-h-11">
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <Icon aria-hidden="true" />{CONTACT_CHANNELS[key].label}
                  <ExternalLink aria-hidden="true" />
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
              </Button>
            </li>
          );
        })}
        {contact.otherLabel && contact.otherUrl && (
          <li className="min-w-0 max-w-full">
            <Button asChild variant="outline" size="sm" className="min-h-11 max-w-full whitespace-normal text-left">
              <a href={contact.otherUrl} target="_blank" rel="noopener noreferrer">
                <Link2 aria-hidden="true" /><span className="break-all">{contact.otherLabel}</span>
                <ExternalLink aria-hidden="true" />
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            </Button>
          </li>
        )}
        {contact.phone && (
          <li className="max-w-full">
            <Button asChild variant="outline" size="sm" className="min-h-11 max-w-full whitespace-normal text-left">
              <a href={publicTelephoneHref(contact.phone)}><Phone aria-hidden="true" /><span className="break-words"><span className="sr-only">Appeler : </span>{contact.phone}</span></a>
            </Button>
          </li>
        )}
        {contact.email && (
          <li className="max-w-full">
            <Button asChild variant="outline" size="sm" className="min-h-11 max-w-full whitespace-normal text-left">
              <a href={publicEmailHref(contact.email)}><Mail aria-hidden="true" /><span className="min-w-0 break-all"><span className="sr-only">Écrire à </span>{contact.email}</span></a>
            </Button>
          </li>
        )}
        {contact.address && (
          <li className="flex w-full min-w-0 gap-2 pt-2 text-sm leading-relaxed">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 whitespace-pre-line break-words"><strong className="block">Adresse professionnelle</strong>{contact.address}</p>
          </li>
        )}
      </ul>
    </section>
  );
}
