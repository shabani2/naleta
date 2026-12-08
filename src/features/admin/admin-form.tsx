"use client";
import { useActionState, useState } from "react";
import { adminMutation, type AdminState } from "./actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-policy";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export type AdminField = { name: string; label: string; value?: string; type?: "text" | "email" | "url" | "password" | "textarea" | "hidden" | "checkbox"; max?: number; required?: boolean; placeholder?: string; options?: { value: string; label: string }[] };
export function AdminForm({ mode, id = "", title, fields, submit, confirm }: { mode: string; id?: string; title: string; fields: AdminField[]; submit: string; confirm?: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(adminMutation.bind(null, mode, id), {});
  const [confirmed, setConfirmed] = useState(false);
  return <form action={action} aria-label={title} className="max-w-3xl space-y-5 rounded-xl border bg-card p-4 md:p-6">
    <h2 className="font-display text-xl font-semibold">{title}</h2>
    {state.error && <Alert role="alert" variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
    {state.success && <p role="status" className="text-sm text-success">{state.success}</p>}
    {fields.map((field) => field.type === "hidden" ? <input key={field.name} type="hidden" name={field.name} value={field.value} /> : <FormField key={field.name} field={field} prefix={mode} />)}
    {confirm && <><input type="hidden" name="confirmed" value={String(confirmed)} /><AlertDialog><AlertDialogTrigger asChild><Button variant="outline" type="button">Confirmer l’opération</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{submit} ?</AlertDialogTitle><AlertDialogDescription>{confirm}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => setConfirmed(true)}>Confirmer l’opération</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>{confirmed && <p className="text-sm">Opération confirmée. Vous pouvez l’enregistrer.</p>}</>}
    <Button type="submit" disabled={pending || (!!confirm && !confirmed)}>{pending ? "Enregistrement…" : submit}</Button>
  </form>;
}
function FormField({ field: f, prefix }: { field: AdminField; prefix: string }) {
  const [selected, setSelected] = useState(f.value ?? "");
  const id = `${prefix}-${f.name}`;
  if (f.type === "checkbox") return <div className="flex items-start gap-3"><Checkbox id={id} checked={selected === "true"} onCheckedChange={(v) => setSelected(String(v === true))} /><input type="hidden" name={f.name} value={selected} /><Label htmlFor={id} className="leading-relaxed">{f.label}</Label></div>;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{f.label}</Label>
      {f.options ? (
        <>
          <input type="hidden" name={f.name} value={selected} />
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger id={id}><SelectValue /></SelectTrigger>
            <SelectContent>{f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </>
      ) : f.type === "textarea" ? (
        <Textarea id={id} name={f.name} defaultValue={f.value} maxLength={f.max} required={f.required} placeholder={f.placeholder} rows={f.name.includes("Policy") || f.name.includes("Notice") ? 10 : 4} />
      ) : f.type === "password" ? (
        <PasswordInput id={id} name={f.name} maxLength={f.max} minLength={f.name !== "currentPassword" ? PASSWORD_MIN_LENGTH : undefined} required={f.required} autoComplete={f.name === "currentPassword" ? "current-password" : "new-password"} aria-describedby={f.name !== "currentPassword" ? `${id}-help` : undefined} />
      ) : (
        <Input id={id} name={f.name} type={f.type ?? "text"} defaultValue={f.value} maxLength={f.max} required={f.required} placeholder={f.placeholder} />
      )}
      {f.type === "password" && f.name !== "currentPassword" && <p id={`${id}-help`} className="text-sm text-muted-foreground">8 à 128 caractères.</p>}
    </div>
  );
}
