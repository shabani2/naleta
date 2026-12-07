"use client";

import { useActionState, useState } from "react";
import { ContactRound } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updatePortraitContactAction } from "@/features/portraits/actions";
import {
  CONTACT_CHANNEL_KEYS, CONTACT_CHANNELS, CONTACT_URL_MAX,
  type ContactField, type PortraitContactFields,
} from "@/features/portraits/contact";

export function PortraitContactForm({ id, version, initial, published }: {
  id: string;
  version: number;
  initial: { fields: PortraitContactFields; confirmedPublic: boolean };
  published: boolean;
}): React.JSX.Element {
  const [fields, setFields] = useState(initial.fields);
  const [confirmed, setConfirmed] = useState(initial.confirmedPublic);
  const [state, action, pending] = useActionState(updatePortraitContactAction, null);
  const hasFields = Object.values(fields).some((value) => !!value?.trim());
  const stateLabel = initial.confirmedPublic
    ? published ? "Coordonnées visibles sur la fiche." : "Coordonnées autorisées ; la fiche n’est pas publiée."
    : "Coordonnées non affichées sur la fiche publique.";

  function update(key: ContactField, value: string): void {
    setConfirmed(false);
    setFields((previous) => ({ ...previous, [key]: value }));
  }
  function input(key: ContactField, label: string, type: string, maxLength: number, placeholder?: string) {
    return (
      <div className="min-w-0 space-y-2">
        <Label htmlFor={`portrait-contact-${key}`}>{label}</Label>
        <Input
          id={`portrait-contact-${key}`}
          name={key}
          type={type}
          maxLength={maxLength}
          value={fields[key] ?? ""}
          onChange={(event) => update(key, event.target.value)}
          placeholder={placeholder}
        />
      </div>
    );
  }

  return (
    <details className="rounded-xl border bg-card p-4 sm:p-5">
      <summary className="w-fit cursor-pointer text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
        <ContactRound className="mr-2 inline size-4 text-primary" aria-hidden="true" />
        Coordonnées publiques
      </summary>
      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="expectedVersion" value={version} />
        <p id="portrait-contact-help" className="text-sm text-muted-foreground">
          Tous les champs sont facultatifs. Renseignez uniquement les canaux que la personne a accepté de rendre publics. N’utilisez pas d’adresse personnelle ni de coordonnées issues d’une contribution privée.
        </p>
        <fieldset disabled={pending} aria-describedby="portrait-contact-help" className="space-y-4">
          <legend className="sr-only">Canaux et adresse professionnelle</legend>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CONTACT_CHANNEL_KEYS.map((key) => (
              <div key={key}>{input(key, CONTACT_CHANNELS[key].label, "url", CONTACT_URL_MAX, "https://…")}</div>
            ))}
            {input("otherLabel", "Autre canal : nom", "text", 48, "Portfolio, Mastodon…")}
            {input("otherUrl", "Autre canal : lien", "url", CONTACT_URL_MAX, "https://…")}
            {input("phone", "Numéro professionnel ou public", "tel", 32, "+243…")}
            {input("email", "E-mail professionnel ou public", "email", 254)}
            <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <Label htmlFor="portrait-contact-address">Adresse professionnelle publique</Label>
              <Textarea
                id="portrait-contact-address"
                name="address"
                rows={2}
                maxLength={240}
                value={fields.address ?? ""}
                onChange={(event) => update("address", event.target.value)}
                placeholder="Adresse de l’atelier, du bureau ou du lieu d’accueil"
              />
            </div>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              className="mt-0.5 size-5 shrink-0 accent-primary"
              type="checkbox"
              name="confirmedPublic"
              checked={hasFields && confirmed}
              disabled={!hasFields}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            J’ai vérifié l’accord de la personne pour afficher publiquement ces coordonnées.
          </label>
          <Button type="submit">{pending ? "Enregistrement…" : "Enregistrer les coordonnées"}</Button>
        </fieldset>
        <p role="status" className="text-sm text-muted-foreground">
          {state?.saved && !pending && "Coordonnées enregistrées. "}{stateLabel}
        </p>
        {state?.error && <Alert variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
      </form>
    </details>
  );
}
