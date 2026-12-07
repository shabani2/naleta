"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitVisitorComment } from "./actions";
import { COMMENT_BODY_LIMIT, COMMENT_NAME_LIMIT, type CommentTarget } from "./validation";

export function CommentForm({ target }: { target: CommentTarget }) {
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [state, submit, pending] = useActionState<Awaited<ReturnType<typeof submitVisitorComment>>, FormData>(
    async (previous: Awaited<ReturnType<typeof submitVisitorComment>>, data: FormData) => {
      const result = await submitVisitorComment(target, previous, data);
      if (result.status === "success") {
        setBody("");
      }
      return result;
    },
    { status: "idle", message: "" },
  );

  return (
    <form action={submit} className="mt-6 grid gap-4 border-t pt-5" aria-label="Laisser un commentaire">
      <div>
        <label htmlFor="comment-name" className="text-sm font-medium">Pseudonyme public</label>
        <Input id="comment-name" name="pseudonyme" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={COMMENT_NAME_LIMIT} required className="mt-1 max-w-sm" />
      </div>
      <div>
        <label htmlFor="comment-text" className="text-sm font-medium">Votre commentaire</label>
        <Textarea id="comment-text" name="commentaire" value={body} onChange={(e) => setBody(e.target.value)} minLength={5} maxLength={COMMENT_BODY_LIMIT} rows={4} required aria-describedby="comment-guidelines" className="mt-1" />
        <p id="comment-guidelines" className="mt-2 text-sm text-muted-foreground">
          N’indiquez pas d’adresse e-mail, de numéro de téléphone ni de renseignements privés. Votre pseudonyme et votre message seront publics après validation.
        </p>
      </div>
      <input name="siteWeb" type="text" tabIndex={-1} hidden aria-hidden="true" autoComplete="off" defaultValue="" />
      <div>
        <Button type="submit" disabled={pending}>{pending ? "Envoi…" : "Envoyer le commentaire"}</Button>
      </div>
      {state.status !== "idle" && (
        <p className={state.status === "error" ? "text-sm text-destructive" : "text-sm text-foreground"} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>
      )}
    </form>
  );
}
