"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONSENT_VERSION } from "@/features/contributions/schemas";
import { submitContributionAction } from "@/features/contributions/actions";

const fields = {
  subjectName: "Nom de la personne concernée", title: "Titre de l’histoire",
  storyText: "Votre récit", profession: "Profession", locationLabel: "Ville ou province",
  submitterName: "Votre nom", submitterEmail: "Votre email",
};
type Field = keyof typeof fields;
const initialValues: Record<Field, string> = { subjectName: "", title: "", storyText: "", profession: "", locationLabel: "", submitterName: "", submitterEmail: "" };

export function ContributionForm({ idempotencyKey }: { idempotencyKey: string }): React.JSX.Element {
  const [state, formAction, pending] = useActionState<Awaited<ReturnType<typeof submitContributionAction>>, FormData>(submitContributionAction, {});
  const [kind, setKind] = useState<"SELF" | "OTHER">("SELF");
  const [values, setValues] = useState(initialValues);
  const [rights, setRights] = useState(false);
  const [consent, setConsent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.reference) confirmation.current?.focus();
    else if (state.error) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const field = (name: Field, required = false, maxLength = 120, minLength?: number): React.JSX.Element => {
    const error = state.fieldErrors?.[name];
    const props = {
      id: name, name, required, maxLength, minLength, value: values[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((previous) => ({ ...previous, [name]: event.target.value })),
      "aria-invalid": !!error, "aria-describedby": `${name}-help${error ? ` ${name}-error` : ""}`,
      autoComplete: name === "submitterEmail" ? "email" : name === "submitterName" ? "name" : "off",
    };
    return <div className="space-y-2" key={name}>
      <Label htmlFor={name}>{fields[name]}{required ? " *" : ""}</Label>
      {name === "storyText" ? <Textarea {...props} rows={10} /> : <Input {...props} type={name === "submitterEmail" ? "email" : "text"} />}
      <p id={`${name}-help`} className="text-sm text-muted-foreground">{name === "storyText" ? `${values.storyText.length} / 10 000 caractères. Minimum : 100.` : `${minLength ? `${minLength} caractères minimum. ` : ""}${maxLength} caractères maximum.`}</p>
      {error && <p id={`${name}-error`} className="text-sm text-destructive">{error}</p>}
    </div>;
  };

  if (state.reference) return <div ref={confirmation} tabIndex={-1} className="rounded-xl border bg-card p-6 md:p-8" role="status">
    <h2 className="font-display text-2xl font-bold">Proposition reçue</h2>
    <p className="mt-3">L’équipe examinera votre récit avant toute publication.</p>
    <p className="mt-2">Conservez cette référence pour vos échanges avec la rédaction.</p>
    <p className="mt-4 break-all font-mono text-lg font-bold">{state.reference}</p>
    <p className="mt-4 text-sm text-muted-foreground">Vos coordonnées restent privées. Aucun email automatique n’est envoyé.</p>
  </div>;

  return <form ref={formRef} action={formAction} className="space-y-8" aria-label="Proposer une histoire" aria-busy={pending}>
    <input type="hidden" name="consentVersion" value={CONSENT_VERSION} />
    <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
    <div className="absolute -left-[9999px]" aria-hidden="true"><label>Site web<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    {state.error && <Alert variant="destructive" role="alert"><AlertDescription>{state.error}</AlertDescription></Alert>}
    <fieldset className="space-y-5 rounded-xl border bg-card p-5 md:p-6" disabled={pending}>
      <legend className="px-1 font-display text-xl font-semibold">Votre histoire</legend>
      <div className="space-y-2">
        <Label htmlFor="kind">Vous proposez *</Label>
        <select id="kind" name="kind" value={kind} onChange={(event) => setKind(event.target.value as "SELF" | "OTHER")} className="min-h-11 w-full rounded-md border bg-background px-3 text-sm">
          <option value="SELF">Ma propre histoire</option><option value="OTHER">L’histoire d’une autre personne, avec son accord</option>
        </select>
      </div>
      {kind === "OTHER" && field("subjectName", true, 120, 2)}
      {field("title", true, 150, 5)}
      {field("storyText", true, 10000, 100)}
      <div className="grid gap-5 sm:grid-cols-2">{field("profession")}{field("locationLabel")}</div>
    </fieldset>
    <fieldset className="space-y-5 rounded-xl border bg-card p-5 md:p-6" disabled={pending}>
      <legend className="px-1 font-display text-xl font-semibold">Vos coordonnées privées</legend>
      <p className="text-sm text-muted-foreground">L’équipe utilise ces coordonnées pour vérifier votre récit et vous recontacter.</p>
      {field("submitterName", true, 120, 2)}{field("submitterEmail", true, 254)}
    </fieldset>
    <fieldset className="space-y-4 rounded-xl border bg-card p-5 md:p-6" disabled={pending}>
      <legend className="px-1 font-display text-xl font-semibold">Vos accords</legend>
      <p className="text-sm">Votre proposition et vos coordonnées sont conservées pour le traitement éditorial.</p>
      <p className="text-sm">Vous pouvez demander leur rectification ou leur suppression auprès de la rédaction.</p>
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox id="rightsConfirmed" name="rightsConfirmed" value="on" checked={rights} onCheckedChange={(value) => setRights(value === true)} required aria-invalid={!!state.fieldErrors?.rightsConfirmed} aria-describedby={state.fieldErrors?.rightsConfirmed ? "rights-error" : undefined} />
        <Label htmlFor="rightsConfirmed" className="leading-relaxed">Je détiens les droits du récit et l’accord des personnes citées. *</Label>
      </div>
      {state.fieldErrors?.rightsConfirmed && <p id="rights-error" className="text-sm text-destructive">{state.fieldErrors.rightsConfirmed}</p>}
      <div className="flex min-h-11 items-center gap-3">
        <Checkbox id="consentConfirmed" name="consentConfirmed" value="on" checked={consent} onCheckedChange={(value) => setConsent(value === true)} required aria-invalid={!!state.fieldErrors?.consentConfirmed} aria-describedby={state.fieldErrors?.consentConfirmed ? "consent-error" : undefined} />
        <Label htmlFor="consentConfirmed" className="leading-relaxed">J’accepte le traitement de mes données pour examiner cette proposition. *</Label>
      </div>
      {state.fieldErrors?.consentConfirmed && <p id="consent-error" className="text-sm text-destructive">{state.fieldErrors.consentConfirmed}</p>}
    </fieldset>
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">{pending ? "Envoyer la proposition…" : "Envoyer ma proposition"}</Button>
  </form>;
}
