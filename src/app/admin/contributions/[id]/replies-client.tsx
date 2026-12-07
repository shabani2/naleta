"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ContributionMailRoute } from "@/features/notifications/routing";
import { postContributionReplyAction } from "@/features/contributions/actions";

const outcomeLabels: Record<string, string> = {
  sent: "Accepté par le serveur e-mail",
  skipped: "Annulé avant envoi",
  failed: "Échec de l’envoi",
  unconfirmed: "Envoi non confirmé (aucune relance automatique)",
};

export function ContributionReplies({
  contributionId,
  version,
  recipient,
  archived,
  mailEnabled,
  mailRoute,
  replies,
}: {
  contributionId: string;
  version: number;
  recipient: string;
  archived: boolean;
  mailEnabled: boolean;
  mailRoute: ContributionMailRoute | null;
  replies: { id: string; body: string | null; createdAt: Date | string; finishedAt: Date | string | null; outcome: string | null }[];
}): React.JSX.Element | null {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState<{ body: string; version: number; recipient: string; route: ContributionMailRoute } | null>(null);
  const [state, action, pending] = useActionState(async (
    previous: Awaited<ReturnType<typeof postContributionReplyAction>>,
    data: FormData,
  ) => {
    const result = await postContributionReplyAction(previous, data);
    if (result.replyId) {
      setBody("");
      setPreview(null);
      router.refresh();
    }
    return result;
  }, {});

  if (!recipient) return null;
  const enabled = mailEnabled && !archived && mailRoute !== null;
  return (
    <section aria-labelledby="contribution-replies-heading" className="rounded-xl border bg-card p-5 md:p-6">
      <h2 id="contribution-replies-heading" className="font-display text-xl font-semibold">
        Répondre au contributeur
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Naleta n’a pas vérifié la propriété de l’adresse déclarée. Vérifiez le destinataire effectif dans l’aperçu avant l’envoi.
        N’y incluez ni notes internes, ni coordonnées, ni données sensibles.
      </p>
      {!mailEnabled && <p role="status" className="mt-3 text-sm font-medium">L’envoi d’e-mails est désactivé dans cet environnement.</p>}
      {archived && <p className="mt-3 text-sm text-muted-foreground">Dossier archivé : l’envoi de nouvelles réponses est désactivé.</p>}
      {mailRoute?.mode === "preview-fallback" && (
        <p className="mt-3 text-sm font-medium [overflow-wrap:anywhere]">
          Préproduction : l’adresse déclarée n’est pas autorisée pour un envoi direct. Le message ira à la boîte de recette {mailRoute.to}.
        </p>
      )}
      {mailRoute?.mode === "preview-allowlisted-contributor" && (
        <p className="mt-3 text-sm font-medium [overflow-wrap:anywhere]">
          Préproduction : cette adresse figure sur la liste de recette. Le message sera directement adressé à {mailRoute.to}.
        </p>
      )}
      {state.replyId && <p role="status" className="mt-3 text-sm font-medium">Réponse mise en file. La réception n’est pas encore confirmée.</p>}
      {enabled && mailRoute && (
        <div className="mt-4 space-y-3">
          <Label htmlFor="contribution-reply">Message destiné au contributeur</Label>
          <Textarea
            id="contribution-reply"
            rows={4}
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <Button type="button" disabled={body.trim().length < 2} onClick={() => setPreview({ body: body.trim(), version, recipient, route: mailRoute })}>
            Prévisualiser l’e-mail
          </Button>
        </div>
      )}

      {replies.length > 0 && (
        <section className="mt-6" aria-label="Historique des réponses par e-mail">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Dernières réponses par e-mail</h3>
            <Button type="button" variant="ghost" size="sm" onClick={() => router.refresh()}>Actualiser</Button>
          </div>
          <ul className="mt-3 space-y-3">
            {replies.map((reply) => (
              <li key={reply.id} className="rounded-md border px-4 py-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                  <time dateTime={new Date(reply.createdAt).toISOString()}>
                    {new Date(reply.createdAt).toLocaleDateString("fr-FR", { timeZone: "UTC", dateStyle: "long" })}
                  </time>
                  <span>{reply.outcome ? outcomeLabels[reply.outcome] ?? "Statut indisponible" : "En file ou en cours de traitement"}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{reply.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open && !pending) setPreview(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer l’envoi de l’e-mail</DialogTitle>
            <DialogDescription>Le message ci-dessous sera transmis tel quel, avec la référence de la proposition.</DialogDescription>
          </DialogHeader>
          {preview && (
            <form action={action} className="space-y-4" aria-busy={pending}>
              <input type="hidden" name="id" value={contributionId} />
              <input type="hidden" name="expectedVersion" value={preview.version} />
              <input type="hidden" name="body" value={preview.body} />
              <input type="hidden" name="expectedRecipient" value={preview.route.to} />
              <input type="hidden" name="expectedReplyTo" value={preview.route.replyTo} />
              <div className="space-y-2 rounded-md border p-3 text-sm [overflow-wrap:anywhere]">
                <p><b>Destinataire déclaré :</b> {preview.recipient}</p>
                <p><b>Destinataire effectif :</b> {preview.route.to}</p>
                <p><b>Répondre à :</b> {preview.route.replyTo}</p>
                <p><b>Objet :</b> {preview.route.mode !== "production" ? "[TEST] " : ""}Réponse à votre proposition</p>
                <p className="max-h-48 overflow-auto whitespace-pre-wrap">{preview.body}</p>
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="confirmed" required className="mt-1" />
                J’ai vérifié la destination et le message.
              </label>
              {state.error && <Alert variant="destructive" role="alert"><AlertDescription>{state.error}</AlertDescription></Alert>}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={pending} onClick={() => setPreview(null)}>Modifier le message</Button>
                <Button type="submit" disabled={pending || !enabled}>{pending ? "Mise en file…" : "Mettre l’e-mail en file"}</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
