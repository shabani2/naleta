"use client";

import { useActionState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginAction } from "./actions";

const initialState = {};

export function LoginForm({ next }: { next: string }): React.JSX.Element {
  const [state, formAction, pending] = useActionState<Awaited<ReturnType<typeof loginAction>>, FormData>(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-5" aria-label="Connexion à l'espace de rédaction">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email professionnel</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="prenom.nom@naleta.cd"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Mot de passe</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={512}
        />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Accès réservé à l’équipe de rédaction. Aucun compte public.
      </p>
    </form>
  );
}
