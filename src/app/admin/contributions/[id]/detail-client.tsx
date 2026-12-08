"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ContributionContact } from "./contact-client";
import type { ContributionMailRoute } from "@/features/notifications/routing";
import { ContributionReplies } from "./replies-client";
import { STATUS_LABEL } from "@/features/contributions/schemas";
import {
  eraseContributionAction,
  acceptContributionAction,
  addContributionNoteAction,
  archiveContributionAction,
  assignContributionAction,
  convertContributionAction,
  rejectContributionAction,
  requestContributionInfoAction,
  resumeContributionReviewAction,
  startContributionReviewAction,
} from "@/features/contributions/actions";

interface ContributionDto {
  id: string;
  publicReference: string;
  kind: "SELF" | "OTHER";
  submitterName: string;
  submitterEmail: string;
  subjectName: string | null;
  title: string;
  storyText: string;
  profession: string | null;
  locationLabel: string | null;
  consentAt: Date | string;
  consentVersion: string;
  rightsConfirmed: boolean;
  status: string;
  assignedTo: { id: string; displayName: string } | null;
  resolutionReason: string | null;
  version: number;
  createdAt: Date | string;
  editorialReplies: { id: string; body: string | null; createdAt: Date | string; finishedAt: Date | string | null; outcome: string | null }[];
  notes: { id: string; note: string; createdAt: Date | string; author: { displayName: string } }[];
  conversion: {
    target: "article" | "portrait";
    id: string;
    slug: string;
    title: string;
    status: string;
  } | null;
}

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "success"> = {
  RECEIVED: "default",
  IN_REVIEW: "secondary",
  NEEDS_INFO: "outline",
  ACCEPTED: "success",
  REJECTED: "outline",
  CONVERTED: "secondary",
  ARCHIVED: "outline",
};

const noteInitialState = {};
const convertInitialState = {};

export function ContributionDetail({
  contribution,
  staff,
  categories,
  isAdmin,
  mailEnabled,
  mailRoute,
}: {
  contribution: ContributionDto;
  staff: { id: string; displayName: string; role: string }[];
  categories: { id: string; name: string }[];
  isAdmin: boolean;
  mailEnabled: boolean;
  mailRoute: ContributionMailRoute | null;
}): React.JSX.Element {
  const router = useRouter();
  const version = contribution.version;
  const [reason, setReason] = useState("");
  const [reasonFor, setReasonFor] = useState<"info" | "reject" | null>(null);
  const [pending, setPending] = useState(false);
  const [target, setTarget] = useState<"article" | "portrait">("article");
  const [noteState, noteAction, notePending] = useActionState<Awaited<ReturnType<typeof addContributionNoteAction>>, FormData>(addContributionNoteAction, noteInitialState);
  const [convertState, convertAction, convertPending] = useActionState<Awaited<ReturnType<typeof convertContributionAction>>, FormData>(convertContributionAction, convertInitialState);
  const noteSubmitted = useRef(false);
  const convertSubmitted = useRef(false);

  useEffect(() => {
    if (noteSubmitted.current && !notePending) {
      noteSubmitted.current = false;
      if (!noteState.error) {
        toast.success("Note ajoutée");
        router.refresh();
      }
    }
  }, [notePending, noteState, router]);
  useEffect(() => {
    if (convertSubmitted.current && !convertPending) {
      convertSubmitted.current = false;
      if (!convertState.error) {
        toast.success("Brouillon créé depuis la proposition");
        router.refresh();
      }
    }
  }, [convertPending, convertState, router]);

  async function run(
    action: (id: string, expectedVersion: number) => Promise<{ error?: string }>,
  ): Promise<void> {
    setPending(true);
    try {
      const result = await action(contribution.id, version);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Proposition mise à jour");
      router.refresh();
    } catch {
      toast.error("Action indisponible. Réessayez dans quelques instants.");
    } finally {
      setPending(false);
    }
  }

  async function runWithReason(
    action: (id: string, reason: string, version: number) => Promise<{ error?: string }>,
  ): Promise<void> {
    if (!reason.trim()) {
      toast.error("Motif interne requis");
      return;
    }
    setPending(true);
    try {
      const result = await action(contribution.id, reason, version);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Proposition mise à jour");
      setReason("");
      setReasonFor(null);
      router.refresh();
    } catch {
      toast.error("Action indisponible. Réessayez dans quelques instants.");
    } finally {
      setPending(false);
    }
  }

  const status = contribution.status;

  return (
    <div className="space-y-6">
      {noteState.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{noteState.error}</AlertDescription>
        </Alert>
      )}
      {convertState.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{convertState.error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="flex items-center gap-3">
          <Badge variant={STATUS_VARIANT[status] ?? "outline"}>
            {STATUS_LABEL[status] ?? status}
          </Badge>
          <span className="text-sm text-muted-foreground">Version {version}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {status === "RECEIVED" && (
            <Button
              type="button"
              disabled={pending}
              onClick={() => void run(startContributionReviewAction)}
            >
              Commencer l’examen
            </Button>
          )}
          {status === "NEEDS_INFO" && (
            <Button
              type="button"
              disabled={pending}
              onClick={() => void run(resumeContributionReviewAction)}
            >
              Reprendre l’examen
            </Button>
          )}
          {(status === "IN_REVIEW" || status === "NEEDS_INFO") && (
            <>
              <Button
                type="button"
                disabled={pending}
                onClick={() => void run(acceptContributionAction)}
              >
                Accepter
              </Button>
              <Button type="button" variant="outline" onClick={() => setReasonFor("info")}>
                Demander des précisions
              </Button>
              <Button type="button" variant="outline" onClick={() => setReasonFor("reject")}>
                Rejeter
              </Button>
            </>
          )}
          {(status === "NEEDS_INFO" || status === "REJECTED" || status === "CONVERTED") && isAdmin && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => void run(archiveContributionAction)}
            >
              Archiver
            </Button>
          )}
        </div>
      </div>

      <Dialog open={reasonFor !== null} onOpenChange={(open) => { if (!open) { setReasonFor(null); setReason(""); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Motif interne</DialogTitle><DialogDescription>Ce motif reste réservé à l’équipe éditoriale. Pour contacter le contributeur par e-mail, utilisez « Répondre au contributeur ».</DialogDescription></DialogHeader>
          <Label htmlFor="contrib-reason">
            {reasonFor === "info" ? "Précisions demandées (motif interne) *" : "Motif du rejet (interne, jamais publié) *"}
          </Label>
          <Textarea
            id="contrib-reason"
            className="mt-2"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Note interne pour l’équipe…"
            maxLength={2000}
          />
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              disabled={pending || !reason.trim()}
              onClick={() =>
                void (reasonFor === "info"
                  ? runWithReason(requestContributionInfoAction)
                  : runWithReason(rejectContributionAction))
              }
            >
              Enregistrer le motif
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setReasonFor(null); setReason(""); }}>
              Annuler
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {contribution.resolutionReason && (
        <Alert role="status">
          <AlertDescription>
            <strong>Motif interne :</strong> {contribution.resolutionReason}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <section aria-label="Récit proposé" className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="font-display text-xl font-semibold">Récit proposé</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {contribution.kind === "SELF" ? "Sa propre histoire" : "Histoire proposée pour quelqu'un"}
              {contribution.subjectName ? ` — sujet : ${contribution.subjectName}` : ""}
              {contribution.profession ? ` · ${contribution.profession}` : ""}
              {contribution.locationLabel ? ` · ${contribution.locationLabel}` : ""}
            </p>
            <div className="mt-4 whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed md:text-base">
              {contribution.storyText}
            </div>
          </section>

          <ContributionReplies
            contributionId={contribution.id}
            version={version}
            recipient={contribution.submitterEmail}
            archived={status === "ARCHIVED"}
            mailEnabled={mailEnabled}
            mailRoute={mailRoute}
            replies={contribution.editorialReplies}
          />

          {contribution.status === "ACCEPTED" && !contribution.conversion && (
            <section aria-label="Convertir en brouillon" className="rounded-xl border bg-card p-5 md:p-6">
              <h2 className="font-display text-xl font-semibold">Convertir en brouillon</h2>
              <form
                action={convertAction}
                onSubmit={() => { convertSubmitted.current = true; }}
                className="mt-4 space-y-4"
              >
                <input type="hidden" name="id" value={contribution.id} />
                <input type="hidden" name="expectedVersion" value={version} />
                <div className="flex gap-4 text-sm" role="radiogroup" aria-label="Type de brouillon">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="target"
                      value="article"
                      checked={target === "article"}
                      onChange={() => setTarget("article")}
                      className="h-5 w-5"
                    />
                    Article
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="target"
                      value="portrait"
                      checked={target === "portrait"}
                      onChange={() => setTarget("portrait")}
                      className="h-5 w-5"
                    />
                    Portrait
                  </label>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="convert-category">Rubrique *</Label>
                  <select
                    id="convert-category"
                    name="categoryId"
                    required
                    className="flex min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    defaultValue=""
                  >
                    <option value="" disabled>Choisir une rubrique</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                {target === "article" ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="convert-title">Titre (repris ou ajusté)</Label>
                      <Input id="convert-title" name="title" defaultValue={contribution.title} maxLength={150} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="convert-excerpt">Chapô (vide = dérivé du récit)</Label>
                      <Textarea id="convert-excerpt" name="excerpt" maxLength={300} placeholder="Laissez vide pour dériver du récit" />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="convert-fullname">Nom *</Label>
                      <Input
                        id="convert-fullname"
                        name="fullName"
                        maxLength={120}
                        defaultValue={contribution.subjectName ?? ""}
                        required
                        minLength={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="convert-profession">Profession *</Label>
                      <Input
                        id="convert-profession"
                        name="profession"
                        required
                        minLength={2}
                        maxLength={120}
                        defaultValue={contribution.profession ?? ""}
                        placeholder="Requise pour créer le portrait"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="convert-bio">Résumé (vide = dérivé du récit)</Label>
                      <Textarea id="convert-bio" name="bioExcerpt" maxLength={300} placeholder="Laissez vide pour dériver du récit" />
                    </div>
                  </>
                )}
                <Button type="submit" disabled={convertPending}>
                  {convertPending ? "Créer le brouillon…" : "Créer le brouillon"}
                </Button>
              </form>
            </section>
          )}

          {contribution.conversion && (
            <section aria-label="Brouillon créé" className="rounded-xl border bg-card p-5 md:p-6" role="status">
              <h2 className="font-display text-xl font-semibold">Brouillon créé</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Proposition convertie en brouillon {contribution.conversion.target === "article" ? "article" : "portrait"}.
                La publication suit le workflow habituel.
              </p>
              <Button variant="outline" asChild className="mt-4 max-w-full whitespace-normal text-left [overflow-wrap:anywhere]">
                <Link
                  href={
                    contribution.conversion.target === "article"
                      ? `/admin/articles/${contribution.conversion.id}`
                      : `/admin/portraits/${contribution.conversion.id}`
                  }
                >
                  Ouvrir le brouillon : {contribution.conversion.title}
                </Link>
              </Button>
            </section>
          )}

          <section aria-label="Notes internes" className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="font-display text-xl font-semibold">Notes internes</h2>
            {contribution.notes.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {contribution.notes.map((note) => (
                  <li key={note.id} className="rounded-md border bg-background p-3 text-sm">
                    <p className="whitespace-pre-line leading-relaxed">{note.note}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {note.author.displayName} ·{" "}
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(note.createdAt))}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">Aucune note pour le moment.</p>
            )}
            <form
              hidden={status === "ARCHIVED"}
              action={noteAction}
              onSubmit={() => { noteSubmitted.current = true; }}
              className="mt-4 space-y-3"
            >
              <input type="hidden" name="id" value={contribution.id} />
              <div className="space-y-2">
                <Label htmlFor="note-text">Ajouter une note (jamais publiée)</Label>
                <Textarea id="note-text" name="note" required maxLength={5000} rows={3} placeholder="Vérifications, contact, décision…" />
              </div>
              <Button type="submit" variant="outline" disabled={notePending}>
                {notePending ? "Ajouter la note…" : "Ajouter la note"}
              </Button>
            </form>
          </section>
        </div>

        <aside aria-label="Traitement" className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
          <div className="space-y-4 rounded-xl border bg-card p-5">
            <h2 className="font-display text-xl font-semibold">Traitement</h2>
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Reçue le </span>
                {new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(contribution.createdAt))}
              </p>
              <p><span className="text-muted-foreground">Consentement </span>
                version {contribution.consentVersion} · droits confirmés
              </p>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="assign">Assignée à</Label>
              <div className="flex gap-2">
                <select
                  id="assign"
                  defaultValue={contribution.assignedTo?.id ?? ""}
                  disabled={pending || status === "CONVERTED" || status === "ARCHIVED" || status === "REJECTED"}
                  className="flex min-h-11 min-w-0 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
                  onChange={(event) => {
                    const value = event.target.value;
                    setPending(true);
                    void assignContributionAction(contribution.id, value || null, version).then((result) => {
                      if (result.error) toast.error(result.error);
                      else {
                        toast.success("Assignation enregistrée");
                        router.refresh();
                      }
                    }).catch(() => toast.error("Assignation indisponible. Réessayez dans quelques instants.")).finally(() => setPending(false));
                  }}
                  aria-label="Assigner la proposition"
                >
                  <option value="">Non assignée</option>
                  {staff.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.displayName} ({member.role === "ADMIN" ? "Admin" : "Rédaction"})
                    </option>
                  ))}
                </select>
              </div>
              {(status === "CONVERTED" || status === "ARCHIVED" || status === "REJECTED") && (
                <p className="text-sm text-muted-foreground">
                  Traitement terminé : l’assignation est figée.
                </p>
              )}
            </div>
            <Separator />
            <div className="space-y-2 rounded-md border-l-4 border-amber-600 bg-muted/50 p-3 text-sm">
              <h3 className="font-semibold">Contact privé</h3>
              <p>{contribution.submitterName}</p>
              <p className="break-all text-muted-foreground">{contribution.submitterEmail}</p>
              <p className="text-sm text-muted-foreground">
                Ne jamais copier dans une publication.
              </p>
            </div>
            {isAdmin && contribution.submitterEmail && <ContributionContact id={contribution.id} version={version} name={contribution.submitterName} email={contribution.submitterEmail} />}
            {isAdmin && status === "ARCHIVED" && contribution.submitterEmail && <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="destructive" disabled={pending}>Effacer les données privées</Button></AlertDialogTrigger>
              <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Effacer ce dossier privé ?</AlertDialogTitle><AlertDialogDescription>Le récit reçu, les coordonnées, l’historique des réponses et les notes seront effacés. Les e-mails déjà remis ne peuvent pas être rappelés. Les contenus éditoriaux restent conservés.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => void run(eraseContributionAction)}>Effacer les données</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>}
            {contribution.status === "CONVERTED" && !isAdmin && (
              <p className="text-sm text-muted-foreground">
                Proposition convertie : seul un administrateur peut l’archiver.
              </p>
            )}
          </div>

          {contribution.status === "ARCHIVED" && (
            <Alert role="status">
              <AlertDescription>Proposition archivée. Fin du traitement.</AlertDescription>
            </Alert>
          )}
        </aside>
      </div>
    </div>
  );
}
