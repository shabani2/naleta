"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { checkSmtpAction } from "./smtp-action";

type State = { status: "idle" | "success" | "error"; message: string };

export function SmtpDiagnostic() {
  const [state, action, pending] = useActionState<State, FormData>(
    async () => checkSmtpAction(),
    { status: "idle", message: "" },
  );
  return (
    <section aria-labelledby="smtp-diagnostic-heading" className="space-y-3 rounded-xl border bg-card p-5 md:p-6">
      <h2 id="smtp-diagnostic-heading" className="font-display text-xl font-semibold">Diagnostic de la messagerie</h2>
      <p className="text-sm text-muted-foreground">Teste la connexion de Naleta à son serveur d’envoi sans envoyer de message. Ce contrôle ne confirme pas la réception dans une boîte.</p>
      <form action={action}>
        <Button type="submit" variant="outline" disabled={pending}>{pending ? "Vérification…" : "Vérifier la connexion SMTP"}</Button>
      </form>
      {state.status !== "idle" && <p role={state.status === "error" ? "alert" : "status"} className={state.status === "error" ? "text-sm text-destructive" : "text-sm"}>{state.message}</p>}
    </section>
  );
}
