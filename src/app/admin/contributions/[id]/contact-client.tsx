"use client";
import { useActionState } from "react";
import { rectifyContributionAction } from "@/features/contributions/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
export function ContributionContact({ id, version, name, email }: { id: string; version: number; name: string; email: string }): React.JSX.Element {
  const [state, action, pending] = useActionState<Awaited<ReturnType<typeof rectifyContributionAction>>, FormData>(rectifyContributionAction, {});
  return <div className="space-y-2 text-sm">
    {state.error && <Alert variant="destructive" role="alert"><AlertDescription>{state.error}</AlertDescription></Alert>}
    {state.success && <p role="status" className="text-sm text-success">{state.success}</p>}
    <details><summary className="min-h-11 cursor-pointer py-3 font-medium">Rectifier les coordonnées</summary>
    <form action={action} className="space-y-3 pt-2">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="expectedVersion" value={version} />
      <Label htmlFor="rectify-name">Nom privé</Label><Input id="rectify-name" name="submitterName" defaultValue={name} minLength={2} maxLength={120} required />
      <Label htmlFor="rectify-email">Email privé</Label><Input id="rectify-email" name="submitterEmail" defaultValue={email} type="email" maxLength={254} required />
      <Button disabled={pending} type="submit">{pending ? "Enregistrer…" : "Enregistrer les coordonnées"}</Button>
    </form>
    </details>
  </div>;
}
